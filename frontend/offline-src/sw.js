// Sushi Mate 离线 Service Worker
// ---------------------------------------------------------------------------
// 目标：手机扫码打开一次，整站（页面、数据库、1778 张菜品图）全部落到本地，
// 之后断网也能用，像本地网页一样。
//
// 分工：
//   install 只装 app shell（页面 + 数据库 + wasm，84 项，几百 KB），装完立刻
//   skipWaiting —— 站点马上可用，不会卡在「安装中」。
//   1778 张图片由页面在后台逐张 fetch（见 assets/precache-list.json），
//   走下面的通用 GET 分支顺手进缓存。这样即使中途关页面，下次打开接着补，
//   也不会因为一张图失败拖垮整次安装。
const VERSION = '__SW_VERSION__'
const SHELL_CACHE = 'sushimate-shell-' + VERSION
const DATA_CACHE = 'sushimate-data-' + VERSION
const PRECACHE = __PRECACHE__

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
function idbGet(name) {
  return new Promise((resolve) => {
    const req = indexedDB.open('sushimate-offline', 1)
    req.onerror = () => resolve(null)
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

  // 其余同源 GET：先缓存，再网络；拿到就顺手存一份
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
