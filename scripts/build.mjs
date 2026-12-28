import { build } from 'esbuild'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
execFileSync(process.execPath, ['scripts/compile.mjs', '--check'])
fs.rmSync('dist', { force: true, recursive: true })
fs.cpSync('public', 'dist', { recursive: true })
for (const name of ['inter', 'newsreader']) {
  const dir = 'node_modules/@fontsource-variable/' + name
  fs.copyFileSync(dir + '/files/' + name + '-latin-wght-normal.woff2', 'dist/' + name + '.woff2')
  fs.copyFileSync(dir + '/LICENSE', 'dist/' + name + '-license.txt')
}
fs.copyFileSync(
  'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
  'dist/mono.woff2',
)
fs.copyFileSync('node_modules/@fontsource/ibm-plex-mono/LICENSE', 'dist/mono-license.txt')
fs.copyFileSync('contracts/StudyVault.sol', 'dist/StudyVault.sol')
const options = {
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  logLevel: 'info',
  legalComments: 'linked',
}
await build({ ...options, entryPoints: ['src/app.mjs'], outfile: 'dist/app.js' })
await build({
  ...options,
  entryPoints: ['src/worker.mjs'],
  inject: ['src/shim.mjs'],
  outfile: 'dist/worker.js',
})
const urls = [
  './',
  ...fs
    .readdirSync('dist')
    .filter((n) => !n.endsWith('.txt'))
    .map((n) => './' + n),
]
const { createHash } = await import('node:crypto')
const hash = createHash('sha256')
for (const n of urls.slice(1)) hash.update(fs.readFileSync('dist/' + n))
const cache = 'score-' + hash.digest('hex').slice(0, 14)
fs.writeFileSync(
  'dist/sw.js',
  `
const version=${JSON.stringify(cache)},files=${JSON.stringify(urls)}
self.addEventListener('install', e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('score-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch', e=>{
 if(e.request.method==='GET' && new URL(e.request.url).origin===location.origin)
 e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))
})
`,
)
