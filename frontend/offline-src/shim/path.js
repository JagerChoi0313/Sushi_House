// node:path 的浏览器替身（POSIX 语义）。
// 后端只在 routes.js / db.js 里用 join/resolve/basename/extname/dirname，
// 都是纯字符串操作，浏览器里照搬即可。
export function normalize(p) {
  const isAbs = p.startsWith('/')
  const parts = []
  for (const seg of String(p).split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (parts.length && parts[parts.length - 1] !== '..') parts.pop()
      else if (!isAbs) parts.push('..')
      continue
    }
    parts.push(seg)
  }
  return (isAbs ? '/' : '') + parts.join('/')
}

export function join(...args) {
  return normalize(args.filter((a) => a !== undefined && a !== null && a !== '').join('/'))
}

export function resolve(...args) {
  let out = ''
  for (const a of args) {
    if (!a) continue
    out = String(a).startsWith('/') ? String(a) : out + '/' + String(a)
  }
  return normalize(out || '/')
}

export function basename(p, ext) {
  const b = String(p).replace(/\/+$/, '').split('/').pop() || ''
  if (ext && b.endsWith(ext)) return b.slice(0, -ext.length)
  return b
}

export function extname(p) {
  const b = basename(p)
  const i = b.lastIndexOf('.')
  return i <= 0 ? '' : b.slice(i)
}

export function dirname(p) {
  const s = String(p).replace(/\/+$/, '')
  const i = s.lastIndexOf('/')
  return i <= 0 ? (i === 0 ? '/' : '.') : s.slice(0, i)
}

export const sep = '/'

export default { normalize, join, resolve, basename, extname, dirname, sep }
