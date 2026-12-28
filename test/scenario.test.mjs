import test from 'node:test'
import assert from 'node:assert/strict'
import { execute, forkAt } from '../src/engine.mjs'
import { vault } from '../src/samples.mjs'

test('instructor changes a deposit and a reader forks a new ending', async () => {
  const book = structuredClone(vault)
  const initial = await execute(book)
  assert.equal(initial.results.first.value, '1000')
  assert.equal(initial.results.check.status, 'pass')
  book.cells.find((c) => c.id === 'first').amount = '1500'
  const changed = await execute(book, { previous: initial })
  assert.equal(changed.results.first.value, '1500')
  assert.notEqual(
    changed.results.first.receipt.transactionHash,
    initial.results.first.receipt.transactionHash,
  )
  assert.equal(changed.results.final.value, '1750')
  assert.equal(changed.results.check.status, 'fail')
  assert.deepEqual(changed.results.curve.values, ['1500', '2000', '1750'])
  const branch = forkAt(book, 'exit')
  branch.cells.find((c) => c.id === 'exit').amount = '750'
  const alternative = await execute(branch)
  assert.equal(alternative.results.final.value, '1250')
  assert.equal(alternative.results.check.status, 'pass')
  assert.equal((await execute(book)).results.final.value, '1750')
})
