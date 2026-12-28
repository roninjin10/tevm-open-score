import {
  PanelLeft,
  Plus,
  Notebook,
  BookOpen,
  FileUp,
  LifeBuoy,
  ChevronDown,
  ChevronRight,
  GitBranch,
  GitFork,
  GitCompare,
  Check,
  CheckCheck,
  CloudCheck,
  Play,
  Square,
  Download,
  Box,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Clock3,
  ChartNoAxesCombined,
  FileText,
  CircleCheck,
  Ellipsis,
  GripVertical,
  Pencil,
  CornerDownRight,
  ReceiptText,
  CircleX,
  Timer,
  LoaderCircle,
  X,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Printer,
  FileJson,
  Laptop,
  Info,
  Menu,
  BookMarked,
  Layers,
  CodeXml,
  ArrowRight,
  Undo2,
  Redo2,
  PlusCircle,
  Settings2,
  MoveRight,
  FlaskConical,
  CheckCircle2,
  CircleHelp,
  ShieldCheck,
  PanelRight,
  NotebookPen,
  ChevronUp,
  PanelLeftClose,
  createElement,
} from 'lucide'
import { isState } from './schema.mjs'
const icons = {
  PanelLeft,
  Plus,
  Notebook,
  BookOpen,
  FileUp,
  LifeBuoy,
  ChevronDown,
  ChevronRight,
  GitBranch,
  GitFork,
  GitCompare,
  Check,
  CheckCheck,
  CloudCheck,
  Play,
  Square,
  Download,
  Box,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Clock3,
  ChartNoAxesCombined,
  FileText,
  CircleCheck,
  Ellipsis,
  GripVertical,
  Pencil,
  CornerDownRight,
  ReceiptText,
  CircleX,
  Timer,
  LoaderCircle,
  X,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Printer,
  FileJson,
  Laptop,
  Info,
  Menu,
  BookMarked,
  Layers,
  CodeXml,
  ArrowRight,
  Undo2,
  Redo2,
  PlusCircle,
  Settings2,
  MoveRight,
  FlaskConical,
  CheckCircle2,
  CircleHelp,
  ShieldCheck,
  PanelRight,
  NotebookPen,
  ChevronUp,
  PanelLeftClose,
}
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const num = (v) => (v == null ? '—' : BigInt(v).toLocaleString('en-US'))
export const idx = (i) => String(i + 1).padStart(2, '0')
export function icon(name, size = 17, cls = '') {
  if (!name) return ''
  const el = createElement(icons[name])
  el.setAttribute('width', size)
  el.setAttribute('height', size)
  el.setAttribute('stroke-width', 1.8)
  el.setAttribute('class', 'icon ' + cls)
  el.setAttribute('aria-hidden', 'true')
  return el.outerHTML
}
export const btn = (action, pic, label = '', cls = '', tip = '', id = '') =>
  `<button type="button" class="${cls}" data-act="${action}" data-id="${esc(id)}" ${tip ? 'aria-label="' + esc(tip) + '" title="' + esc(tip) + '"' : ''}>${icon(pic)}${label}</button>`
export const labels = {
  fixture: 'Fixture',
  call: 'Contract call',
  time: 'Advance time',
  expect: 'Expectation',
  markdown: 'Markdown',
  plot: 'Plot',
}
export const glyph = (c) =>
  ({
    fixture: 'Box',
    time: 'Clock3',
    expect: 'CircleCheck',
    markdown: 'FileText',
    plot: 'ChartNoAxesCombined',
    call: c.method === 'deposit' ? 'ArrowDownLeft' : c.method === 'withdraw' ? 'ArrowUpRight' : 'Eye',
  })[c.kind]
export const tone = (c) => (c.kind === 'call' ? c.method : c.kind)
const short = (v) => v.slice(0, 6) + '…' + v.slice(-4)
export const options = (arr, selected) =>
  arr
    .map((x) => {
      const [v, l] = Array.isArray(x) ? x : [x, x]
      return `<option value="${esc(v)}" ${selected === v ? 'selected' : ''}>${esc(l)}</option>`
    })
    .join('')

