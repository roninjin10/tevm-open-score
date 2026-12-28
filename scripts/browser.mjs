import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { serve } from './serve.mjs'
import { storageKey } from '../src/storage.mjs'
const server = serve(0)
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
console.log('Chromium', browser.version())
const errors = []
async function open(width, height, seed) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: width < 600,
    reducedMotion: 'reduce',
  })
  const p = await context.newPage()
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith('blob:')) errors.push('External request ' + r.url())
  })
  if (seed) await p.addInitScript(([key, text]) => localStorage.setItem(key, text), [storageKey, seed])
  const t = performance.now()
  await p.goto(base)
  await p.waitForSelector('#results .badge:not(.muted)')
  console.log(width + 'px · navigation to completed results', Math.round(performance.now() - t) + ' ms')
  return p
}
const wait = async (p) => {
  await p.waitForSelector('#results .badge:not(.muted)')
}
const click = (p, selector) => p.locator(selector).first().click()
const act = (p, name) => click(p, '[data-act="' + name + '"]')
const check = async (p, selector, text) =>
  assert.ok((await p.locator(selector).first().innerText()).includes(text), selector + ' missing ' + text)
const assertFits = async (p) =>
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow')
async function editFork(p, phone = false) {
  await assertFits(p)
  await check(p, '.score', '1,250')
  await p.locator('#cell-first input').fill('1500')
  assert.equal(await p.locator('#cell-final.stale').count(), 1)
  await wait(p)
  await check(p, '#cell-final', '1,750')
  await check(p, '#cell-check', 'Expected = 1250')
  await check(p, '.score', '1,750')
  await click(p, '#cell-first .receipt')
  await check(p, 'dialog', '1500')
  await check(p, 'dialog', 'transactionHash')
  await act(p, 'close')
  await click(p, '#cell-exit .more')
  await click(p, '#menu [data-act=fork]')
  assert.equal(await p.locator('dialog select').inputValue(), 'exit')
  await p.locator('dialog input').fill('Alternative')
  await click(p, 'dialog button[type=submit]')
  await wait(p)
  await p.locator('#cell-exit input').fill('750')
  await wait(p)
  await check(p, '#cell-final', '1,250')
  await check(p, '.badge', 'All passed')
  if (phone) {
    await act(p, 'show-results')
    await assertFits(p)
  }
  await act(p, 'compare')
  await p.waitForSelector('.diff')
  await check(p, '.diff', '1,750')
  await check(p, '.diff', '1,250')
  if (!phone && process.env.CAPTURE) await p.screenshot({ path: 'docs/compare.png' })
  await act(p, 'close')
  await p.reload()
  await wait(p)
  await check(p, '.branch', 'Alternative')
  await act(p, 'branches')
  await click(p, '#menu [data-act=branch]')
  await wait(p)
  await check(p, '.score', '1,750')
  console.log(
    'Edited deposit, saw stale descendants and recomputed receipt, forked, compared, restored both branches',
  )
}
try {
  const p = await open(1440, 960)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  if (process.env.CAPTURE) await p.screenshot({ path: 'docs/vault.png' })
  await p.context().setOffline(true)
  await editFork(p)
  await p.context().setOffline(false)
  await act(p, 'export')
  const file = p.waitForEvent('download')
  await act(p, 'json')
  const path = await (await file).path()
  const saved = JSON.parse(await readFile(path, 'utf8'))
  assert.equal(saved.branches.length, 2)
  await p.locator('#file').setInputFiles(path)
  await p.locator('.library>button').nth(3).waitFor()
  await wait(p)
  assert.equal(await p.locator('.library>button').count(), 4)
  await p
    .locator('#file')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"version":33}') })
  await p.locator('dialog[open]').filter({hasText:'Import failed'}).waitFor()
  await check(p, 'dialog', 'Import failed')
  await act(p, 'close')
  await act(p, 'run')
  await act(p, 'cancel')
  await check(p, '.notice', 'cancelled')
  await act(p, 'run')
  await wait(p)
  await p.locator('#cell-exit').focus()
  await p.keyboard.press('Alt+ArrowDown')
  assert.equal(await p.locator('#cells article').nth(4).getAttribute('data-cell'), 'exit')
  await wait(p)
  await check(p, '.score', '1,750')
  await act(p, 'undo')
  await wait(p)
  await p.locator('#cell-first .grip').dragTo(p.locator('#cell-topup .cell-name'))
  assert.equal(await p.locator('#cells article').nth(2).getAttribute('data-cell'), 'first')
  await wait(p)
  await act(p, 'undo')
  await wait(p)
  await p.locator('#cell-first input').fill('1.5')
  await check(p, '.input-error', 'whole number')
  await p.locator('#cell-first input').fill('1000')
  await wait(p)
  await check(p, '.badge', 'All passed')
  await click(p, '.library [data-id="1"]')
  await wait(p)
  await p.locator('#cell-clock input').fill('3599')
  await wait(p)
  await check(p, '#cell-release', 'Vault locked')
  await check(p, '#cell-rest', 'Blocked')
  await click(p, '#cell-release .receipt')
  await check(p, 'dialog', 'reverted')
  await act(p, 'close')
  const before = performance.now()
  await click(p, '.library [data-id="2"]')
  await wait(p)
  await check(p, '.fraction', '3 / 3')
  console.log(
    'Largest sample 13 cells · click to results',
    Math.round(performance.now() - before) + ' ms',
    await p.locator('.run-stats').innerText(),
  )
  const pdf = await p.pdf({ format: 'A4' })
  assert.ok(pdf.length > 10000)
  console.log('Print PDF bytes', pdf.length)
  await act(p, 'new')
  await p.locator('[name=title]').fill('My study')
  await click(p, 'dialog [type=submit]')
  await p.waitForSelector('.empty-book')
  for (const k of ['fixture', 'call', 'time', 'expect', 'plot', 'markdown']) {
    await click(p, '#cells .add')
    await act(p, 'add-' + k)
    if (k === 'expect') await p.locator('[name=expected]').fill('100')
    if (k === 'markdown') await p.locator('textarea').fill('**Note** <script>bad()</script>')
    await click(p, 'dialog [type=submit]')
    await wait(p)
  }
  await check(p, '.badge', 'All passed')
  await check(p, '.markdown', '<script>bad()</script>')
  assert.equal(await p.locator('.markdown script').count(), 0)
  await act(p, 'help')
  await act(p, 'reset')
  await click(p, 'dialog button[type=submit]')
  await wait(p)
  assert.equal(await p.locator('.library>button').count(), 3)
  await check(p, '.score', '1,250')
  console.log(
    'Desktop offline reload, transfer, errors, cancel/retry, keyboard reorder, time lock, six editors, reset passed',
  )
  await p.context().close()
  const mobile = await open(390, 844)
  if (process.env.CAPTURE) await mobile.screenshot({ path: 'docs/phone.png' })
  await editFork(mobile, true)
  await mobile.locator('#bar .panel').tap()
  await mobile.locator('[data-act=samples]').tap()
  await click(mobile, 'dialog [data-id="0"]')
  await wait(mobile)
  await assertFits(mobile)
  for (const width of [320, 375, 640, 768, 1024, 1280]) {
    await mobile.setViewportSize({ width, height: 840 })
    await assertFits(mobile)
  }
  await mobile.context().close()
  const v1 = await readFile('fixtures/upgrade-v1.json', 'utf8')
  const old = await open(1100, 800, v1)
  await check(old, 'h1', 'Legacy study')
  await check(old, '#cell-old', '17')
  assert.equal(await old.evaluate((k) => localStorage.getItem(k + '.v1'), storageKey), v1)
  assert.equal(await old.evaluate((k) => JSON.parse(localStorage.getItem(k)).version, storageKey), 2)
  await old.context().close()
  const damaged = await open(1280, 860, '{broken')
  await check(damaged, 'dialog', 'Recover saved work')
  await act(damaged, 'recover')
  assert.equal(await damaged.evaluate((k) => JSON.parse(localStorage.getItem(k)).version, storageKey), 2)
  assert.deepEqual(errors, [])
  console.log('Phone, migration, recovery and context isolation passed · no page errors or external requests')
} finally {
  await browser.close()
  server.close()
}
