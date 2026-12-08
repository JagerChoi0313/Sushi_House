// Sushi Mate 离线 Service Worker
// ---------------------------------------------------------------------------
// 设计原则（每一条都是踩过的坑）：
//
// 1) SW 只能让东西更快，绝不能更慢。
//    上一版给每张图加了「源站 3s 超时 → 4 个镜像各 6s」，一张图最坏等 27 秒。
//    手机上一屏 59 张图，表现就是「页面打开了，图全是空框」。
//    现在静态资源只有两条路：缓存命中立刻返回；没命中就**原样交给浏览器**，
//    顺手存一份缓存。SW 不在图片路径上加任何延迟。
//
// 2) 绝不让任何一步无限等待。
//    手机浏览器（微信 X5、Safari 无痕）里 CacheStorage / IndexedDB 可能直接
//    挂住不返回；只要 respondWith 的 Promise 不 resolve，那张图就永远空白。
//    查缓存最多等 150ms，超时当没命中。
//
// 3) 老版本留下的坏 SW 必须能被替换掉。
//    旧版 install 里 addAll 1778 张图，一张超时就永远卡在 installing。
//    新版 install 只装 shell 并立刻 skipWaiting；页面提供 ?reset 一键清空。
//
// 4) 图片小到能秒到。
//    1778 张图统一 200px 基线 JPEG，平均 3.3 KB。基线（非渐进）是因为
//    渐进式 JPEG 在部分安卓 WebView / 微信 X5 上解不出来，显示空白。
const VERSION = '__SW_VERSION__'
const SHELL_CACHE = 'sushimate-shell-' + VERSION
const DATA_CACHE = 'sushimate-data-' + VERSION
const PRECACHE = __PRECACHE__

const GH_REPO = 'ikunkun3/ikunkun3.github.io'
const GH_BRANCH = 'main'

const CACHE_MS = 150 // 查缓存最多等这么久，超时当没命中
const ORIGIN_MS = 4000 // 未缓存的 shell 资源最多等 4s
const MIRROR_MS = 5000 // shell 资源镜像最多等 5s
const NAV_MS = 3000 // 页面导航最多等网络 3s，超时就回落缓存

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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

function mirrorUrls(pathname) {
  const p = pathname.replace(/^\//, '')
  const gh = GH_REPO + '@' + GH_BRANCH + '/' + p
  return [
    'https://fastly.jsdelivr.net/gh/' + gh,
    'https://testingcf.jsdelivr.net/gh/' + gh,
    'https://cdn.jsdelivr.net/gh/' + gh,
    'https://raw.githubusercontent.com/' + GH_REPO + '/' + GH_BRANCH + '/' + p,
  ]
}

function timedFetch(url, ms, opts) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  const o = Object.assign({}, opts || {}, { signal: ctl.signal })
  return fetch(url, o)
    .then((res) => {
      clearTimeout(t)
      if (res && res.ok) return res
      throw new Error('not ok')
    })
    .catch((e) => {
      clearTimeout(t)
      throw e
    })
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

// 用户上传的账单/菜品照片存在 Cache Storage 的 sushimate-store 里，
// 键是 /__store/upload/<文件名>（见 shim/idb.js）。这里按同一个键取。
const STORE_CACHE = 'sushimate-store'
const STORE_UPLOAD = '/__store/upload/'

function mimeOf(p) {
  const s = String(p).toLowerCase()
  if (s.endsWith('.png')) return 'image/png'
  if (s.endsWith('.webp')) return 'image/webp'
  if (s.endsWith('.gif')) return 'image/gif'
  return 'image/jpeg'
}

function readUpload(name) {
  return race(
    (async () => {
      const c = await caches.open(STORE_CACHE)
      const res = await c.match(STORE_UPLOAD + encodeURIComponent(name))
      if (!res) return null
      return new Response(await res.arrayBuffer(), {
        headers: { 'Content-Type': mimeOf(name), 'Cache-Control': 'no-store' },
      })
    })(),
    1500,
    null
  )
}

// 静态资源（图片 / 品牌图 / 上传照片）：缓存优先，未命中直接交给浏览器。
// 这里刻意不做超时重试、不做镜像竞速 —— 图片越小越快，任何额外等待都是净损失。
function serveStatic(e, req, pathname) {
  e.respondWith(
    (async () => {
      let hit = null
      try {
        hit = await race(caches.match(req), CACHE_MS, null)
      } catch (err) {}
      if (hit) return hit

      // 用户上传的照片不在站点里，只在本机 store 里
      if (pathname.indexOf(STORE_UPLOAD) < 0 && pathname.indexOf('/uploads/') === 0) {
        const own = await readUpload(pathname.split('/').pop())
        if (own) return own
      }

      try {
        const res = await fetch(req)
        if (res && res.ok) putQuiet(DATA_CACHE, req, res)
        return res
      } catch (err) {
        // 真的断网了，再回头找一次缓存（可能在上面 150ms 之后才写进去）
        try {
          const c = await caches.match(req)
          if (c) return c
        } catch (e2) {}
        return new Response('', { status: 504 })
      }
    })()
  )
}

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
      // 逐个 add：addAll 里任意一个失败就整批失败，会让 SW 永远卡在 installing
      await Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      // 发新版后自动清旧缓存：只删带版本号的 shell / data 缓存，
      // sushimate-store 里是用户自己的东西（上传的账单照片、离线库快照），
      // 删掉等于把用户数据清空 —— 必须留着。
      try {
        const keys = await caches.keys()
        const stale = keys.filter(
          (k) => (k.startsWith('sushimate-shell-') || k.startsWith('sushimate-data-')) && !k.endsWith(VERSION)
        )
        await Promise.all(stale.map((k) => caches.delete(k)))
      } catch (err) {}
      await self.clients.claim()
      // 把自己的版本号报给页面：页面发现版本变了就自动刷新一次，
      // 用户不用手动去找「清缓存」的按钮。
      try {
        const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
        cs.forEach((c) => c.postMessage({ type: 'sw-version', v: VERSION }))
      } catch (err) {}
    })()
  )
})

