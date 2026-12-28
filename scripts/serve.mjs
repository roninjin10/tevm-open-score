import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  sol: 'text/plain',
  txt: 'text/plain',
}
export function serve(port = 4173) {
  return http
    .createServer(async (req, res) => {
      try {
        const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
        if (!/^[\w.-]+$/.test(name)) throw Error()
        const file = await readFile('dist/' + name)
        res.writeHead(200, {
          'Content-Type': types[name.split('.').pop()] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(file)
      } catch {
        res.writeHead(404)
        res.end('File not found')
      }
    })
    .listen(port, '127.0.0.1')
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = serve(Number(process.env.PORT ?? 4173))
  server.once('listening', () => console.log('Open Score at http://127.0.0.1:' + server.address().port))
}
