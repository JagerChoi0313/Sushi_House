// node:sqlite 的浏览器实现 —— 用 sql.js(WASM) 顶上。
//
// 后端源码里有 45 处 `.all()`、79 处 `.get()`、61 处 `.run()`、
// 11 处 `lastInsertRowid`，全部是「位置参数 ?」风格。node:sqlite 与
// sql.js 的差别只有三点，这里逐一对齐：
//   1. node 的 prepare(sql).get(...) 返回对象或 undefined；sql.js 返回数组。
//   2. node 的 run() 返回 { changes, lastInsertRowid }；sql.js 只有
//      getRowsModified() / 自己查 last_insert_rowid()。
//   3. node 的 exec(sql) 可以一次跑多条语句；sql.js 也是。
//
// sql.js 是 emscripten 产物（UMD），不走 esbuild 打包，运行时用 <script>
// 注入再取 globalThis.initSqlJs —— 这样 wasm 的 locateFile 逻辑保持原样。
let sqlPromise = null

// 模块级持有 sql.js 命名空间。用模块变量而不是实例属性，是因为
// `DatabaseSync extends Database` 时子类构造函数里 super() 先执行，
// 那时子类字段还没赋值（把 SQL 放实例上会读到 undefined）。
let SQL_MODULE = null

export function attachSqlModule(mod) {
  SQL_MODULE = mod
  return mod
}

export function getSqlModule() {
  return SQL_MODULE
}

/**
 * @param {string} scriptUrl  用来定位同目录的 sql-wasm.js（胶水代码）
 * @param {Uint8Array|null} [wasmBinary] 已经下好的 wasm 二进制；给了就不再让
 *   emscripten 自己 fetch，避免二次下载 655KB
 */
export function initSqlJsRuntime(scriptUrl, wasmBinary) {
  if (sqlPromise) return sqlPromise
  sqlPromise = (async () => {
    if (!globalThis.initSqlJs) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script')
        s.src = scriptUrl.replace(/sql-wasm\.wasm.*$/, 'sql-wasm.js')
        s.async = true
        s.onload = resolve
        s.onerror = () => reject(new Error('加载 sql.js 失败'))
        document.head.appendChild(s)
      })
    }
    if (!globalThis.initSqlJs) throw new Error('sql.js 未就绪')
    const opts = wasmBinary
      ? { wasmBinary }
      : { locateFile: () => scriptUrl }
    const mod = await globalThis.initSqlJs(opts)
    attachSqlModule(mod)
    return mod
  })()
  sqlPromise.catch(() => {
    sqlPromise = null
  })
  return sqlPromise
}

function normalizeParams(params) {
  // node:sqlite 允许 run(a, b, c) 或 run([a,b,c]) 两种写法
  if (params.length === 1 && Array.isArray(params[0])) return params[0]
  return params
}

class Statement {
  constructor(db, sql) {
    this.db = db
    this.sql = sql
    this.stmt = null
  }

  _prepared() {
    if (!this.stmt) this.stmt = this.db.raw.prepare(this.sql)
    return this.stmt
  }

  all(...params) {
    const st = this._prepared()
    st.reset()
    st.bind(normalizeParams(params))
    const rows = []
    while (st.step()) rows.push(st.getAsObject())
    st.reset()
    return rows
  }

  get(...params) {
    const rows = this.all(...params)
    return rows.length ? rows[0] : undefined
  }

  run(...params) {
    const st = this._prepared()
    st.reset()
    st.bind(normalizeParams(params))
    st.step()
    st.reset()
    const changes = this.db.raw.getRowsModified()
    const r = this.db.raw.exec('SELECT last_insert_rowid() AS id')
    const lastInsertRowid = r.length && r[0].values.length ? r[0].values[0][0] : 0
    return { changes, lastInsertRowid }
  }

  free() {
    if (this.stmt) {
      this.stmt.free()
      this.stmt = null
    }
  }
}

class Database {
  constructor(bytes) {
    const SQL = SQL_MODULE
    if (!SQL) throw new Error('sql.js 尚未初始化')
    this.raw = bytes ? new SQL.Database(bytes) : new SQL.Database()
    this._stmts = new Map()
  }

  exec(sql) {
    this.raw.exec(sql)
    return this
  }

  prepare(sql) {
    let st = this._stmts.get(sql)
    if (!st) {
      st = new Statement(this, sql)
      this._stmts.set(sql, st)
    }
    return st
  }

  close() {
    for (const st of this._stmts.values()) st.free()
    this._stmts.clear()
    this.raw.close()
  }

  /** 导出为 Uint8Array，用于持久化回 IndexedDB */
  export() {
    // sql.js 的 export() 内部会 close + reopen 数据库句柄，之前 prepare 出来的
    // Statement 全部失效（再 step 会报 "Statement closed"）。所以先把缓存清掉，
    // 让下次 prepare 重新走一遍。
    for (const st of this._stmts.values()) st.stmt = null
    this._stmts.clear()
    return this.raw.export()
  }
}

/** 与 `import { DatabaseSync } from 'node:sqlite'` 对齐的构造器 */
export class DatabaseSync extends Database {
  constructor(fileOrBytes) {
    super(fileOrBytes instanceof Uint8Array ? fileOrBytes : null)
  }
}

export default { DatabaseSync, initSqlJsRuntime, attachSqlModule }
