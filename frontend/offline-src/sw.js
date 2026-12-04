// Sushi Mate 离线 Service Worker
// ---------------------------------------------------------------------------
// 目标：手机扫码打开一次，整站（页面、数据库、1778 张菜品图）全部落到本地，
// 之后断网也能用，像本地网页一样。
//
// 分工：
//   install 只装 app shell（页面 + 数据库 + wasm，84 项，几百 KB），装完立刻
//   skipWaiting —— 站点马上可用，不会卡在「安装中」。
//   1778 张图片由页面在后台逐张 fetch（见 assets/img-list.json），
//   走下面的图片分支顺手进缓存。这样即使中途关页面，下次打开接着补，
//   也不会因为一张图失败拖垮整次安装。
//
// ★ 最重要的一条：这个 SW 里任何一步都不允许「无限等待」。
//   手机浏览器（尤其微信 X5、Safari 无痕）里 IndexedDB / CacheStorage 可能
//   直接挂住不返回；只要 respondWith 的 Promise 不 resolve，那张图就永远空白
//   —— 页面看着正常，图全是空框，正是「打开了但看不到图片」。
//   所以缓存查询、IndexedDB 查询、网络请求全部包了超时，超时就当没命中，
//   继续走下一步，宁可慢一点也绝不卡死。
//
// 策略：
//   图片 / 静态品牌图  → 缓存优先（永不变化，省流量）
//   页面 / JS / CSS / JSON / 数据库 → 网络优先，失败回落缓存
//
// 镜像兜底：
//   GitHub Pages 走 Fastly，国内手机网络经常几十秒不响应甚至直接断连。
//   源站超时后自动换 jsDelivr（同一仓库内容的独立缓存，往往更快），
//   取到的内容以原地址存进缓存，下次直接命中，对页面完全透明。
const VERSION = '__SW_VERSION__'
const SHELL_CACHE = 'sushimate-shell-' + VERSION
const DATA_CACHE = 'sushimate-data-' + VERSION
const PRECACHE = __PRECACHE__

const GH_REPO = 'ikunkun3/ikunkun3.github.io'
const GH_BRANCH = 'main'
const CACHE_MS = 2000 // 查缓存最多等 2s
const IDB_MS = 1500 // 查 IndexedDB 最多等 1.5s
const ORIGIN_MS = 6000 // 源站最多等 6s，超时换镜像
const MIRROR_MS = 12000

function mirrorUrls(pathname) {
  const p = pathname.replace(/^\//, '')
  return ['https://cdn.jsdelivr.net/gh/' + GH_REPO + '@' + GH_BRANCH + '/' + p]
}

function isImmutable(pathname) {
  return (
    pathname.indexOf('/worldimg/') >= 0 ||
    pathname.indexOf('/uploads/') >= 0 ||
    pathname.indexOf('/static/') >= 0
  )
}

// 给任意 Promise 加超时；超时返回 fallback，绝不 reject 到外面
function race(promise, ms, fallback) {
  return new Promise((resolve) => {
    let done = false
    const t = setTimeout(() => {
      if (!done) {
        done = true
        resolve(fallback)
      }
    }, ms)
    Promise.resolve(promise).then(
      (v) => {
        if (!done) {
          done = true
          clearTimeout(t)
          resolve(v == null ? fallback : v)
        }
      },
      () => {
        if (!done) {
          done = true
          clearTimeout(t)
          resolve(fallback)
        }
      }
    )
  })
}

function matchCache(req) {
  return race(caches.match(req), CACHE_MS, null)
}

async function fetchWithMirrors(req, originMs) {
  const url = new URL(req.url)
  const direct = await race(fetch(req), originMs, null)
  if (direct && direct.ok) return direct
  for (const m of mirrorUrls(url.pathname)) {
    const res = await race(fetch(m, { mode: 'cors' }), MIRROR_MS, null)
    if (res && res.ok) return res
  }
  if (direct) return direct
  return fetch(req)
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(SHELL_CACHE)
      // 逐个 add：addAll 里任意一个失败就整批失败，太脆
      await Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k.startsWith('sushimate-') && !k.endsWith(VERSION))
          .map((k) => caches.delete(k))
      )
      await self.clients.claim()
    })()
  )
})

