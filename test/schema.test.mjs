import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseNotebook, notebook, validateBook, MAX_BYTES } from '../src/schema.mjs'
import { vault, samples } from '../src/samples.mjs'
import { restore, loadWorkspace, storageKey, saveWorkspace } from '../src/storage.mjs'
import { plan } from '../src/graph.mjs'
const legacy = readFileSync('fixtures/upgrade-v1.json', 'utf8')
test('malformed and executable imports fail closed', () => {
  for (const text of [
    '{',
    'null',
    ' '.repeat(MAX_BYTES + 1),
    '{"version":0}',
    JSON.stringify({ ...notebook(vault), script: 'bad' }),
  ])
    assert.throws(() => parseNotebook(text))
  for (const mutate of [
    (c) => (c[2].after = 'constructor'),
    (c) => (c[0].id = 'toString'),
    (c) => (c[0].id = c[2].id),
    (c) => (c[1].actor = 'Mallory'),
    (c) => (c[1].amount = 1),
    (c) => (c[1].amount = '1.2'),
    (c) => (c[1].amount = '-1'),
    (c) => (c[1].amount = '9'.repeat(33)),
    (c) => (c[1].method = 'eval'),
    (c) => (c[0].bytecode = '0x'),
    (c) => (c[2].kind = 'script'),
    (c) => (c[0].unlock = '31536001'),
    (c) => (c[5].after = 'curve'),
    (c) => (c[6].sources = []),
    (c) => (c[7].text = 'a'.repeat(4001)),
    (c) => c.push(...Array(50).fill(c[0])),
  ]) {
    const book = structuredClone(vault)
    mutate(book.cells)
    assert.throws(() => parseNotebook(JSON.stringify(notebook(book))))
  }
  const cycle = structuredClone(vault)
  cycle.cells[1].after = 'exit'
  assert.throws(() => plan(cycle), /cycle/)
  const empty = structuredClone(vault)
  empty.cells = []
  assert.deepEqual(validateBook(empty), [])
})
test('versioned samples are reproducible and migration retains original', () => {
  for (const b of samples) {
    const text = readFileSync('examples/' + b.title.toLowerCase().replaceAll(' ', '-') + '.json', 'utf8')
    assert.deepEqual(parseNotebook(text), notebook(b))
  }
  const store = new Map([[storageKey, legacy]])
  const storage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
  const { data } = loadWorkspace(storage)
  assert.equal(store.get(storageKey + '.v1'), legacy)
  assert.equal(data.version, 2)
  assert.equal(data.books[0].branches[0].cells[1].amount, '17')
  assert.deepEqual(restore(store.get(storageKey)), data)
  store.set(storageKey, 'corrupt')
  assert.equal(loadWorkspace(storage).recovery, 'corrupt')
  assert.equal(store.get(storageKey), 'corrupt')
  assert.throws(() => saveWorkspace(storage, { ...data, selected: 999 }))
  assert.equal(store.get(storageKey), 'corrupt')
})
