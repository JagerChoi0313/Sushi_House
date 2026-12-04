// 用户上传的图片（账单 / 菜品照片）在浏览器里的存放。
//
// 后端是把文件写进 uploads/ 目录，再由 /uploads/<name> 静态服务出去。
// 离线版没有文件系统，改成：
//   · 写入 → IndexedDB（store 'uploads'，键 = 文件名）
//   · 读取 → Service Worker 拦截 /uploads/<name>，从 IndexedDB 取出返回
// 这样 <image src="/uploads/xxx.png"> 的写法完全不用改。
import { idbPut, idbGet, idbDelete, idbKeys } from './shim/idb.js'

export function putUpload(name, bytes) {
  return idbPut(name, bytes)
}

export function getUpload(name) {
  return idbGet(name)
}

export function deleteUpload(name) {
  return idbDelete(name)
}

export function listUploads() {
  return idbKeys()
}