// ---- IndexedDB 读用户上传的照片 ----
// 版本号必须与 shim/idb.js 一致（v2）。以前这里写 1，SW 可能先于页面
// 打开数据库并把库建成「没有任何 objectStore」的空库，页面侧随后
// transaction('uploads') 直接抛 NotFoundError。
function idbGetRaw(name) {
  return new Promise((resolve) => {
    let req
    try {
      req = indexedDB.open('sushimate-offline', 2)
    } catch (e) {
      return resolve(null)
    }
    req.onerror = () => resolve(null)
    req.onblocked = () => resolve(null)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('uploads')) db.createObjectStore('uploads')
      if (!db.objectStoreNames.contains('state')) db.createObjectStore('state')
    }
    req.onsuccess = () => {
      try {
        const db = req.result
        if (!db.objectStoreNames.contains('uploads')) return resolve(null)
        const t = db.transaction('uploads', 'readonly')
        const g = t.objectStore('uploads').get(name)
        g.onsuccess = () => resolve(g.result || null)
        g.onerror = () => resolve(null)
      } catch (e) {
        resolve(null)
      }
    }
  })
}

function idbGet(name) {
  return race(idbGetRaw(name), IDB_MS, null)
}

function mimeOf(name) {
  if (/\.png$/i.test(name)) return 'image/png'
  if (/\.webp$/i.test(name)) return 'image/webp'
  if (/\.gif$/i.test(name)) return 'image/gif'
  return 'image/jpeg'
}

function putQuiet(cacheName, req, res) {
  try {
    const copy = res.clone()
    caches
      .open(cacheName)
      .then((c) => c.put(req, copy))
      .catch(() => {})
  } catch (e) {}
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return

  // 用户拍的照片：缓存 → IndexedDB → 网络/镜像，每一步都有超时
  if (url.pathname.indexOf('/uploads/') >= 0) {
    e.respondWith(
      (async () => {
        const cached = await matchCache(req)
        if (cached) return cached
        const hit = await idbGet(url.pathname.split('/').pop())
        if (hit) {
          return new Response(hit, {
            headers: { 'Content-Type': mimeOf(url.pathname), 'Cache-Control': 'no-store' },
          })
        }
        try {
          const res = await fetchWithMirrors(req, ORIGIN_MS)
          if (res && res.ok) putQuiet(DATA_CACHE, req, res)
          return res
        } catch (err) {
          return new Response('', { status: 404 })
        }
      })()
    )
    return
  }

  // 图片与品牌静态资源：缓存优先
  if (isImmutable(url.pathname)) {
    e.respondWith(
      (async () => {
        const c = await matchCache(req)
        if (c) return c
        try {
          const res = await fetchWithMirrors(req, ORIGIN_MS)
          if (res && res.ok) putQuiet(DATA_CACHE, req, res)
          return res
        } catch (err) {
          return new Response('', { status: 504 })
        }
      })()
    )
    return
  }

  // 页面 / JS / CSS / JSON / 数据库：网络优先（带镜像兜底），断网回落缓存。
  e.respondWith(
    (async () => {
      try {
        const res = await fetchWithMirrors(req, ORIGIN_MS)
        if (res && res.ok) putQuiet(SHELL_CACHE, req, res)
        return res
      } catch (err) {
        const c = await matchCache(req)
        if (c) return c
        if (req.mode === 'navigate') {
          const idx = await matchCache('index.html')
          if (idx) return idx
        }
        return new Response('', { status: 504 })
      }
    })()
  )
})

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'skip-waiting') self.skipWaiting()
})
