// Sushi Mate 离线 Service Worker
// ---------------------------------------------------------------------------
// 目标：手机扫码打开一次，整站（页面、数据库、1778 张菜品图）全部落到本地，
// 之后断网也能用，像本地网页一样。
//
// 三类请求分开处理：
//   ① 预缓存清单（页面 + 数据库 + wasm + 图片）→ cache-first
//   ② /uploads/<文件名> 用户拍的照片 → 从 IndexedDB 取（不占 Cache Storage）
//   ③ 其它同源资源 → 先缓存，再网络
const VERSION = '__SW_VERSION__'
const SHELL_CACHE = 'sushimate-shell-' + VERSION
const DATA_CACHE = 'sushimate-data-' + VERSION
const IMG_CACHE = 'sushimate-img-' + VERSION
const PRECACHE = __PRECACHE__

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      // 图片太多（1778 张），单独放一个 cache 并分批 add，失败一张不影响整站。
      const isImg = (u) => u.includes('/worldimg/') || u.includes('/uploads/')
      const shell = PRECACHE.filter((u) => !isImg(u))
      const imgs = PRECACHE.filter((u) => isImg(u))
      const cShell = await caches.open(SHELL_CACHE)
      await cShell.addAll(shell).catch(() => {})
      const cImg = await caches.open(IMG_CACHE)
      for (let i = 0; i < imgs.length; i += 40) {
        await Promise.all(
          imgs.slice(i, i + 40).map((u) => cImg.add(u).catch(() => {}))
        )
      }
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

  // ② 用户上传的照片：先 IndexedDB，再退回缓存/网络
  if (url.pathname.indexOf('/uploads/') >= 0) {
    e.respondWith(
      (async () => {
        const name = url.pathname.split('/').pop()
        // 预缓存里的菜品图（1778 张 webp）也走这个前缀，先查缓存
        const cached = await caches.match(req)
        if (cached) return cached
        const hit = await idbGet(name)
        if (hit) {
          return new Response(hit, {
            headers: { 'Content-Type': mimeOf(name), 'Cache-Control': 'no-store' },
          })
        }
        return fetch(req).catch(() => new Response('', { status: 404 }))
      })()
    )
    return
  }

  // ① 预缓存清单里的：cache-first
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
        // 导航请求断网时回 index.html（hash 路由，任何路径都该出首页）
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
