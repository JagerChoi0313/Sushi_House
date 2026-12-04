// node:url 的浏览器实现（只覆盖 fileURLToPath）
export function fileURLToPath(u) {
  const s = String(u)
  return s.startsWith('file://') ? decodeURIComponent(s.slice(7)) : s
}

export function pathToFileURL(p) {
  return 'file://' + String(p)
}

export default { fileURLToPath, pathToFileURL }
