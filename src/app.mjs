import './guide.mjs'
import { samples } from './samples.mjs'
import { defaults, loadWorkspace, saveWorkspace, restore } from './storage.mjs'
import {
  labels,
  icon,
  btn,
  num,
  idx,
  esc,
  options,
  cellView,
  rail,
  toolbar,
  heading,
  resultsView,
  plotTable,
  glyph,
} from './view.mjs'
import { activeBook, forkAt, compare, plan } from './graph.mjs'
import {
  actors,
  methods,
  kinds,
  deps,
  isState,
  uid,
  validateBook,
  validateNotebook,
  parseNotebook,
  notebook,
  MAX_BYTES,
  guard,
} from './schema.mjs'

const $ = (q) => document.querySelector(q)
const root = $('#app'),
  sheet = $('#sheet'),
  menu = $('#menu')
let loaded
try {
  loaded = loadWorkspace(localStorage)
} catch {
  loaded = { data: defaults(), reason: 'Local storage is unavailable.' }
}
let data = loaded.data,
  saved = !loaded.reason,
  recovery = loaded.recovery
const group = () => data.books[data.selected],
  current = () => activeBook(group())
const byId = (id) => current().cells.find((c) => c.id === id)
let last,
  worker,
  busy = false,
  results = {},
  timer,
  deadline,
  toastTimer,
  problem = '',
  undo = [],
  redo = [],
  drafting,
  compareRun
