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

const DB_URL = 'db/sushi_house.db'
const WASM_URL = 'assets/sql-wasm.wasm'
const STATE_KEY = 'db'

let dbInstance = null
let loading = null
let saveTimer = null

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

async function loadBytes(onProgress) {
  const saved = await idbLoadState(STATE_KEY)
  if (saved) {
    onProgress?.(0.6)
    return new Uint8Array(saved)
  }
  onProgress?.(0.35)
  const res = await fetch(assetUrl(DB_URL), { cache: 'force-cache' })
  if (!res.ok) throw new Error(`读取数据库失败（HTTP ${res.status}）`)
  return new Uint8Array(await res.arrayBuffer())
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
    const SQL = await initSqlJsRuntime(assetUrl(WASM_URL))
    attachSqlModule(SQL)
    const bytes = await loadBytes(onProgress)
    onProgress?.(0.9)

    const db = new DatabaseSync(bytes)
    db.exec('PRAGMA foreign_keys = ON;')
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
