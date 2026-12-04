// 持久化层：**Cache Storage**（不是 IndexedDB）。
//
// 为什么放弃 IndexedDB：实测在线上站点上 `indexedDB.open()` / `deleteDatabase()`
// 三个回调（onupgradeneeded / onsuccess / onerror / onblocked）**一个都不来**，
// 连接永久挂起 —— 于是 `openOfflineDb()` 卡在「读快照」这一步永远不返回，
// 页面一直显示「加载中…」，菜品数据拿不到，图自然也全空。这是 Chromium 里
// SW 与页面同时持有同名连接、且旧连接不 close 时的经典死锁。
//
// Cache Storage 实测：open 4ms / put 2ms / match 1ms，而且 SW 与页面共享同一份，
// 天然适合「整库快照 + 用户上传图」这种「按 key 存一段二进制」的场景。
const CACHE_NAME = 'sushimate-store'

// 统一前缀，避免和 sw.js 的 /worldimg/、/uploads/ 这些真实路径撞车
const KEY_DB = '/__store/db'
const KEY_UPLOAD = '/__store/upload/'

/** 任何 cache 操作最多等这么久，超时当作「没有」，绝不把整站拖死 */
function withTimeout(promise, ms, fallback) {
  return new Promise((resolve) => {
    let done = false
    const timer = setTimeout(() => {
      if (done) return
      done = true
      resolve(fallback)
    }, ms)
    promise.then(
      (v) => {
        if (done) return
        done = true
        clearTimeout(timer)
        resolve(v)
      },
      () => {
        if (done) return
        done = true
        clearTimeout(timer)
        resolve(fallback)
      }
    )
  })
}

async function openCache() {
  if (typeof caches === 'undefined') return null
  try {
    return await caches.open(CACHE_NAME)
  } catch (e) {
    return null
  }
}

function toBody(value) {
  if (value == null) return null
  if (value instanceof Uint8Array) return value
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  return null
}

async function putBytes(key, bytes) {
  const cache = await openCache()
  if (!cache) return null
  try {
    await cache.put(
      key,
      new Response(bytes, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(bytes.byteLength),
        },
      })
    )
    return true
  } catch (e) {
    return null
  }
}

async function getBytes(key) {
  const cache = await openCache()
  if (!cache) return null
  try {
    const res = await cache.match(key)
    if (!res) return null
    return new Uint8Array(await res.arrayBuffer())
  } catch (e) {
    return null
  }
}

async function delKey(key) {
  const cache = await openCache()
  if (!cache) return null
  try {
    await cache.delete(key)
    return true
  } catch (e) {
    return null
  }
}

// ---- 对外 API（函数名沿用旧的 idb* 命名，调用方无需改动）----

/** 存整库快照（key 固定是 'db'，但内部走 Cache Storage） */
export function idbSaveState(key, value) {
  const bytes = toBody(value)
  if (!bytes) return Promise.resolve(delKey(KEY_DB))
  return withTimeout(putBytes(KEY_DB, bytes), 8000, null)
}

/** 读整库快照 */
export function idbLoadState(key) {
  return withTimeout(getBytes(KEY_DB), 4000, null)
}

export function idbPut(key, value) {
  const bytes = toBody(value)
  if (!bytes) return Promise.resolve(null)
  return withTimeout(putBytes(KEY_UPLOAD + encodeURIComponent(key), bytes), 6000, null)
}

export function idbGet(key) {
  return withTimeout(getBytes(KEY_UPLOAD + encodeURIComponent(key)), 2500, null)
}

export function idbDelete(key) {
  return withTimeout(delKey(KEY_UPLOAD + encodeURIComponent(key)), 2500, null)
}

export function idbKeys() {
  return withTimeout(
    (async () => {
      const cache = await openCache()
      if (!cache) return []
      const reqs = await cache.keys()
      return reqs
        .map((r) => {
          const u = new URL(r.url)
          const p = u.pathname
          return p.startsWith(KEY_UPLOAD) ? decodeURIComponent(p.slice(KEY_UPLOAD.length)) : null
        })
        .filter(Boolean)
    })(),
    3000,
    []
  )
}

/** 清空本模块的全部持久化数据 */
export async function clearStore() {
  const cache = await openCache()
  if (!cache) return
  try {
    const reqs = await cache.keys()
    for (const r of reqs) {
      const p = new URL(r.url).pathname
      if (p === KEY_DB || p.startsWith(KEY_UPLOAD)) await cache.delete(r)
    }
  } catch (e) {
    /* ignore */
  }
}