export function rail(data, book) {
  return `<aside id="rail" aria-label="Workspace">
  <div class="brand"><img src="./mark.svg" alt="">Open Score${btn('sidebar', 'X', '', 'plain rail-close', 'Close sidebar')}</div>
  <nav class="library" aria-label="Notebooks">
   <div class="section-label">Notebooks${btn('new', 'Plus', '', 'tiny plain', 'New notebook')}</div>
   ${data.books.map((n, i) => `<button data-act="switch" data-id="${i}" ${i === data.selected ? 'aria-current="page"' : ''}>${icon('Notebook', 17)}<span>${esc(n.branches[0].title)}</span></button>`).join('')}
  </nav>
  <nav class="outline" aria-label="Notebook outline">
   <div class="section-label">Outline</div>
   ${book.cells.map((c, i) => `<button data-act="jump" data-id="${c.id}"><span class="number">${idx(i)}</span><span>${esc(c.title)}</span></button>`).join('') || '<p>No cells yet</p>'}
  </nav>
  <nav class="utilities" aria-label="Tools">
   ${btn('samples', 'BookOpen', 'Sample library')}${btn('import', 'FileUp', 'Import notebook')}${btn('help', 'CircleHelp', 'Help &amp; shortcuts')}
  </nav>
  ${btn('environment', '', '<span class="online"></span>Local Tevm' + icon('Info', 15), 'environment', 'Local Tevm environment')}
 </aside><div class="scrim" data-act="sidebar"></div>`
}

