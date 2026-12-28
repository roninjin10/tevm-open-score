import { stat, readFile } from 'node:fs/promises'
import { parseNotebook, MAX_BYTES, guard } from '../src/schema.mjs'
import { activeBook } from '../src/graph.mjs'
import { execute } from '../src/engine.mjs'
try {
  const [, , file, branch] = process.argv
  guard(file, 'Usage: npm run grade -- notebook.json [branch]')
  const info = await stat(file)
  guard(info.isFile() && info.size <= MAX_BYTES, 'Expected a regular notebook file up to 256 KiB.')
  const n = parseNotebook(await readFile(file, 'utf8'))
  if (branch) n.active = branch
  const book = activeBook(n)
  guard(book, 'Unknown branch.')
  const run = await execute(book)
  const checks = book.cells.filter((c) => c.kind === 'expect').length
  const passed = checks > 0 && Object.values(run.results).every((r) => r.status === 'pass')
  console.log(JSON.stringify({ title: book.title, branch: book.name, checks, passed, ...run }, null, 2))
  if (!passed) process.exitCode = 1
} catch (e) {
  console.error(e.message)
  process.exitCode = 2
}
