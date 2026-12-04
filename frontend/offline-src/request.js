// 离线请求适配层：把前端的 uni.request 变成「直接调用后端 handler」。
//
// 后端 routes.js 的每个 handler 签名都是
//   async function xxx({ db, user, token, params, query, body, res })
// 从不碰 req / res 的其它成员，只通过 ok()/fail() → json() → res.writeHead/end
// 回话。所以这里伪造一个 res 就能原样复用那 1188 行代码，一行不改。
import { ok } from 'backend/util.js'
import { matchRoute } from 'backend/routes.js'
import { sha256 } from 'backend/auth.js'
import { openOfflineDb, getOfflineDb, isOfflineDbReady, schedulePersist, persistNow } from './db.js'
import { getUpload, putUpload } from './uploads.js'

/** 收集 handler 通过 res 吐出来的 JSON */
function makeFakeRes() {
  const box = { status: 200, headers: {}, body: null, done: false }
  const res = {
    headersSent: false,
    writeHead(status, headers) {
      box.status = status
      Object.assign(box.headers, headers || {})
      res.headersSent = true
      return res
    },
    setHeader(k, v) {
      box.headers[k] = v
    },
    end(chunk) {
      box.done = true
      if (typeof chunk === 'string') box.body = chunk
      else if (chunk) box.body = new TextDecoder().decode(chunk)
    },
    write(chunk) {
      if (chunk) box.body = (box.body || '') + (typeof chunk === 'string' ? chunk : new TextDecoder().decode(chunk))
      return true
    },
  }
  return { res, box }
}

/** 与 server.js 的 resolveUser 完全一致的会话校验 */
function resolveUser(db, token) {
  if (!token) return null
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.nickname, u.avatar, u.role, u.status
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > datetime('now','localtime')`
    )
    .get(sha256(token))
  if (!row || row.status !== 1) return null
  return row
}

function parseQuery(search) {
  const q = {}
  const sp = new URLSearchParams(search || '')
  for (const [k, v] of sp.entries()) q[k] = v
  return q
}

/**
 * 执行一次离线 API 调用。
 * @returns {Promise<{status:number, body:any}>}
 */
export async function offlineFetch(method, url, data, token) {
  // 第一次调用就顺手把库打开，调用方不用先 await openOfflineDb()
  if (!isOfflineDbReady()) await openOfflineDb()
  const db2 = getOfflineDb()
  const u = new URL(url, 'http://offline.local')
  const pathname = u.pathname

  // /uploads/<文件名> 不是 API，交给图片层（这里只处理 API）
  const route = matchRoute(method, pathname)
  if (!route) {
    return { status: 404, body: { code: 1, message: '接口不存在', data: null } }
  }

  const user = resolveUser(db2, token)
  if (route.auth === 'user' && !user) {
    return { status: 401, body: { code: 1, message: '未登录或登录已过期', data: null } }
  }
  if (route.auth === 'admin' && (!user || user.role !== 'admin')) {
    return { status: 403, body: { code: 1, message: '需要管理员权限', data: null } }
  }

  const { res, box } = makeFakeRes()
  const ctx = {
    req: { headers: {}, method, url: pathname + (u.search || '') },
    res,
    db: db2,
    user,
    token,
    params: route.params,
    query: parseQuery(u.search),
    body: data && typeof data === 'object' ? data : {},
  }

  try {
    await route.handler(ctx)
  } catch (e) {
    return { status: 500, body: { code: 1, message: '服务器内部错误：' + e.message, data: null } }
  }

  // 写操作后把整库存回 IndexedDB。这里必须 await：登录会写 sessions 表，
  // 如果只做防抖持久化，用户登录后立刻刷新/关页，快照还没落盘，
  // 下次启动读回旧快照 → token 查不到 → 被踢回登录页。
  if (method !== 'GET') {
    try {
      await persistNow()
    } catch (e) {
      schedulePersist()
    }
  }

  let parsed = null
  try {
    parsed = box.body ? JSON.parse(box.body) : null
  } catch {
    parsed = null
  }
  return { status: box.status, body: parsed }
}

export { getUpload, putUpload }
export { ok }
