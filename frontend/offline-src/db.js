// 离线数据库：在浏览器里用 sql.js 打开随包发布的 sushi_house.db。
//
// 数据库里已经有建好的表结构和全部菜品 / 世界菜单数据，所以这里不跑
// schema.sql，也不跑 seed.js —— 直接整库读进内存即可。
//
// 持久化策略：用户一旦改动数据（下单、收藏、改偏好），就把整库 export()
// 存进 IndexedDB；下次打开优先用这份快照，没有才回落到随包发布的原始库。
// 整库 1.2MB，export 一次几十毫秒，比逐条 diff 简单可靠得多。
import { DatabaseSync, initSqlJsRuntime, attachSqlModule } from './shim/sqlite.js'
import { idbLoadState, idbSaveState } from './shim/idb.js'

// 数据库有 1.2MB，GitHub Pages 在国内时快时慢（实测 5s ~ 45s 都有），
// jsDelivr 的镜像稳定得多（实测 5.7s），所以先试镜像、失败回落到站点本地。
const DB_CDN = 'https://cdn.jsdelivr.net/gh/ikunkun3/ikunkun3.github.io@main/db/sushi_house.db'
const DB_LOCAL = 'db/sushi_house.db'
const STATE_KEY = 'db'

// sql.js 的 wasm 是第三方库文件，永远不变，走 jsDelivr 的 npm 镜像（全球 CDN，
// 比 GitHub Pages 快 4~5 倍），拿不到再回落到站点自带的副本。
// 顺序很重要：以前是先下 655KB 的 wasm、下完才下数据库，串行加起来十几秒，
// 手机上就是「打开了但一直转圈、图也出不来」。
const WASM_CDN = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/sql-wasm.wasm'
const WASM_LOCAL = 'assets/sql-wasm.wasm'

// 打包时由 pack.mjs 注入：当前站点图片用的扩展名（.jpg 或 .webp）
const IMG_EXT = typeof __IMG_EXT__ !== 'undefined' ? __IMG_EXT__ : '.webp'

let dbInstance = null
let loading = null
let saveTimer = null

/**
 * 把库里三处图片引用统一成当前站点实际使用的扩展名。
 *
 * 为什么需要：老用户 IndexedDB 里存着上一版数据库快照，里面记的还是
 * `.webp`（或更早的 `.png`）。站点换成 JPEG 之后这些路径全部 404，
 * 于是「图片突然全裂」。每次打开库时顺手纠正一遍，既保住用户的
 * 用餐记录，又不会踩到换图后的旧路径。
 */
export function normalizeImageExts(db) {
  const targets = [
    { table: 'world_dishes', col: 'image' },
    { table: 'dishes', col: 'image' },
    { table: 'meal_uploads', col: 'file_path' },
  ]
  for (const t of targets) {
    for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
      if ('.' + ext === IMG_EXT) continue
      const dot = "'." + ext + "'"
      try {
        db.exec(
          `UPDATE ${t.table} SET ${t.col} =
             substr(${t.col}, 1, length(${t.col}) - length(${dot})) || '${IMG_EXT}'
           WHERE ${t.col} IS NOT NULL AND ${t.col} LIKE '%.${ext}'`
        )
      } catch (e) {
        /* 表不存在等情况忽略 */
      }
    }
  }
}

/** 相对于站点根目录解析资源地址（兼容 GitHub Pages 的子路径部署） */
export function assetUrl(rel) {
  const base = document.baseURI || location.href
  return new URL(rel.replace(/^\/+/, ''), base).href
}

export function getOfflineDb() {
  if (!dbInstance) throw new Error('离线数据库尚未初始化')
  return dbInstance
}

export function isOfflineDbReady() {
  return !!dbInstance
}

/** 带超时的 fetch：GitHub Pages 在国内偶发几十秒不响应，不能让页面一直转圈 */
async function fetchWithTimeout(url, ms) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = setTimeout(() => ctl && ctl.abort(), ms)
  try {
    return await fetch(url, { cache: 'force-cache', signal: ctl ? ctl.signal : undefined })
  } finally {
    clearTimeout(timer)
  }
}

async function loadBytes(onProgress) {
  const saved = await idbLoadState(STATE_KEY)
  if (saved) {
    onProgress?.(0.6)
    return new Uint8Array(saved)
  }
  onProgress?.(0.35)
  const urls = [assetUrl(DB_LOCAL), DB_CDN]
  let lastErr = null
  for (const u of urls) {
    try {
      const res = await fetchWithTimeout(u, 12000)
      if (!res.ok) {
        lastErr = new Error(`读取数据库失败（HTTP ${res.status}）`)
        continue
      }
      return new Uint8Array(await res.arrayBuffer())
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error('读取数据库失败')
}

/** 先试 CDN，失败回落站点本地副本 */
async function loadWasm() {
  try {
    const r = await fetch(WASM_CDN, { mode: 'cors' })
    if (r.ok) return WASM_CDN
  } catch (e) {
    /* 离线或 CDN 被墙，走本地 */
  }
  return assetUrl(WASM_LOCAL)
}

/**
 * 打开离线数据库。重复调用返回同一个实例。
 * @param {(p:number)=>void} [onProgress] 0~1
 */
export function openOfflineDb(onProgress) {
  if (dbInstance) return Promise.resolve(dbInstance)
  if (loading) return loading

  loading = (async () => {
    onProgress?.(0.05)
    // wasm 与数据库并行拉，别串行等
    const [wasmUrl, bytes] = await Promise.all([loadWasm(), loadBytes(onProgress)])
    onProgress?.(0.85)
    const SQL = await initSqlJsRuntime(wasmUrl)
    attachSqlModule(SQL)
    onProgress?.(0.9)

    const db = new DatabaseSync(bytes)
    db.exec('PRAGMA foreign_keys = ON;')
    normalizeImageExts(db)
    dbInstance = db
    onProgress?.(1)
    return db
  })()

  loading.catch(() => {
    loading = null
  })
  return loading
}

/** 把当前数据库写回 IndexedDB（合并 300ms 内的多次改动） */
export function schedulePersist() {
  if (!dbInstance) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    try {
      idbSaveState(STATE_KEY, dbInstance.export())
    } catch (e) {
      /* 配额满等情况忽略，内存里仍然是对的 */
    }
  }, 300)
}

/** 立即写回 */
export async function persistNow() {
  if (!dbInstance) return
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  await idbSaveState(STATE_KEY, dbInstance.export())
}

/** 清掉本地改动，回到随包发布的原始数据 */
export async function resetOfflineDb() {
  await idbSaveState(STATE_KEY, null)
  dbInstance = null
  loading = null
}
