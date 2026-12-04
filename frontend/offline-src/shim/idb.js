// 极简 IndexedDB 封装：只存两种东西
//   store 'uploads' —— 用户拍的账单/菜品照片（键 = 文件名，值 = Uint8Array）
//   store 'state'   —— 数据库改动后的整库快照（键 = 'db'）
// 不用 localStorage 存二进制（base64 会膨胀 33%，而且 5MB 配额根本不够）。
const DB_NAME = 'sushimate-offline'
const DB_VERSION = 1

let dbp = null

function openIdb() {
  if (dbp) return dbp
  dbp = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('uploads')) db.createObjectStore('uploads')
      if (!db.objectStoreNames.contains('state')) db.createObjectStore('state')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null)
  })
  return dbp
}

async function tx(store, mode, fn) {
  const db = await openIdb()
  if (!db) return null
  return new Promise((resolve) => {
    let result = null
    const t = db.transaction(store, mode)
    const s = t.objectStore(store)
    const req = fn(s)
    if (req) req.onsuccess = () => { result = req.result }
    t.oncomplete = () => resolve(result)
    t.onerror = () => resolve(null)
    t.onabort = () => resolve(null)
  })
}

export function idbPut(key, value) {
  return tx('uploads', 'readwrite', (s) => s.put(value, key))
}

export function idbGet(key) {
  return tx('uploads', 'readonly', (s) => s.get(key))
}

export function idbDelete(key) {
  return tx('uploads', 'readwrite', (s) => s.delete(key))
}

export function idbKeys() {
  return tx('uploads', 'readonly', (s) => s.getAllKeys())
}

export function idbSaveState(key, value) {
  return tx('state', 'readwrite', (s) => s.put(value, key))
}

export function idbLoadState(key) {
  return tx('state', 'readonly', (s) => s.get(key))
}