export function toolbar(b, busy, saved) {
  return `<header id="bar">
  ${btn('sidebar', 'PanelLeft', '', 'plain panel', 'Toggle sidebar')}
  <i class="vline"></i>
  ${btn('branches', 'GitBranch', '<span>' + esc(b.name) + '</span>' + icon('ChevronDown', 14), 'branch plain', 'Switch branch')}
  ${btn('fork', 'GitFork', '<span>Fork</span>', 'plain toollink', 'Fork branch')}
  ${btn('compare', 'GitCompare', '<span>Compare</span>', 'plain toollink', 'Compare branches')}
  <span class="grow"></span>
  <span class="saved ${saved ? '' : 'warn'}">${icon(saved ? 'CloudCheck' : 'Info', 16)}${saved ? 'Saved locally' : 'Unsaved'}</span>
  ${btn('export', 'Download', '<span>Export</span>' + icon('ChevronDown', 14, 'drop'), 'outline-btn export', 'Export options')}
  ${busy ? btn('cancel', 'Square', 'Cancel', 'primary run') : btn('run', 'Play', 'Run all', 'primary run', 'Run all cells (Ctrl + Enter)')}
 </header>`
}
export function heading(book) {
  return `<div class="hero">
  <div class="intro"><p class="paper-only">Open Score · ${esc(book.name)} · local Tevm simulation</p>
   <div class="title"><h1>${esc(book.title)}</h1>${btn('rename', 'Pencil', '', 'plain tiny', 'Edit notebook details')}</div>
   <p>${esc(book.subtitle)}</p>
   ${book.fork ? '<p class="origin">' + icon('GitFork', 14) + 'Forked from ' + esc(book.fork.parent) + ' at ' + esc(book.cells.find((c) => c.id === book.fork.cell)?.title ?? book.fork.cell) + '</p>' : ''}
  </div>
  <img src="./vault.svg" alt="">
 </div>`
}
function markdown(text) {
  return esc(text)
    .split('\n')
    .map((row) => {
      const heading = row.startsWith('## ')
      const content = (heading ? row.slice(3) : row)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
      return heading ? '<h3>' + content + '</h3>' : '<p>' + content + '</p>'
    })
    .join('')
}
function expression(c, book) {
  const field = (key, unit = '') =>
    `<label class="edit-value"><input aria-label="${esc(c.title + ' ' + key)}" data-field="${key}" inputmode="numeric" autocomplete="off" maxlength="32" value="${esc(c[key])}" style="width:${Math.min(34, Math.max(3, c[key].length + 1))}ch">${unit}</label>`
  const select = (key, choices) =>
    `<select class="inline-select" data-field="${key}" aria-label="${esc(c.title + ' ' + key)}">${options(choices, c[key])}</select>`
  const name = (ref) => book.cells.find((x) => x.id === ref)?.title
  const source = book.cells.findIndex((x) => x.id === c.after)
  switch (c.kind) {
    case 'fixture':
      return `<strong>deploy</strong> StudyVault<span>(</span><span class="arg">unlock:</span> ${field('unlock', 's')}<span>)</span>`
    case 'call':
      return `<span>vault.<strong>${c.method}</strong>(</span>${['deposit', 'withdraw'].includes(c.method) ? field('amount') : ''}${c.method === 'balance' ? select('actor', ['Alice', 'Bob', 'Cara']) : ''}<span>)</span>
  ${['deposit', 'withdraw'].includes(c.method) ? '<span class="arg from">from</span> ' + select('actor', ['Alice', 'Bob', 'Cara']) : ''}`
    case 'time':
      return '<strong>advance</strong>( ' + field('seconds', 's') + ' )'
    case 'expect':
      return `<strong>expect</strong> <span title="${esc(name(c.after))}">cell[${idx(source)}]</span> ${select('operator', ['=', '≠', '≥', '≤'])} ${field('expected')}`
    case 'plot':
      return (
        '<strong>plot</strong> [' +
        c.sources.map((ref) => idx(book.cells.findIndex((x) => x.id === ref))).join(', ') +
        ']'
      )
    case 'markdown':
      return markdown(c.text)
  }
}
const failed = (r) => r && r.status !== 'pass'
function resultText(c, r, busy) {
  if (!r) return busy ? 'Running…' : 'Needs a run'
  if (failed(r)) return esc(r.message)
  if (c.kind === 'fixture') return 'Deployed at <code>' + short(r.to) + '</code>'
  if (c.kind === 'time') return 'Clock <code>' + num(r.elapsed) + ' s</code>'
  if (c.kind === 'expect') return 'Passed · observed <code>' + num(r.value) + '</code>'
  if (c.kind === 'plot') return r.values.length + ' observations'
  return (
    (c.method === 'balance' ? c.actor + '’s balance' : 'Vault balance') + ' <code>' + num(r.value) + '</code>'
  )
}
export function cellView(c, i, book, r, busy) {
  const status = r?.status ?? 'stale'
  const printInfo = r?.receipt
    ? '<p class="paper-only tx-line">Block ' +
      r.receipt.blockNumber +
      ' · ' +
      num(r.receipt.gasUsed) +
      ' gas · ' +
      r.receipt.status +
      '<br>' +
      esc(r.receipt.transactionHash) +
      '</p>'
    : ''
  const edit = btn('edit', 'Pencil', '', 'plain hover-edit tiny', 'Edit ' + c.title, c.id)
  const detail = r?.receipt
    ? 'Receipt'
    : c.kind === 'plot'
      ? 'View chart'
      : r?.mode === 'eth_call'
        ? 'eth_call'
        : 'Details'
  const branch = c.after && c.after !== book.cells.slice(0, i).filter(isState).at(-1)?.id
  return `<article class="cell ${tone(c)} ${status}" tabindex="0" id="cell-${c.id}" data-cell="${c.id}" aria-label="${idx(i) + ' ' + esc(c.title)}">
  <div class="cell-head">
    <button class="grip plain tiny" type="button" draggable="true" aria-label="Move ${esc(c.title)}" data-act="move" data-id="${c.id}" title="Drag or choose position">${icon('GripVertical', 16)}</button>
    <span class="number">${idx(i)}</span>
    <span class="kind-icon" title="${labels[c.kind]}">${icon(glyph(c), 17)}</span>
    <button class="cell-name plain" type="button" data-act="edit" data-id="${c.id}">${esc(c.title)}</button>
    <span class="grow"></span>
    ${edit}
    <span class="state ${status}" aria-label="${status}" title="${status}">${icon(!r ? (busy ? 'LoaderCircle' : 'Clock3') : failed(r) ? 'CircleX' : 'CircleCheck', 17, !r && busy ? 'spin' : '')}</span>
    ${btn('cellmenu', 'Ellipsis', '', 'plain tiny more', 'Options for ' + c.title, c.id)}
  </div>
  ${branch ? '<button class="source plain" data-act="edit" data-id="' + c.id + '">From ' + esc(book.cells.find((x) => x.id === c.after)?.title) + '</button>' : ''}
  <div class="${c.kind === 'markdown' ? 'markdown' : 'expression'}">${expression(c, book)}</div>
  ${
    c.kind !== 'markdown'
      ? `<div class="cell-output">
   ${icon('CornerDownRight', 15)}<span>${resultText(c, r, busy)}</span>
   ${r ? btn('details', '', detail + icon('ChevronRight', 13), 'plain receipt', 'View ' + detail + ' for ' + c.title, c.id) : ''}
  </div>`
      : ''
  }
 ${printInfo}</article>`
}
function points(c, b, r) {
  const pts = c.sources.map((key, i) => {
    const cell = b.cells.find((x) => x.id === key)
    return { value: r.values[i], label: cell.title, tick: 'Cell ' + idx(b.cells.indexOf(cell)) }
  })
  let root = b.cells.find((x) => x.id === c.sources[0])
  if (root.kind !== 'fixture') {
    while (root.after) root = b.cells.find((x) => x.id === root.after)
    pts.unshift({ value: '0', label: root.title + ' (start)', tick: 'Start' })
  }
  return pts
}
function compact(n) {
  if (n < 10000n) return num(n)
  const digits = n.toString()
  const coefficient = digits.slice(0, 2).replace(/0$/, '')
  return coefficient + 'e' + (digits.length - coefficient.length)
}
export function graph(c, b, r) {
  if (!r?.values)
    return '<div class="chart-empty">' + esc(r?.message ?? 'Waiting for observations') + '</div>'
  const pts = points(c, b, r)
  const max = pts.reduce((m, p) => (BigInt(p.value) > m ? BigInt(p.value) : m), 1n)
  let base = 1n
  while (base * 30n < max) base *= 10n
  const delta = ((max + 3n * base - 1n) / (3n * base)) * base,
    ceil = delta * 3n
  const x = (i) => 47 + (226 * i) / Math.max(1, pts.length - 1)
  const y = (v) => 137 - Number((11900n * BigInt(v)) / ceil) / 100
  const path = pts.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p.value)).join(' ')
  const summary = pts.map((p) => p.label + ' ' + num(p.value)).join(', ')
  return `<svg role="img" aria-label="${esc(c.title + ' in units. ' + summary)}" class="graph" viewBox="0 0 296 168">
 <defs><linearGradient id="fill-${c.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8174fa" stop-opacity=".32"/><stop offset="1" stop-color="#8174fa" stop-opacity=".03"/></linearGradient></defs>
 ${[3n, 2n, 1n, 0n].map((j) => `<text x="36" y="${y(delta * j) + 4}" text-anchor="end">${compact(delta * j)}</text><path stroke="#e0e1eb" stroke-dasharray="${j ? '3 4' : 'none'}" d="M47 ${y(delta * j)}H278"/>`).join('')}
 <path fill="url(#fill-${c.id})" d="${path} L${x(pts.length - 1)} 137H47Z"/>
 <path d="${path}" fill="none" stroke="#6455e9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
 ${pts
   .map(
     (p, i) => `<g><title>${esc(p.label + ' · ' + num(p.value) + ' units')}</title>
 <circle cx="${x(i)}" cy="${y(p.value)}" r="${pts.length > 10 ? 2.6 : 4.2}" fill="${i === pts.length - 1 ? '#6251ed' : '#fff'}" stroke="#6251ed" stroke-width="2.3"/>
 ${pts.length <= 5 || i === 0 || i === pts.length - 1 ? '<text x="' + x(i) + '" y="161" text-anchor="middle">' + p.tick + '</text>' : ''}</g>`,
   )
   .join('')}
 </svg>`
}
export function plotTable(c, b, r) {
  return (
    graph(c, b, r) +
    (r?.values
      ? `<table><caption>Observed units by state</caption><tbody>${points(c, b, r)
          .map((p) => '<tr><td>' + esc(p.label) + '</td><td>' + num(p.value) + '</td></tr>')
          .join('')}</tbody></table>`
      : '')
  )
}
export function resultsView(book, results, busy, last) {
  const plots = book.cells.filter((c) => c.kind === 'plot'),
    checks = book.cells.filter((c) => c.kind === 'expect')
  const count = checks.filter((c) => results[c.id]?.status === 'pass').length
  const failures = Object.values(results).filter(failed)
  const complete = Object.keys(results).length === book.cells.length && book.cells.length > 0
  const label = busy ? 'Running' : !complete ? 'Pending' : failures.length ? 'Needs review' : 'All passed'
  return `<section id="results" tabindex="-1" aria-label="Results">
 <div class="row-title"><h2>Results</h2><span class="badge ${busy || !complete ? 'muted' : failures.length ? 'bad' : ''}" role="status">${icon(busy ? 'LoaderCircle' : !complete ? 'Clock3' : failures.length ? 'CircleX' : 'Check', 14, busy ? 'spin' : '')}${label}</span></div>
 ${
   plots
     .map((c) => {
       const r = results[c.id]
       return `<div class="result-card plot">
   <div class="row"><h3>${esc(c.title)}</h3>${btn('details', 'ArrowUpRight', '', 'plain tiny', 'Inspect ' + c.title + ' plot', c.id)}</div>
   <div class="score" aria-live="polite">${num(r?.values?.at(-1))}<small>units</small></div>
   ${graph(c, book, r)}
  </div>`
     })
     .join('') ||
   '<div class="result-card empty"><p>Chart the values of your state cells.</p>' +
     btn('add-plot', 'Plus', 'Add plot', 'outline-btn') +
     '</div>'
 }
 <div class="result-card checks"><div class="row"><h3>Assertions</h3><span class="fraction">${count} / ${checks.length}</span></div>
 ${
   checks
     .map((c) => {
       const r = results[c.id]
       return `<button class="assertion ${r?.status ?? 'stale'}" data-act="jump" data-id="${c.id}">
  ${icon(!r ? 'Clock3' : failed(r) ? 'CircleX' : 'CircleCheck', 17)}
  <span>${esc(c.title)}<small>${r?.value == null ? esc(r?.message ?? 'Pending') : '<code>' + num(r.value) + ' ' + esc(c.operator) + ' ' + num(c.expected) + '</code>'}</small></span>${icon('ChevronRight', 14)}</button>`
     })
     .join('') || btn('add-expect', 'Plus', 'Add expectation', 'outline-btn')
 }
 </div>
 <div class="run-stats">
 ${last && !busy && complete ? icon('Timer', 15) + 'Ran in ' + last.ms + ' ms <i></i>' + last.recomputed.length + ' cells run' : busy ? 'Executing locally…' : 'Run all to refresh results'}
 </div>
 </section>`
}