// 页面 / JS / CSS / JSON / 数据库：
//   缓存优先 → 有就立刻返回（0ms），同时在后台悄悄拉新版覆盖缓存。
// 上一版是「网络优先」：手机上每次打开都要先等源站把 index.html + 主 JS
// 走一遍网络，GitHub Pages 在国内经常 2~5s，用户看到的就是一直转圈。
// 现在第一次访问是纯网络速度，之后每次打开都是 0ms 出首屏，
// 版本更新靠后台那次静默请求完成 —— 下次打开就是新的。
function staleWhileRevalidate(e, req, url) {
  e.respondWith(
    (async () => {
      const cached = await race(caches.match(req), CACHE_MS, null)
      const network = timedFetch(req, ORIGIN_MS)
        .then((res) => {
          putQuiet(SHELL_CACHE, req, res)
          return res
        })
        .catch(() => null)

      if (cached) {
        // 不 await，让它自己在后台跑完
        network.catch(() => {})
        return cached
      }

      const res = await network
      if (res) return res

      if (req.mode === 'navigate') {
        const idx = await race(caches.match('index.html'), CACHE_MS, null)
        if (idx) return idx
      }
      // 源站慢/挂了，问镜像要一次（只对 shell 资源做，图片不走这里）
      try {
        const racers = mirrorUrls(url.pathname).map((m) => timedFetch(m, MIRROR_MS, { mode: 'cors' }))
        const res2 = await Promise.any(racers)
        if (res2 && res2.ok) {
          putQuiet(SHELL_CACHE, req, res2)
          return res2
        }
      } catch (e2) {}
      // 绝不返回 504 —— 旧版就是在这里返回 504，把整站变成「无法访问此网站」。
      return fetch(req)
    })()
  )
}

// 发新版后的自动更新：
//   SW 的 install 只装 index.html（几毫秒），新版 SW 立刻 skipWaiting 接管，
//   activate 里把旧 VERSION 的 sushimate-* 缓存全删掉 —— 缓存旧版自动清干净。
//   但旧版 SW 已经缓存在用户手机里的 index.html 指向旧的带 hash 的 JS/CSS，
//   而新版的 _site 里已经没有那些旧文件了（旧 hash 文件不删的话能命中，
//   删了就 404）。所以导航请求必须「网络优先」，拿到新 index.html 才用新的
//   带 hash 资源；网络慢（>3s）或断网才回落缓存，照顾老用户离线可用。
//   非导航资源（JS/CSS/JSON/DB）仍走 stale-while-revalidate：hash 变了
//   缓存本来就必然 miss，走网络；hash 没变就命中缓存，0ms。
function navNetworkFirst(e, req, url) {
  e.respondWith(
    (async () => {
      try {
        const res = await timedFetch(req, NAV_MS)
        putQuiet(SHELL_CACHE, req, res)
        return res
      } catch (err) {}
      const cached = await race(caches.match(req), CACHE_MS, null)
      if (cached) return cached
      const idx = await race(caches.match('index.html'), CACHE_MS, null)
      if (idx) return idx
      try {
        const racers = mirrorUrls(url.pathname).map((m) => timedFetch(m, MIRROR_MS, { mode: 'cors' }))
        const res2 = await Promise.any(racers)
        if (res2 && res2.ok) {
          putQuiet(SHELL_CACHE, req, res2)
          return res2
        }
      } catch (e2) {}
      return fetch(req)
    })()
  )
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  let url
  try {
    url = new URL(req.url)
  } catch (err) {
    return
  }
  if (url.origin !== location.origin) return

  // 图片 / 品牌图 / 上传照片
  if (isImmutable(url.pathname)) {
    serveStatic(e, req, url.pathname)
    return
  }

  // 页面导航（打开首页 / 刷新）走网络优先，保证发版后立刻拿到新 index.html
  if (req.mode === 'navigate') {
    navNetworkFirst(e, req, url)
    return
  }

  staleWhileRevalidate(e, req, url)
})

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'skip-waiting') self.skipWaiting()
})
