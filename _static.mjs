// 极简静态服务器，用来本地验证离线站（Service Worker 只在 localhost / https 下生效）。
// 用法：node _static.mjs [dir] [port]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(process.argv[2] || path.join(HERE, '_site'))
const PORT = Number(process.argv[3] || 5181)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.db': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
}
const GZ = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.webmanifest', '.txt'])

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let rel = decodeURIComponent(url.pathname)
    if (rel.endsWith('/')) rel += 'index.html'
    const file = path.resolve(ROOT, '.' + rel)
    if (!file.startsWith(ROOT)) {
      res.writeHead(403).end('forbidden')
      return
    }
    let st
    try {
      st = fs.statSync(file)
    } catch {
      // SPA 兜底
      const idx = path.join(ROOT, 'index.html')
      res.writeHead(200, { 'Content-Type': MIME['.html'] })
      fs.createReadStream(idx).pipe(res)
      return
    }
    if (st.isDirectory()) {
      res.writeHead(301, { Location: rel + '/' }).end()
      return
    }
    const ext = path.extname(file).toLowerCase()
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
    }
    const wantGz = GZ.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && st.size > 1024
    if (wantGz) {
      headers['Content-Encoding'] = 'gzip'
      headers['Vary'] = 'Accept-Encoding'
    } else {
      headers['Content-Length'] = st.size
    }
    res.writeHead(200, headers)
    if (wantGz) fs.createReadStream(file).pipe(zlib.createGzip({ level: 6 })).pipe(res)
    else fs.createReadStream(file).pipe(res)
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`静态站: http://127.0.0.1:${PORT}/  根目录 ${ROOT}`)
  })
