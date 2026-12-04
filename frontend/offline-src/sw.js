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
// 策略（重要）：
//   图片 / 静态品牌图  → 缓存优先（永不变化，省流量）
//   页面 / JS / CSS / JSON / 数据库 → 网络优先，失败回落缓存
//   这样每次重新部署，用户在线刷新一次就能拿到新版本，不会被旧的
//   JS 卡住（以前是缓存优先，发新版后用户还在跑老代码，图片路径对不上）。
const VERSION = '__SW_VERSION__'
const SHELL_CACHE = 'sushimate-shell-' + VERSION
const DATA_CACHE = 'sushimate-data-' + VERSION
const PRECACHE = __PRECACHE__

// 这些路径的内容不会变，走缓存优先
function isImmutable(pathname) {
  return (
    pathname.indexOf('/worldimg/') >= 0 ||
    pathname.indexOf('/uploads/') >= 0 ||
    pathname.indexOf('/static/') >= 0
  )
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
function idbGet(name) {
  return new Promise((resolve) => {
    const req = indexedDB.open('sushimate-offline', 2)
    req.onerror = () => resolve(null)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('uploads')) db.createObjectStore('uploads')
      if (!db.objectStoreNames.contains('state')) db.createObjectStore('state')
    }
    req.onsuccess = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('uploads')) return resolve(null)
      const t = db.transaction('uploads', 'readonly')
      const g = t.objectStore('uploads').get(name)
      g.onsuccess = () => resolve(g.result || null)
      g.onerror = () => resolve(null)
    }
  })
}

function mimeOf(name) {
  if (/\.png$/i.test(name)) return 'image/png'
  if (/\.webp$/i.test(name)) return 'image/webp'
  if (/\.gif$/i.test(name)) return 'image/gif'
  return 'image/jpeg'
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return

  // 用户拍的照片：缓存里没有就从 IndexedDB 取
  if (url.pathname.indexOf('/uploads/') >= 0) {
    e.respondWith(
      (async () => {
        const cached = await caches.match(req)
        if (cached) return cached
        const hit = await idbGet(url.pathname.split('/').pop())
        if (hit) {
          return new Response(hit, {
            headers: { 'Content-Type': mimeOf(url.pathname), 'Cache-Control': 'no-store' },
          })
        }
        return fetch(req).catch(() => new Response('', { status: 404 }))
      })()
    )
    return
  }

  // 图片与品牌静态资源：缓存优先
  if (isImmutable(url.pathname)) {
    e.respondWith(
      (async () => {
        const c = await caches.match(req)
        if (c) return c
        try {
          const res = await fetch(req)
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone()
            const cache = await caches.open(DATA_CACHE)
            cache.put(req, copy).catch(() => {})
          }
          return res
        } catch (err) {
          return new Response('', { status: 504 })
        }
      })()
    )
    return
  }

  // 页面 / JS / CSS / JSON / 数据库：网络优先，断网回落缓存。
  // 必须网络优先 —— 否则发新版后老用户还在跑旧 JS，接口路径一变就白屏。
  e.respondWith(
    (async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' })
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone()
          const cache = await caches.open(SHELL_CACHE)
          cache.put(req, copy).catch(() => {})
        }
        return res
      } catch (err) {
        const c = await caches.match(req)
        if (c) return c
        if (req.mode === 'navigate') {
          const idx = await caches.match('index.html')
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
