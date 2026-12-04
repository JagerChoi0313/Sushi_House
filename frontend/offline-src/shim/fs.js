// node:fs 的浏览器替身。
//
// 后端 routes.js 只用 fs 做三件事：建目录、写上传的图片、删上传的图片。
// 离线版里「目录」没有意义（浏览器没有文件系统），图片则要持久化到
// IndexedDB，这样刷新页面后用户拍的账单照片还在，Service Worker 也能
// 从 /uploads/<name> 把它取出来喂给 <image>。
import { idbPut, idbDelete, idbGet } from './idb.js'

const mem = new Map()

export function mkdirSync() {
  /* 浏览器没有目录，忽略 */
}

export function existsSync(p) {
  return mem.has(p)
}

export function writeFileSync(p, data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  mem.set(p, bytes)
  const name = String(p).replace(/\\/g, '/').split('/').pop()
  idbPut(name, bytes)
}

export function unlinkSync(p) {
  mem.delete(p)
  const name = String(p).replace(/\\/g, '/').split('/').pop()
  idbDelete(name)
}

/** 读回内存里的副本（同步）；不在内存里返回 undefined */
export function getMemoryFile(p) {
  return mem.get(p)
}

export async function readUploadFromIdb(name) {
  return idbGet(name)
}

export function readFileSync() {
  throw new Error('离线模式不支持 readFileSync')
}

export function statSync() {
  throw new Error('离线模式不支持 statSync')
}

export function createReadStream() {
  throw new Error('离线模式不支持 createReadStream')
}

export default {
  mkdirSync,
  existsSync,
  writeFileSync,
  unlinkSync,
  readFileSync,
  statSync,
  createReadStream,
}