let dragId, menuTrigger
function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  $('#toast').hidden = false
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3500)
}
function persist() {
  try {
    guard(recovery === undefined, 'Resolve recovery before saving.')
    saveWorkspace(localStorage, data)
    saved = true
  } catch (e) {
    saved = false
    toast('Unsaved · ' + e.message + ' Export a backup.')
  }
}
function closeMenu() {
  menu.hidden = true
  menu.innerHTML = ''
}
function render() {
  const book = current(),
    active = document.activeElement,
    parent = active?.closest('[data-cell]')?.dataset.cell
  const field = active?.dataset.field,
    pos = active?.selectionStart
  const scroll = $('.outline')?.scrollTop ?? 0
  const scrollLib = $('.library')?.scrollTop ?? 0
  const focus = active?.dataset.act,
    focusId = active?.dataset.id
  const openMenu = !menu.hidden
  document.title = book.title + ' · Open Score'
  root.innerHTML =
    rail(data, book) +
    `<div class="workspace">
 ${toolbar(book, busy, saved)}
 <main>${heading(book)}
 ${problem ? '<div class="notice" role="alert">' + icon('Info') + esc(problem) + btn('run', '', 'Run all', 'plain') + '</div>' : ''}
 <div class="columns">
  <section id="cells" tabindex="-1" aria-label="Notebook cells">
   <div class="row-title"><h2>Cells <span class="counter">${book.cells.length}</span></h2>
   <div class="row tools">
    ${undo.length ? btn('undo', 'Undo2', '', 'tiny plain', 'Undo') : ''}${redo.length ? btn('redo', 'Redo2', '', 'tiny plain', 'Redo') : ''}
    ${btn('show-results', 'ChartNoAxesCombined', 'Results', 'plain show-results')}
    ${btn('add', 'Plus', 'Add cell' + icon('ChevronDown', 14), 'outline-btn add')}
   </div></div>
   ${book.cells.map((c, i) => cellView(c, i, book, results[c.id], busy)).join('') || `<div class="empty-book">${icon('NotebookPen', 36)}<h2>Start a notebook</h2><p>Deploy a vault to create your first state, or write a note.</p>${btn('add-fixture', 'Box', 'Deploy vault', 'primary')}${btn('samples', 'BookOpen', 'Browse samples', 'plain')}</div>`}
   ${book.cells.length ? btn('add', 'PlusCircle', 'Add cell', 'tail plain') : ''}
  </section>
  ${resultsView(book, results, busy, last)}
 </div>
 </main></div>`
  if (openMenu) {
    const target = Array.from(root.querySelectorAll('[data-act="' + menuTrigger.dataset.act + '"]')).find(
      (el) => el.dataset.id === menuTrigger.dataset.id,
    )
    if (target) {
      menuTrigger = target
      positionMenu()
    } else closeMenu()
  }
  $('.outline').scrollTop = scroll
  $('.library').scrollTop = scrollLib
  if (!sheet.open && !openMenu) {
    const target = parent ? $('#cell-' + parent) : null
    if (field && target) {
      const input = target.querySelector('[data-field="' + field + '"]')
      input?.focus({ preventScroll: true })
      if (pos != null) input?.setSelectionRange(pos, pos)
    } else if (parent && active?.tagName === 'ARTICLE') target?.focus({ preventScroll: true })
    else if (focus && root.querySelector('[data-act="' + focus + '"]')) {
      const item = Array.from(root.querySelectorAll('[data-act="' + focus + '"]')).find(
        (e) => e.dataset.id === focusId,
      )
      item?.focus({ preventScroll: true })
    }
  }
}
function stop() {
  clearTimeout(timer)
  clearTimeout(deadline)
  worker?.terminate()
  worker = null
  busy = false
}
function interrupted(message) {
  stop()
  problem = message
  render()
}
function start(fresh = false, delay = 0, compareBook = null) {
  stop()
  problem = ''
  const book = compareBook ?? current()
  const previous = fresh || compareBook ? undefined : last
  if (!compareBook) {
    const { stale } = plan(book, previous)
    results = Object.fromEntries(
      Object.entries(previous?.results ?? {}).filter(([id]) => byId(id) && !stale.has(id)),
    )
  }
  busy = !!book.cells.length
  render()
  if (!busy) {
    const empty = { results: {}, signatures: {}, steps: 0, recomputed: [], ms: 0 }
    if (compareBook) comparison(book, empty)
    else last = empty
    return
  }
  timer = setTimeout(() => {
    const fail = (reason) => {
      if (compareBook && sheet.open) sheet.close()
      interrupted('Execution stopped · ' + reason)
    }
    try {
      const task = new Worker('./worker.js', { type: 'module' })
      worker = task
      deadline = setTimeout(
        () => fail('30 second limit reached. Split the notebook into smaller runs.'),
        30000,
      )
      task.onerror = (e) => fail(e.message || 'Could not load the local engine. Reload after building.')
      task.onmessage = ({ data: { run, error, id } }) => {
        if (worker !== task) return
        if (error) return fail(error)
        if (id) {
          document.getElementById('cell-' + id)?.classList.add('working')
          return
        }
        stop()
        if (compareBook) {
          render()
          comparison(book, run)
          return
        }
        last = run
        results = run.results
        render()
      }
      task.postMessage({ book, previous })
    } catch (e) {
      fail(e.message)
    }
  }, delay)
}
function switchTo(index, branch) {
  stop()
  data.selected = index
  if (branch) group().active = branch
  last = undefined
  undo = []
  redo = []
  drafting = null
  document.body.classList.remove('drawer')
  persist()
  start(true)
  window.scrollTo(0, 0)
}
function update(book, { delay = 0, merge = false } = {}) {
  validateBook(book)
  const next = structuredClone(group())
  next.branches[next.branches.findIndex((b) => b.name === next.active)] = book
  validateNotebook(next)
  if (!merge) {
    undo.push(current())
    if (undo.length > 35) undo.shift()
  }
  redo = []
  data.books[data.selected] = next
  persist()
  start(false, delay)
}
function history(back) {
  const from = back ? undo : redo,
    to = back ? redo : undo
  if (!from.length) return
  to.push(current())
  group().branches[group().branches.indexOf(current())] = from.pop()
  persist()
  start()
}
function addNotebook(n) {
  guard(data.books.length < 12, 'Library full (12 notebooks). Export and remove an old notebook first.')
  validateNotebook(n)
  data.books.push(n)
  switchTo(data.books.length - 1)
}
const close = () => {
  sheet.close()
}
function modal(title, content, submit, label = 'Save', wide = false) {
  closeMenu()
  sheet.className = wide ? 'wide' : ''
  sheet.innerHTML = `<form><div class="modal-head"><h2 id="dialog-title">${esc(title)}</h2>${btn('close', 'X', '', 'plain tiny', 'Close dialog')}</div>
 <div class="modal-body">${content}<div id="form-error" role="alert"></div></div>
 ${submit ? '<div class="actions">' + btn('close', '', 'Cancel', 'outline-btn') + '<button type="submit" class="primary">' + esc(label) + '</button></div>' : ''}</form>`
  sheet.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    if (!submit) return
    try {
      submit(Object.fromEntries(new FormData(e.target)))
      close()
    } catch (err) {
      $('#form-error').textContent = err.message
    }
  }
  if (!sheet.open) sheet.showModal()
  sheet.querySelector('[autofocus]')?.focus()
}
function pop(trigger, content) {
  menuTrigger = trigger
  menu.innerHTML = content
  menu.hidden = false
  positionMenu()
  menu.querySelector('button')?.focus({ preventScroll: true })
}
function positionMenu() {
  if (menu.hidden || !menuTrigger) return
  const box = menuTrigger.getBoundingClientRect(),
    width = menu.offsetWidth,
    h = menu.offsetHeight
  menu.style.left = Math.max(8, Math.min(innerWidth - width - 8, box.right - width)) + 'px'
  menu.style.top = Math.max(8, box.bottom + h + 10 < innerHeight ? box.bottom + 5 : box.top - h - 5) + 'px'
}
function jump(id) {
  document.body.classList.remove('drawer')
  const el = document.getElementById('cell-' + id)
  el?.focus({ preventScroll: true })
  el?.scrollIntoView({
    block: 'center',
    behavior: matchMedia('(prefers-reduced-motion)').matches ? 'instant' : 'smooth',
  })
}
function download(content, name) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  const tag = document.createElement('a')
  tag.href = url
  tag.download = name + '.json'
  tag.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
