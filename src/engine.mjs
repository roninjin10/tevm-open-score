import { createMemoryClient } from '@tevm/memory-client'
import { encodeFunctionData, decodeFunctionResult, decodeEventLog } from 'viem'
import artifact from './artifact.mjs'
import { deps, guard, isState } from './schema.mjs'
import { plan } from './graph.mjs'
export { forkAt } from './graph.mjs'

const { abi } = artifact
export const accounts = {
  Alice: '0x0000000000000000000000000000000000000101',
  Bob: '0x0000000000000000000000000000000000000102',
  Cara: '0x0000000000000000000000000000000000000103',
}
async function createState() {
  const client = createMemoryClient({ loggingLevel: 'error' })
  for (const address of Object.values(accounts)) await client.tevmSetAccount({ address, balance: 10n ** 22n })
  return { client }
}
async function read({ client, to }, functionName, args = []) {
  const data = encodeFunctionData({ abi, functionName, args })
  const output = await client.request({ method: 'eth_call', params: [{ to, data }, 'latest'] })
  return decodeFunctionResult({ abi, functionName, data: output }).toString()
}
async function mined(client, hash) {
  const r = await client.getTransactionReceipt({ hash })
  const { transactionHash, status, from, to, contractAddress } = r
  const receipt = {
    transactionHash,
    status,
    from,
    to,
    contractAddress,
    gasUsed: String(r.gasUsed),
    blockNumber: String(r.blockNumber),
  }
  if (r.logs.length) {
    const { args } = decodeEventLog({ abi, ...r.logs[0] })
    receipt.movement = {
      owner: args.owner,
      credit: args.credit,
      units: String(args.units),
      remaining: String(args.remaining),
    }
  }
  return receipt
}
async function step(state, cell) {
  const { client } = state
  const from = accounts[cell.actor ?? 'Alice']
  let receipt
  if (cell.kind === 'fixture') {
    const tx = await client.tevmDeploy({
      ...artifact,
      args: [BigInt(cell.unlock)],
      from,
      addToBlockchain: true,
    })
    state.to = tx.createdAddress
    receipt = await mined(client, tx.txHash)
  } else if (['balance', 'total'].includes(cell.method)) {
    const value = await read(state, cell.method, cell.method === 'balance' ? [from] : [])
    return { status: 'pass', mode: 'eth_call', to: state.to, value }
  } else {
    const tx = await client.tevmContract({
      abi,
      from,
      to: state.to,
      functionName: cell.kind === 'time' ? 'advance' : cell.method,
      args: [BigInt(cell.seconds ?? cell.amount)],
      addToBlockchain: true,
      throwOnFail: false,
    })
    if (tx.txHash) receipt = await mined(client, tx.txHash)
    if (tx.errors?.length || receipt?.status === 'reverted') {
      const message = tx.errors?.[0]?.message.split('\n\n')[0].split('\n').at(-1) ?? 'Transaction reverted'
      return { status: 'error', mode: 'transaction', message: 'Reverted · ' + message, receipt, to: state.to }
    }
  }
  guard(receipt?.status === 'success', 'No successful receipt returned.')
  return {
    status: 'pass',
    mode: 'transaction',
    receipt,
    to: state.to,
    value: await read(state, 'total'),
    ...(cell.kind === 'time' ? { elapsed: await read(state, 'elapsed') } : {}),
  }
}
function derived(cell, results) {
  if (cell.kind === 'markdown') return { status: 'pass', mode: 'note' }
  if (cell.kind === 'plot')
    return { status: 'pass', mode: 'plot', values: cell.sources.map((id) => results[id].value) }
  const value = results[cell.after].value
  const a = BigInt(value),
    b = BigInt(cell.expected)
  const pass = { '=': a === b, '≠': a !== b, '≥': a >= b, '≤': a <= b }[cell.operator]
  return {
    status: pass ? 'pass' : 'fail',
    mode: 'assertion',
    value,
    ...(pass ? {} : { message: 'Expected ' + cell.operator + ' ' + cell.expected + ' · observed ' + value }),
  }
}

// A mutable client is consumed by one child. For fan-out, replay the requested
// ancestry in a separate client. No mutable VM crosses an execute boundary.
export async function execute(book, { previous, signal, onProgress, timeout = 25000 } = {}) {
  const start = performance.now()
  const { order, stale, signatures } = plan(book, previous)
  const results = {},
    index = new Map(order.map((c) => [c.id, c])),
    available = new Map()
  let steps = 0
  const check = () => {
    signal?.throwIfAborted()
    guard(performance.now() - start < timeout, 'Run exceeded the time limit. Split the notebook.')
  }
  async function runStep(state, c) {
    check()
    guard(++steps <= 640, 'Too many EVM steps. Split the notebook.')
    return step(state, c)
  }
  async function stateFor(id) {
    if (available.has(id)) {
      const state = available.get(id)
      for (const [key, other] of available) if (other === state) available.delete(key)
      return state
    }
    const state = await createState()
    const chain = []
    for (let ancestor = index.get(id); ancestor; ancestor = index.get(ancestor.after)) chain.unshift(ancestor)
    for (const c of chain) {
      const observed = await runStep(state, c)
      guard(
        observed.status === 'pass' && observed.value === results[c.id].value,
        'State replay mismatch. Run all cells again.',
      )
    }
    return state
  }
  check()
  for (const c of order) {
    check()
    const blocked = deps(c).find((id) => results[id].status !== 'pass')
    if (!stale.has(c.id)) results[c.id] = previous.results[c.id]
    else if (blocked) results[c.id] = { status: 'blocked', message: 'Blocked by ' + index.get(blocked).title }
    else if (!isState(c)) results[c.id] = derived(c, results)
    else {
      try {
        const state = await stateFor(c.after)
        // eth_call leaves its source untouched and can share it with sibling reads.
        const r = await runStep(state, c)
        if (r.mode === 'eth_call') available.set(c.after, state)
        results[c.id] = r
        if (r.status === 'pass') available.set(c.id, state)
      } catch (e) {
        check()
        if (steps > 640) throw e
        results[c.id] = {
          status: 'error',
          message: String(e.message).split('\n').slice(0, 2).join(' ').slice(0, 260),
        }
      }
    }
    onProgress?.(c.id, results[c.id])
  }
  check()
  return { results, signatures, recomputed: [...stale], steps, ms: Math.round(performance.now() - start) }
}
