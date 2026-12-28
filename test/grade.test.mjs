import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { notebook } from '../src/schema.mjs'
import { vault } from '../src/samples.mjs'
test('headless grader handles a branch, failing expectation and invalid input', () => {
  const dir = mkdtempSync(join(tmpdir(), 'score-'))
  try {
    const file = join(dir, 'grade.json')
    const n = notebook(vault)
    n.branches.push({ ...structuredClone(vault), name: 'exercise' })
    n.branches[1].cells.find((x) => x.id === 'check').expected = '1251'
    writeFileSync(file, JSON.stringify(n))
    const run = (branch) =>
      spawnSync(process.execPath, ['scripts/grade.mjs', file, branch], { encoding: 'utf8', timeout: 45000 })
    const ok = run('main')
    assert.equal(ok.status, 0, ok.stderr)
    assert.equal(JSON.parse(ok.stdout).results.final.value, '1250')
    const bad = run('exercise')
    assert.equal(bad.status, 1, bad.stderr)
    assert.equal(JSON.parse(bad.stdout).results.check.status, 'fail')
    writeFileSync(file, '[]')
    assert.equal(run('main').status, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
