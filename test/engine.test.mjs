import test from 'node:test'
import assert from 'node:assert/strict'
import { execute, forkAt } from '../src/engine.mjs'
import { plan, compare } from '../src/graph.mjs'
import { vault, shared, timed } from '../src/samples.mjs'
const clone = structuredClone
const get = (b, id) => b.cells.find((c) => c.id === id)

test('exact decimal arithmetic, mined events, stale propagation and fresh parity', async () => {
  const b = clone(vault)
  const initial = await execute(b)
  const first = get(b, 'first')
  first.amount = '9007199254740993123456789'
  assert.deepEqual([...plan(b, initial).stale], ['first', 'topup', 'exit', 'final', 'check', 'curve'])
  const next = await execute(b, { previous: initial })
  const fresh = await execute(b)
  assert.deepEqual(next.results, fresh.results)
  assert.equal(next.results.first.receipt.movement.remaining, first.amount)
  assert.equal(next.results.final.value, '9007199254740993123457039')
  assert.equal(next.results.final.mode, 'eth_call')
  assert.equal(next.results.final.receipt, undefined)
  assert.equal(next.results.exit.receipt.status, 'success')
  assert.equal(next.results.exit.receipt.movement.credit, false)
  get(b, 'check').expected = next.results.final.value
  const fixed = await execute(b, { previous: next })
  assert.equal(fixed.steps, 0)
  assert.equal(fixed.results.check.status, 'pass')
  assert.deepEqual(fixed.recomputed, ['check'])
  assert.deepEqual((await execute(b, { previous: fixed })).recomputed, [])
})
test('logical clock and reverted receipts block only their descendants', async () => {
  const b = clone(timed)
  get(b, 'clock').seconds = '3599'
  const failed = await execute(b)
  assert.equal(failed.results.release.status, 'error')
  assert.match(failed.results.release.message, /Vault locked/)
  assert.equal(failed.results.release.receipt.status, 'reverted')
  assert.equal(failed.results.rest.status, 'blocked')
  assert.equal(failed.results.expected.status, 'blocked')
  assert.equal(failed.results.lesson.status, 'pass')
  const ok = await execute(timed, { previous: failed })
  assert.equal(ok.results.clock.elapsed, '3600')
  assert.equal(ok.results.rest.value, '250')
  assert.deepEqual(ok.results, (await execute(timed)).results)
})
test('independent users and forked states never borrow a sibling balance', async () => {
  const alt = forkAt(shared, 'exit', 'separate')
  get(alt, 'exit').actor = 'Alice'
  const [a, b] = await Promise.all([execute(shared), execute(alt)])
  assert.deepEqual([a.results.left.value, a.results.right.value, a.results.all.value], ['900', '350', '1250'])
  assert.deepEqual([b.results.left.value, b.results.right.value, b.results.all.value], ['450', '800', '1250'])
  assert.equal(b.results.sum.status, 'pass')
  assert.equal(b.results.b.status, 'fail')
  assert.equal(get(shared, 'exit').actor, 'Bob')
  assert.equal(compare(a, b).find((r) => r.id === 'right').changed, true)
  assert.equal(compare(a, b).find((r) => r.id === 'sum').changed, false)
})
test('mutation fan-out, invalid withdrawal and explicit graph order', async () => {
  const book = clone(vault)
  book.cells.unshift({ ...get(book, 'exit'), id: 'other', after: 'first', amount: '999' })
  get(book, 'exit').amount = '1501'
  const r = await execute(book)
  assert.equal(r.results.other.value, '1')
  assert.equal(r.results.topup.value, '1500')
  assert.equal(r.results.exit.receipt.status, 'reverted')
  assert.match(r.results.exit.message, /Insufficient balance/)
  assert.equal(r.results.curve.status, 'blocked')
  assert.equal(r.results.final.status, 'blocked')
})
test('cancellation never yields a partial grade, retry has clean state', async () => {
  const c = new AbortController()
  await assert.rejects(
    execute(vault, {
      signal: c.signal,
      onProgress: (id) => {
        if (id === 'first') c.abort()
      },
    }),
    { name: 'AbortError' },
  )
  await assert.rejects(execute(vault, { timeout: -1 }), /time limit/)
  const bad = clone(vault)
  get(bad, 'first').amount = '0'
  assert.match((await execute(bad)).results.first.message, /Empty deposit/)
  assert.equal((await execute(vault)).results.check.status, 'pass')
})
