import { deps, validateBook, guard } from './schema.mjs'

export function forkAt(book, id, name = 'fork') {
  validateBook(book)
  guard(
    book.cells.some((c) => c.id === id),
    'Choose a cell to fork.',
  )
  const copy = structuredClone(book)
  copy.name = name
  copy.fork = { parent: book.name, cell: id }
  validateBook(copy)
  return copy
}

export function plan(book, previous) {
  const order = validateBook(book),
    stale = new Set(),
    signatures = {}
  for (const cell of order) {
    const { title, ...data } = cell
    signatures[cell.id] = JSON.stringify(data)
    if (
      !previous?.results[cell.id] ||
      previous.signatures[cell.id] !== signatures[cell.id] ||
      deps(cell).some((key) => stale.has(key)) ||
      previous.results[cell.id].status === 'error'
    )
      stale.add(cell.id)
  }
  return { order, stale, signatures }
}

export const activeBook = (notebook) => notebook.branches.find((b) => b.name === notebook.active)
export function compare(left, right) {
  const ids = new Set([...Object.keys(left.results), ...Object.keys(right.results)])
  const summary = (r) => [r?.status, r?.value, r?.values, r?.message, r?.receipt?.transactionHash]
  return [...ids].map((id) => {
    const a = left.results[id],
      b = right.results[id]
    return {
      id,
      a,
      b,
      changed:
        left.signatures[id] !== right.signatures[id] ||
        JSON.stringify(summary(a)) !== JSON.stringify(summary(b)),
    }
  })
}