const filename = () =>
  current()
    .title.toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
const formField = (name, title, value, extra = '') =>
  `<label>${title}<input required name="${name}" value="${esc(value)}" ${extra}></label>`
const choose = (name, title, value, choices) =>
  `<label>${title}<select required name="${name}">${options(choices, value)}</select></label>`
const numeric = (name, title, value) =>
  formField(name, title, value, 'inputmode="numeric" pattern="[0-9]+" maxlength="32"')
function bookDialog(isNew) {
  const { title, subtitle } = current()
  modal(
    isNew ? 'New notebook' : 'Notebook details',
    formField(
      'title',
      'Notebook title',
      isNew ? '' : title,
      'autofocus maxlength="72" placeholder="Untitled notebook"',
    ) +
      formField(
        'subtitle',
        'Description',
        isNew ? 'An executable vault study.' : subtitle,
        'maxlength="220"',
      ) +
      (isNew ? '' : btn('remove-book', 'Trash2', 'Remove notebook', 'plain danger')),
    (fields) => {
      if (isNew) addNotebook(notebook({ ...fields, name: 'main', cells: [], version: 2 }))
      else {
        const n = structuredClone(group())
        n.branches.forEach((b) => Object.assign(b, fields))
        validateNotebook(n)
        data.books[data.selected] = n
        undo = []
        redo = []
        persist()
        render()
      }
    },
    isNew ? 'Create notebook' : 'Save details',
  )
}
function forkDialog(id) {
  const book = current()
  if (!book.cells.length) return toast('Add a cell before forking.')
  let index = 1
  while (group().branches.some((b) => b.name === 'fork-' + index)) index++
  modal(
    'Fork branch',
    '<p>Copy this notebook and its ending to an independent branch. Begin editing at the selected cell.</p>' +
      formField('name', 'Branch name', 'fork-' + index, 'autofocus maxlength="40"') +
      choose(
        'cell',
        'Fork at',
        id || book.cells[0].id,
        book.cells.map((c, i) => [c.id, idx(i) + ' · ' + c.title]),
      ),
    ({ cell, name }) => {
      const copy = structuredClone(group())
      copy.branches.push(forkAt(book, cell, name.trim()))
      validateNotebook(copy)
      data.books[data.selected] = copy
      switchTo(data.selected, name.trim())
      jump(cell)
      toast('Editing ' + name.trim() + ' · original preserved')
    },
    'Create fork',
  )
}
function editDialog(kind, id) {
  const b = current(),
    old = byId(id),
    states = b.cells.filter((c) => isState(c) && c.id !== id)
  const refs = states.map((c) => [c.id, idx(b.cells.indexOf(c)) + ' · ' + c.title])
  if (!states.length && !['fixture', 'markdown'].includes(kind))
    return toast('Deploy a fixture before adding this cell.')
  const c = old ?? {
    id: uid(),
    kind,
    title: labels[kind],
    after: states.at(-1)?.id,
    method: 'deposit',
    amount: '100',
    actor: 'Alice',
    expected: '0',
    operator: '=',
    seconds: '60',
    unlock: '0',
    text: '',
    sources: states.slice(-10).map((x) => x.id),
  }
  let fields = formField('title', 'Cell title', c.title, 'maxlength="72" autofocus')
  if (['call', 'expect', 'time'].includes(kind))
    fields += choose('after', kind === 'expect' ? 'Observed cell' : 'Input state', c.after, refs)
  if (kind === 'fixture')
    fields +=
      numeric('unlock', 'Unlock after (seconds)', c.unlock) +
      '<p>Deploy a new StudyVault on an isolated Tevm client. The teaching clock starts at zero.</p>'
  if (kind === 'call')
    fields +=
      choose('method', 'Method', c.method, methods) +
      choose('actor', 'Account', c.actor, actors) +
      numeric('amount', 'Amount (whole units)', c.amount) +
      '<p>Deposit and withdraw mine transactions. Balance and total read state with eth_call.</p>'
  if (kind === 'time') fields += numeric('seconds', 'Advance teaching clock by (seconds)', c.seconds)
  if (kind === 'expect')
    fields +=
      choose('operator', 'Comparison', c.operator, ['=', '≠', '≥', '≤']) +
      numeric('expected', 'Expected units', c.expected)
  if (kind === 'plot')
    fields +=
      '<fieldset><legend>Points in document order · choose up to 20</legend>' +
      refs
        .map(
          ([v, l]) =>
            '<label class="checkbox"><input type="checkbox" name="sources" value="' +
            v +
            '" ' +
            (c.sources.includes(v) ? 'checked' : '') +
            '>' +
            esc(l) +
            '</label>',
        )
        .join('') +
      '</fieldset>'
  if (kind === 'markdown')
    fields +=
      '<label>Markdown<textarea name="text" rows="7" maxlength="4000" placeholder="Write an observation…">' +
      esc(c.text) +
      '</textarea></label><p>Use ## for headings, **bold** and `inline code`. HTML is displayed as text.</p>'
  modal(
    (old ? 'Edit ' : 'Add ') + labels[kind].toLowerCase(),
    fields,
    (f) => {
      const next = structuredClone(b)
      const cell = { id: c.id, kind, ...f }
      if (kind === 'plot') cell.sources = new FormData(sheet.querySelector('form')).getAll('sources')
      if (old) next.cells[b.cells.indexOf(old)] = cell
      else next.cells.push(cell)
      update(next)
      setTimeout(() => jump(cell.id), 20)
    },
    old ? 'Save changes' : 'Add cell',
  )
  if (kind === 'call') {
    const m = $('[name=method]')
    m.onchange = () => {
      $('[name=amount]').closest('label').hidden = ['balance', 'total'].includes(m.value)
      $('[name=actor]').closest('label').hidden = m.value === 'total'
    }
    m.onchange()
  }
}
function details(c) {
  const r = results[c.id]
  const entries = (o) =>
    '<dl>' +
    Object.entries(o)
      .map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>')
      .join('') +
    '</dl>'
  const { kind, title, id, ...inputs } = c
  let body = '<span class="kicker">' + labels[kind] + ' · ' + esc(id) + '</span>'
  if (kind === 'plot') body += plotTable(c, current(), r)
  if (!r) body += '<p>Run the notebook to inspect observations.</p>'
  else if (r.message) body += '<p class="danger">' + esc(r.message) + '</p>'
  if (kind !== 'plot') {
    body += '<h3>Inputs</h3>' + entries(inputs)
    if (r?.mode) {
      body += '<h3>' + esc(r.mode === 'transaction' ? 'Mined transaction' : r.mode) + '</h3>'
      const { mode, receipt, message, ...output } = r
      body += entries(output)
      if (receipt) {
        const { movement, ...rest } = receipt
        body += '<h3>Tevm receipt</h3>' + entries(rest)
        if (movement) body += '<h3>Movement event</h3>' + entries(movement)
      }
      if (isState(c))
        body +=
          '<p>Values are whole synthetic units. Each write reports the total observed by eth_call after mining.</p>'
    }
  }
  modal(c.title, body)
}
function comparison(other, run) {
  const cellSummary = (c, r) => {
    if (!c) return '—'
    let input =
      c.kind === 'call'
        ? c.method +
          (['deposit', 'withdraw'].includes(c.method) ? ' ' + num(c.amount) : '') +
          ' ' +
          (c.method === 'total' ? '' : c.actor)
        : c.kind === 'expect'
          ? c.operator + ' ' + num(c.expected)
          : c.kind === 'time'
            ? c.seconds + ' s'
            : c.kind === 'markdown'
              ? c.text.replace(/\*\*|`/g, '')
              : c.kind === 'fixture'
                ? 'Unlock ' + c.unlock + ' s'
                : c.title
    return (
      esc(input) +
      '<small>' +
      esc(
        r.message ??
          (r.values
            ? r.values.map(num).join(' → ')
            : r.value != null
              ? num(r.value) + ' units'
              : r.mode === 'note'
                ? ''
                : r.status),
      ) +
      '</small>'
    )
  }
  const rows = compare(last, run)
  const content =
    choose(
      'compare',
      'Compare with',
      other.name,
      group()
        .branches.filter((b) => b !== current())
        .map((b) => b.name),
    ) +
    '<p>' +
    rows.filter((r) => r.changed).length +
    ' of ' +
    rows.length +
    ' cells differ. Each branch runs on an isolated client.</p>' +
    '<table class="diff"><thead><tr><th>Cell</th><th>' +
    esc(current().name) +
    '</th><th>' +
    esc(other.name) +
    '</th></tr></thead><tbody>' +
    rows
      .map(({ id, a, b, changed }) => {
        const x = byId(id),
          y = other.cells.find((c) => c.id === id)
        return (
          '<tr class="' +
          (changed ? 'changed' : '') +
          '"><td>' +
          esc(x?.title ?? y.title) +
          '</td><td>' +
          cellSummary(x, a) +
          '</td><td>' +
          cellSummary(y, b) +
          '</td></tr>'
        )
      })
      .join('') +
    '</tbody></table>'
  modal('Compare branches', content, null, '', true)
  $('[name=compare]').onchange = (e) => compareWith(e.target.value)
}
function compareWith(name) {
  if (group().branches.length < 2)
    return modal(
      'Compare branches',
      '<p>Fork a cell and change its inputs to compare two outcomes side by side.</p>' +
        btn('fork', 'GitFork', 'Fork branch', 'primary'),
    )
  if (busy || !last || problem) return toast('Finish a complete run before comparing.')
  const other = group().branches.find((b) => (name ? b.name === name : b !== current()))
  modal(
    'Compare branches',
    '<p>' +
      icon('LoaderCircle', 17, 'spin') +
      ' Running ' +
      esc(other.name) +
      ' locally…</p>' +
      btn('close', '', 'Cancel', 'outline-btn'),
  )
  compareRun = true
  start(true, 0, other)
}
sheet.addEventListener('close', () => {
  if (compareRun && busy) {
    stop()
    render()
  }
  compareRun = false
})
function move(id, index) {
  const b = structuredClone(current())
  const old = b.cells.findIndex((c) => c.id === id)
  if (old === index || index < 0 || index >= b.cells.length) return
  b.cells.splice(index, 0, ...b.cells.splice(old, 1))
  update(b)
  jump(id)
}
function moveDialog(id) {
  modal(
    'Move cell',
    '<p>Reordering changes presentation. State dependencies stay connected.</p>' +
      choose(
        'position',
        'Position',
        String(current().cells.indexOf(byId(id))),
        current().cells.map((c, i) => [String(i), idx(i) + ' · ' + c.title]),
      ),
    (f) => move(id, Number(f.position)),
    'Move',
  )
}
function removeCell(id) {
  const book = structuredClone(current()),
    removing = new Set([id])
  for (const c of validateBook(book)) if (deps(c).some((k) => removing.has(k))) removing.add(c.id)
  modal(
    'Remove ' + byId(id).title + '?',
    '<p>This also removes dependent cells. You can undo the change in this branch.</p><ul>' +
      book.cells
        .filter((c) => removing.has(c.id))
        .map((c) => '<li>' + esc(c.title) + '</li>')
        .join('') +
      '</ul>',
    () => {
      book.cells = book.cells.filter((c) => !removing.has(c.id))
      update(book)
    },
    'Remove ' + removing.size + (removing.size === 1 ? ' cell' : ' cells'),
  )
}
function library() {
  modal(
    'Sample library',
    '<p>Open a fresh copy. Existing work stays in your library.</p>' +
      samples
        .map((s, i) =>
          btn(
            'sample',
            'BookOpen',
            '<span>' + esc(s.title) + '<small>' + esc(s.subtitle) + '</small></span>' + icon('Plus', 16),
            'sample',
            '',
            i,
          ),
        )
        .join(''),
  )
}
function environment() {
  modal(
    'Local Tevm',
    '<p>Each fixture deploys StudyVault on an isolated memory client. Actors have synthetic gas balances. Ledger units are integers with no currency value.</p><p>Deposits, withdrawals and time advances are mined transactions. Time advances the contract’s teaching clock in seconds. A balance read uses eth_call. Assertions and plots derive from those readings.</p><p>Alice, Bob and Cara use local addresses ending in 0101, 0102 and 0103. No wallet or remote chain is involved.</p><a href="./StudyVault.sol" target="_blank" rel="noopener">Read the StudyVault source ↗</a>',
  )
}
function help() {
  modal(
    'Help & shortcuts',
    '<p>Edit a highlighted number to recalculate its dependents. Click a title to configure the cell and its input state. Use the grip to reorder without changing dependencies.</p><p>Try changing the initial deposit to 1500. Fork at the withdrawal, then make the assertion pass without editing its target. Compare the two branches.</p><table><tbody><tr><td>Run all cells</td><td>Ctrl / ⌘ + Enter</td></tr><tr><td>Navigate focused cells</td><td>↑ / ↓</td></tr><tr><td>Edit focused cell</td><td>Enter</td></tr><tr><td>Move focused cell</td><td>Alt + ↑ / ↓</td></tr><tr><td>Undo / redo cell edit</td><td>Ctrl / ⌘ + Z / Shift Z</td></tr><tr><td>Dismiss or cancel</td><td>Esc</td></tr></tbody></table><p>Work is kept in this browser. Export JSON before clearing site data.</p>' +
      btn('environment', 'Laptop', 'Execution details', 'outline-btn') +
      btn('reset', 'RotateCcw', 'Reset workspace', 'plain danger'),
  )
}
function reset() {
  modal(
    'Reset workspace?',
    '<p>This replaces all local notebooks and branches with the three originals. Export any work you need first.</p>' +
      btn('backup', 'Download', 'Back up workspace', 'outline-btn'),
    () => {
      data = defaults()
      recovery = undefined
      switchTo(0)
    },
    'Reset workspace',
  )
}
function handle(action, id, trigger) {
  const b = current(),
    c = byId(id)
  if (action.startsWith('add-')) return editDialog(action.slice(4))
  switch (action) {
    case 'sidebar':
      if (matchMedia('(max-width: 980px)').matches) {
        const visible = document.body.classList.toggle('drawer')
        $(visible ? '.rail-close' : '#bar .panel').focus({ preventScroll: true })
      } else document.body.classList.toggle('collapsed')
      break
    case 'switch':
      switchTo(Number(id))
      break
    case 'rename':
      bookDialog(false)
      break
    case 'new':
      bookDialog(true)
      break
    case 'remove-book':
      modal(
        'Remove notebook?',
        '<p>Remove ' + esc(group().branches[0].title) + ' and all its branches from this browser?</p>',
        () => {
          data.books.splice(data.selected, 1)
          if (!data.books.length)
            data.books.push(
              notebook({
                name: 'main',
                version: 2,
                title: 'Untitled notebook',
                subtitle: 'An executable vault study.',
                cells: [],
              }),
            )
          switchTo(0)
        },
        'Remove notebook',
      )
      break
    case 'jump':
      jump(id)
      break
    case 'run':
      start(true)
      break
    case 'cancel':
      interrupted('Run cancelled. Pending results have been left blank.')
      break
    case 'fork':
      forkDialog(id)
      break
    case 'compare':
      compareWith()
      break
    case 'branches':
      pop(
        trigger,
        '<strong>Branches</strong>' +
          group()
            .branches.map((branch, i) =>
              btn('branch', branch === b ? 'Check' : 'GitBranch', esc(branch.name), '', '', i),
            )
            .join('') +
          '<hr>' +
          btn('fork', 'GitFork', 'Fork branch') +
          (b.name === group().branches[0].name
            ? ''
            : btn('remove-branch', 'Trash2', 'Delete branch', 'danger')),
      )
      break
    case 'branch':
      switchTo(data.selected, group().branches[Number(id)].name)
      break
    case 'remove-branch':
      modal(
        'Delete ' + b.name + '?',
        '<p>The original and any other forks will be preserved.</p>',
        () => {
          group().branches = group().branches.filter((x) => x !== b)
          switchTo(data.selected, group().branches[0].name)
        },
        'Delete branch',
      )
      break
    case 'add':
      pop(
        trigger,
        kinds.map((k) => btn('add-' + k, glyph({ kind: k, method: 'deposit' }), labels[k])).join(''),
      )
      break
    case 'edit':
      editDialog(c.kind, id)
      break
    case 'cellmenu':
      pop(
        trigger,
        [
          ['edit', 'Pencil', 'Edit cell'],
          ['fork', 'GitFork', 'Fork from here'],
          ['details', 'ReceiptText', 'Inspect result'],
          ['move', 'ArrowDown', 'Move cell'],
          ['duplicate', 'Copy', 'Duplicate'],
          ['remove', 'Trash2', 'Remove cell'],
        ]
          .map(([a, p, l]) => btn(a, p, l, a === 'remove' ? 'danger' : '', '' + l, id))
          .join(''),
      )
      break
    case 'move':
      moveDialog(id)
      break
    case 'duplicate': {
      const copy = structuredClone(b),
        cell = { ...c, id: uid(), title: c.title.slice(0, 65) + ' copy' }
      copy.cells.splice(b.cells.indexOf(c) + 1, 0, cell)
      update(copy)
      jump(cell.id)
      break
    }
    case 'remove':
      removeCell(id)
      break
    case 'undo':
    case 'redo':
      history(action === 'undo')
      break
    case 'details':
      details(c)
      break
    case 'show-results':
      $('#results').focus()
      $('#results').scrollIntoView()
      break
    case 'export':
      pop(
        trigger,
        btn('json', 'FileJson', 'Notebook JSON') +
          btn('print', 'Printer', 'Print report') +
          btn('backup', 'Download', 'Workspace backup'),
      )
      break
    case 'json':
      download(JSON.stringify(group()), filename())
      break
    case 'backup':
      download(recovery ?? JSON.stringify(data), 'open-score-backup')
      break
    case 'print':
      if (!busy && !problem) window.print()
      else toast('Complete a run before printing.')
      break
    case 'samples':
      library()
      break
    case 'sample':
      addNotebook(notebook(samples[Number(id)]))
      close()
      break
    case 'close':
      close()
      break
    case 'import':
      $('#file').click()
      break
    case 'help':
      help()
      break
    case 'reset':
      reset()
      break
    case 'environment':
      environment()
      break
    case 'recover':
      recovery = undefined
      persist()
      close()
      render()
      break
  }
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]')
  if (!menu.hidden) closeMenu()
  if (!t) return
  try {
    handle(t.dataset.act, t.dataset.id, t)
  } catch (error) {
    if (sheet.open) $('#form-error').textContent = error.message
    else toast(error.message)
  }
})
window.addEventListener('resize', closeMenu)
document.addEventListener('scroll', positionMenu, true)
$('#file').onchange = async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    guard(file.size <= 3200000, 'File exceeds local limits.')
    const text = await file.text()
    let workspace
    try {
      workspace = JSON.parse(text)
    } catch {}
    if (workspace?.books) {
      const next = restore(text)
      modal(
        'Restore workspace?',
        '<p>Replace your current library with ' + next.books.length + ' notebooks from this backup?</p>',
        () => {
          data = next
          recovery = undefined
          switchTo(next.selected)
        },
        'Restore',
      )
    } else addNotebook(parseNotebook(text))
  } catch (error) {
    modal(
      'Import failed',
      '<p class="danger">' +
        esc(error.message) +
        '</p><p>Your current notebook is unchanged. Choose an exported Open Score JSON file.</p>',
    )
  }
}
function inline(e) {
  const t = e.target,
    key = t.dataset.field
  if (!key) return
  const id = t.closest('[data-cell]').dataset.cell
  const copy = structuredClone(current())
  copy.cells.find((x) => x.id === id)[key] = t.value
  try {
    update(copy, { delay: 320, merge: drafting === id + key })
    drafting = id + key
  } catch (err) {
    t.setAttribute('aria-invalid', 'true')
    const cell = t.closest('article')
    let msg = cell.querySelector('.input-error')
    if (!msg) {
      msg = document.createElement('div')
      msg.setAttribute('role', 'alert')
      msg.className = 'input-error'
      cell.append(msg)
    }
    msg.textContent = err.message + ' Invalid edits revert when leaving this field.'
  }
}
root.addEventListener('input', inline)
root.addEventListener('focusout', (e) => {
  const t = e.target
  if (t.dataset.field) {
    drafting = null
    if (t.isConnected && t.getAttribute('aria-invalid')) {
      t.value = byId(t.closest('[data-cell]').dataset.cell)[t.dataset.field]
      t.removeAttribute('aria-invalid')
      t.closest('article').querySelector('.input-error')?.remove()
    }
  }
})
document.addEventListener('keydown', (e) => {
  if (sheet.open) return
  const key = e.key,
    mod = e.ctrlKey || e.metaKey
  if (!menu.hidden) {
    if (key === 'Escape') {
      closeMenu()
      menuTrigger?.focus()
      return
    }
    if (['ArrowUp', 'ArrowDown'].includes(key)) {
      e.preventDefault()
      const items = [...menu.querySelectorAll('button')],
        pos = items.indexOf(document.activeElement)
      items[(pos + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
      return
    }
    if (key === 'Tab') closeMenu()
  }
  if (key === 'Escape') {
    if (document.body.classList.contains('drawer')) {
      document.body.classList.remove('drawer')
      $('#bar .panel').focus()
    } else if (busy) interrupted('Run cancelled. Pending results have been left blank.')
  }
  if (key === 'Tab' && document.body.classList.contains('drawer')) {
    const controls = $('#rail').querySelectorAll('button')
    if (e.shiftKey && e.target === controls[0]) {
      e.preventDefault()
      controls[controls.length - 1].focus()
    } else if (!e.shiftKey && e.target === controls[controls.length - 1]) {
      e.preventDefault()
      controls[0].focus()
    }
  }
  if (key === 'Enter' && mod) {
    e.preventDefault()
    start(true)
    return
  }
  if (e.target.matches('input,select,textarea')) return
  if (mod && key.toLowerCase() === 'z') {
    e.preventDefault()
    history(!e.shiftKey)
    return
  }
  if (e.target.matches('article')) {
    const id = e.target.dataset.cell,
      c = byId(id)
    if (key === 'Enter') editDialog(c.kind, id)
    if (['ArrowDown', 'ArrowUp'].includes(key)) {
      e.preventDefault()
      const i = current().cells.indexOf(c) + (key === 'ArrowUp' ? -1 : 1)
      if (e.altKey) move(id, i)
      else if (current().cells[i]) jump(current().cells[i].id)
    }
  }
})
root.addEventListener('dragstart', (e) => {
  const h = e.target.closest('.grip')
  if (!h) return
  dragId = h.dataset.id
  e.dataTransfer.setData('text/plain', dragId)
  e.dataTransfer.effectAllowed = 'move'
})
root.addEventListener('dragover', (e) => {
  const cell = e.target.closest('article')
  if (cell && dragId) {
    e.preventDefault()
    cell.classList.add('over')
  }
})
root.addEventListener('dragleave', (e) => e.target.closest('article')?.classList.remove('over'))
root.addEventListener('drop', (e) => {
  const cell = e.target.closest('article')
  if (cell && dragId) {
    e.preventDefault()
    move(dragId, current().cells.indexOf(byId(cell.dataset.cell)))
    dragId = null
  }
})
root.addEventListener('dragend', () => {
  dragId = null
  document.querySelectorAll('.over').forEach((el) => el.classList.remove('over'))
})
if (!loaded.reason) persist()
start(true)
if (recovery !== undefined) {
  modal(
    'Recover saved work',
    '<p>' +
      esc(loaded.reason) +
      '</p><p>Download the unreadable original before saving a new workspace. Autosave is paused until you choose fresh samples.</p>' +
      btn('backup', 'Download', 'Download original', 'outline-btn') +
      btn('recover', 'RotateCcw', 'Use fresh samples', 'primary'),
  )
} else if (loaded.reason) toast(loaded.reason + ' Export JSON to keep your work.')
if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js')
    .catch(() => toast('Offline reload unavailable. Keep this tab open.'))
