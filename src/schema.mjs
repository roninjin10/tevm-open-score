// Values travel as canonical base-10 strings, including in JSON exports.
export const VERSION = 2
export const MAX_BYTES = 256 * 1024
export const actors = ['Alice', 'Bob', 'Cara']
export const methods = ['deposit', 'withdraw', 'balance', 'total']
export const kinds = ['fixture', 'call', 'time', 'expect', 'markdown', 'plot']
export const isState = (cell) => ['fixture', 'call', 'time'].includes(cell.kind)
export const deps = (c) => (c.kind === 'plot' ? c.sources : c.after ? [c.after] : [])
export const uid = () => 'c' + crypto.randomUUID().replaceAll('-', '').slice(0, 12)
export function guard(ok, reason) {
  if (!ok) throw new Error(reason)
}
const line = (s, n = 90) => typeof s === 'string' && !!s.trim() && s.length <= n && !/[\u0000-\u001f]/.test(s)
const id = (x) => line(x, 40) && /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(x) && !(x in Object.prototype)
const keys = (o, list) =>
  o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every((k) => list.split(' ').includes(k))
const uint = (v) => typeof v === 'string' && /^(0|[1-9]\d{0,31})$/.test(v)
const shapes = {
  fixture: 'unlock',
  call: 'after method actor amount',
  time: 'after seconds',
  expect: 'after operator expected',
  markdown: 'text',
  plot: 'sources',
}
export function validateBook(b) {
  guard(
    keys(b, 'version name title subtitle cells fork') && b.version === VERSION,
    'Unsupported notebook version or fields.',
  )
  guard(
    line(b.name, 40) && line(b.title, 72) && line(b.subtitle, 220),
    'Enter a branch name, title and description within the length limits.',
  )
  if (b.fork !== undefined)
    guard(keys(b.fork, 'parent cell') && line(b.fork.parent, 40) && id(b.fork.cell), 'Invalid branch origin.')
  guard(Array.isArray(b.cells) && b.cells.length <= 48, 'Use at most 48 cells per branch.')
  const index = new Map()
  for (const [n, c] of b.cells.entries()) {
    const label = 'Cell ' + (n + 1)
    guard(
      c && kinds.includes(c.kind) && keys(c, 'kind id title ' + shapes[c.kind]),
      label + ' has unknown fields or type.',
    )
    guard(id(c.id) && !index.has(c.id) && line(c.title, 72), label + ' needs a unique ID and title.')
    index.set(c.id, c)
    if (shapes[c.kind].includes('after')) guard(id(c.after), label + ' needs a source.')
    switch (c.kind) {
      case 'fixture':
        guard(
          uint(c.unlock) && BigInt(c.unlock) <= 31536000n,
          label + ' requires an unlock delay of 0–31536000 seconds.',
        )
        break
      case 'time':
        guard(
          uint(c.seconds) && BigInt(c.seconds) > 0n && BigInt(c.seconds) <= 31536000n,
          label + ' requires 1–31536000 seconds.',
        )
        break
      case 'call':
        guard(
          methods.includes(c.method) && actors.includes(c.actor) && uint(c.amount),
          label + ' needs a valid method, account and unsigned whole number (up to 32 digits).',
        )
        break
      case 'expect':
        guard(
          ['=', '≥', '≤', '≠'].includes(c.operator) && uint(c.expected),
          label + ' needs an operator and unsigned whole number.',
        )
        break
      case 'plot':
        guard(
          Array.isArray(c.sources) &&
            c.sources.length >= 1 &&
            c.sources.length <= 20 &&
            c.sources.every(id) &&
            new Set(c.sources).size === c.sources.length,
          label + ' needs 1–20 unique points.',
        )
        break
      case 'markdown':
        guard(typeof c.text === 'string' && c.text.length <= 4000, label + ' exceeds 4000 characters.')
        break
    }
  }
  for (const c of b.cells)
    for (const ref of deps(c)) {
      guard(index.has(ref) && isState(index.get(ref)), c.title + ' needs a valid state source.')
    }
  const path = new Set(),
    done = new Set(),
    order = []
  const visit = (c) => {
    if (done.has(c.id)) return
    guard(!path.has(c.id), 'Dependency cycle at ' + c.title + '. Choose an earlier state.')
    path.add(c.id)
    for (const ref of deps(c)) visit(index.get(ref))
    path.delete(c.id)
    done.add(c.id)
    order.push(c)
  }
  b.cells.forEach(visit)
  return order
}
export const notebook = (book) => ({ version: VERSION, active: book.name, branches: [structuredClone(book)] })
export function validateNotebook(n) {
  guard(
    keys(n, 'version active branches') &&
      n.version === VERSION &&
      Array.isArray(n.branches) &&
      n.branches.length >= 1 &&
      n.branches.length <= 8,
    'Use a version 2 notebook with 1–8 branches.',
  )
  const names = new Set()
  for (const b of n.branches) {
    validateBook(b)
    guard(!names.has(b.name), 'Duplicate branch name.')
    names.add(b.name)
  }
  guard(names.has(n.active), 'Missing active branch.')
  guard(
    new TextEncoder().encode(JSON.stringify(n)).length <= MAX_BYTES,
    'Notebook exceeds 256 KiB. Export fewer branches.',
  )
  return n
}
export function parseNotebook(text) {
  guard(
    typeof text === 'string' && new TextEncoder().encode(text).length <= MAX_BYTES,
    'File exceeds the 256 KiB limit.',
  )
  let n
  try {
    n = JSON.parse(text)
  } catch {
    throw Error('Invalid JSON. Choose an Open Score JSON file.')
  }
  if (n?.version === 1 && keys(n, 'version title description cells'))
    n = notebook({ version: 2, name: 'main', title: n.title, subtitle: n.description, cells: n.cells })
  return validateNotebook(n)
}
