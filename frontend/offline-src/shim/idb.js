// 极简 IndexedDB 封装：只存两种东西
//   store 'uploads' —— 用户拍的账单/菜品照片（键 = 文件名，值 = Uint8Array）
//   store 'state'   —— 数据库改动后的整库快照（键 = 'db'）
// 不用 localStorage 存二进制（base64 会膨胀 33%，而且 5MB 配额根本不够）。
const DB_NAME = 'sushimate-offline'
// v2：v1 曾经被 Service Worker 用「不指定版本」的方式抢先建过一个空库
// （没有任何 objectStore），导致页面侧 transaction 抛 NotFoundError。
// 升到 v2 触发 upgradeneeded，顺便在 onsuccess 里兜底重建一次。
const DB_VERSION = 2

let dbp = null

function openRaw(version) {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    const req = version ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('uploads')) db.createObjectStore('uploads')
      if (!db.objectStoreNames.contains('state')) db.createObjectStore('state')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null)
    req.onblocked = () => resolve(null)
  })
}

async function openIdb() {
  if (dbp) return dbp
  dbp = (async () => {
    let db = await openRaw(DB_VERSION)
    if (db && (!db.objectStoreNames.contains('uploads') || !db.objectStoreNames.contains('state'))) {
      // 库里没有需要的 store（被旧版或 SW 建坏了）→ 删掉重来
      try { db.close() } catch (e) {}
      await new Promise((resolve) => {
        const del = indexedDB.deleteDatabase(DB_NAME)
        del.onsuccess = () => resolve()
        del.onerror = () => resolve()
        del.onblocked = () => resolve()
      })
      db = await openRaw(DB_VERSION)
    }
    return db
  })()
  return dbp
}

async function tx(store, mode, fn) {
  const db = await openIdb()
  if (!db) return null
  return new Promise((resolve) => {
    let result = null
    let t
    try {
      t = db.transaction(store, mode)
    } catch (e) {
      // store 还是不存在：把连接作废，下次重开
      dbp = null
      return resolve(null)
    }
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
