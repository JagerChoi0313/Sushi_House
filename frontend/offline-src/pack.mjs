// 打离线站：把 uni 的 H5 产物 + 离线 API bundle + 数据库 + 全部 WebP 图片
// 组装成一个可以直接丢给 GitHub Pages 的静态目录 `_site/`。
//
// 关键点：
//   1. offline-api.js 由 esbuild 把后端源码打进浏览器（见 build.mjs）
//   2. sql.js 的 wasm/js 从 node_modules 拷进 assets/
//   3. 图片按 /worldimg/<REGION>/ 与 /uploads/ 的真实 URL 布局摆放，
//      这样前端一行代码都不用改
//   4. sw.js 的预缓存清单在打包时生成（含 VERSION，用来换缓存）
//   5. index.html 去掉阿里云实人认证 SDK（离线无用、还会拖慢首屏），
//      加上 manifest 与 Service Worker 注册
import * as esbuild from 'esbuild'
import path from 'node:path'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const HERE = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND = path.resolve(HERE, '..')
const ROOT = path.resolve(FRONTEND, '..')
const H5 = path.resolve(FRONTEND, 'unpackage', 'dist', 'build', 'h5')
const SITE = path.resolve(ROOT, '_site')
// 图片源：优先用 JPEG 版（_pack/images-jpg）。WebP 体积小一半，但老 Safari、
// 老安卓 WebView、部分微信 X5 内核解不出来 —— 一律用 JPEG，谁都能显示。
const JPG_CANDIDATES = [
  path.resolve(ROOT, '..', '_pack', 'images-jpg'),
  path.resolve(ROOT, '_pack', 'images-jpg'),
]
const WEBP_CANDIDATES = [
  path.resolve(ROOT, '..', '_pack', 'images'),
  path.resolve(ROOT, '_pack', 'images'),
  path.resolve(ROOT, 'images'),
]
const IMG_SRC = JPG_CANDIDATES.find((p) => fs.existsSync(p)) || WEBP_CANDIDATES.find((p) => fs.existsSync(p))
const IMG_EXT = IMG_SRC && IMG_SRC.includes('images-jpg') ? '.jpg' : '.webp'
const BACKEND_SRC = path.resolve(ROOT, 'backend', 'src')
const DB = path.resolve(ROOT, 'database', 'sushi_house.db')
const SQLJS = path.dirname(require.resolve('sql.js/dist/sql-wasm.wasm'))
const BUFFER_PATH = require.resolve('buffer/')

const shim = (n) => path.join(HERE, 'shim', n)
const nodeShims = {
  'node:path': shim('path.js'),
  'node:fs': shim('fs.js'),
  'node:crypto': shim('crypto.js'),
  'node:url': shim('url.js'),
  'node:sqlite': shim('sqlite.js'),
  path: shim('path.js'),
  fs: shim('fs.js'),
  crypto: shim('crypto.js'),
  url: shim('url.js'),
  buffer: BUFFER_PATH,
}

const REGION_DIR = {
  TW: 'catalog/images',
  JP: 'catalog_jp/images',
  KR: 'catalog_kr/images',
  HK: 'catalog_hk/images',
  SG: 'catalog_sg/images',
  MY: 'catalog_my/images',
  ID: 'catalog_id/images',
}

async function rmrf(p) {
  await fsp.rm(p, { recursive: true, force: true })
}

async function copyDir(from, to, filter) {
  await fsp.mkdir(to, { recursive: true })
  const ents = await fsp.readdir(from, { withFileTypes: true })
  for (const e of ents) {
    const s = path.join(from, e.name)
    const d = path.join(to, e.name)
    if (e.isDirectory()) await copyDir(s, d, filter)
    else if (!filter || filter(s)) await fsp.copyFile(s, d)
  }
}

async function walk(dir, base = '') {
  const out = []
  const ents = await fsp.readdir(dir, { withFileTypes: true })
  for (const e of ents) {
    const rel = base ? base + '/' + e.name : e.name
    if (e.isDirectory()) out.push(...(await walk(path.join(dir, e.name), rel)))
    else out.push(rel)
  }
  return out
}

function kb(n) {
  return (n / 1024).toFixed(0) + 'KB'
}

async function main() {
  console.log('[1/7] 清空 _site')
  await rmrf(SITE)
  await fsp.mkdir(SITE, { recursive: true })

  console.log('[2/7] 拷贝 uni H5 产物')
  await copyDir(H5, SITE)
  // 上次构建残留的 offline 产物要清掉
  await rmrf(path.join(SITE, 'assets', 'offline-api.js'))

  console.log('[3/7] 打包离线 API（后端源码 → 浏览器）')
  await esbuild.build({
    entryPoints: [path.join(HERE, 'index.js')],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2020'],
    outfile: path.join(SITE, 'assets', 'offline-api.js'),
    plugins: [
      {
        name: 'offline-alias',
        setup(build) {
          build.onResolve({ filter: /.*/ }, (args) => {
            const p = args.path
            if (nodeShims[p]) return { path: nodeShims[p] }
            if (p.startsWith('backend/')) {
              return { path: path.join(BACKEND_SRC, p.slice('backend/'.length)) }
            }
            return null
          })
        },
      },
    ],
    define: {
      'process.env.NODE_ENV': '"production"',
      __IMG_EXT__: JSON.stringify(IMG_EXT),
    },
    inject: [path.join(HERE, 'shim', 'inject.js')],
    minify: true,
    legalComments: 'none',
    logLevel: 'error',
  })

  console.log('[4/7] 拷 sql.js 与数据库')
  await fsp.copyFile(path.join(SQLJS, 'sql-wasm.js'), path.join(SITE, 'assets', 'sql-wasm.js'))
  await fsp.copyFile(path.join(SQLJS, 'sql-wasm.wasm'), path.join(SITE, 'assets', 'sql-wasm.wasm'))
  await fsp.mkdir(path.join(SITE, 'db'), { recursive: true })
  const dbOut = path.join(SITE, 'db', 'sushi_house.db')
  await fsp.copyFile(DB, dbOut)

  // 图片统一压成 IMG_EXT（默认 .jpg），数据库里还记着 .png/.jpeg/.webp。
  // 这里把三处引用改过来，前端 `BASE_URL + d.image` 拼出来的地址才能命中真实文件。
  {
    const { DatabaseSync } = await import('node:sqlite')
    const d = new DatabaseSync(dbOut)
    const toExt = (col) => {
      const dot = "'." + col.ext + "'"
      d.exec(
        `UPDATE ${col.table} SET ${col.col} =
           substr(${col.col}, 1, length(${col.col}) - length(${dot})) || '${IMG_EXT}'
         WHERE ${col.col} IS NOT NULL AND ${col.col} LIKE '%.${col.ext}'`
      )
    }
    for (const table of [
      { table: 'world_dishes', col: 'image' },
      { table: 'dishes', col: 'image' },
      { table: 'meal_uploads', col: 'file_path' },
    ]) {
      for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
        if ('.' + ext === IMG_EXT) continue
        toExt({ ...table, ext })
      }
    }
    // 顺手瘦身：原库 1.2MB，其中 5000 行是演示账号的历史计划。手机下这 1.2MB
    // 要十几秒（GitHub Pages 在国内时快时慢），页面就一直转圈、图也出不来。
    // 只留最近 30 条计划并清掉会话表，库降到 0.65MB。
    try {
      d.exec(
        `DELETE FROM meal_plan_items WHERE meal_plan_id NOT IN (SELECT id FROM meal_plans ORDER BY id DESC LIMIT 30);
         DELETE FROM meal_plans WHERE id NOT IN (SELECT id FROM meal_plans ORDER BY id DESC LIMIT 30);
         DELETE FROM sessions;
         VACUUM;`
      )
    } catch (e) {
      console.warn('  （瘦身跳过：' + e.message + '）')
    }
    d.close()
  }

  console.log('[5/7] 铺图片（worldimg/<REGION>/ 与 uploads/）')
  for (const [region, rel] of Object.entries(REGION_DIR)) {
    const from = path.join(IMG_SRC, ...rel.split('/'))
    const to = path.join(SITE, 'worldimg', region)
    if (fs.existsSync(from)) await copyDir(from, to)
  }
  const upFrom = path.join(IMG_SRC, 'uploads')
  if (fs.existsSync(upFrom)) await copyDir(upFrom, path.join(SITE, 'uploads'))

  console.log('[6/7] 生成 manifest 与 sw.js')
  // 内联包已废弃：实测 assets/img-pack.json 661KB 在 GitHub Pages 上要 11.5s
  // 才下完，而单张图 2.7KB 只要 0.4s。内联越大越慢，直接不用。
  const stalePack = path.join(SITE, 'assets', 'img-pack.json')
  if (fs.existsSync(stalePack)) await fsp.rm(stalePack, { force: true })
  const manifest = {
    name: 'Sushi Mate 寿司管家',
    short_name: 'Sushi Mate',
    description: '每一口都算数，每一单有惊喜！',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#f5f6f8',
    theme_color: '#2D6EF7',
    orientation: 'portrait',
    // purpose 必须分开写：any 是普通图标，maskable 是 Android 自适应图标（系统会自己裁成圆/水滴/方）。
    // 只写 any 的话 Android 装到桌面会退化成「白底方形」或者干脆拿不到图标；
    // maskable 那张本身就是按安全区留了蓝边的，直接用。
    icons: [
      { src: 'static/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'static/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'static/brand/icon-1024.png', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
      { src: 'static/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: 'static/brand/icon-rounded-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  }
  await fsp.writeFile(
    path.join(SITE, 'manifest.webmanifest'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  )

  const all = await walk(SITE)
  const shell = all.filter(
    (f) =>
      !f.startsWith('worldimg/') &&
      !f.startsWith('uploads/') &&
      f !== 'sw.js' &&
      f !== 'manifest.webmanifest'
  )
  const imgs = all.filter((f) => f.startsWith('worldimg/'))
  const VERSION = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12)

  // 预缓存只放 index.html 一个。
  //
  // 上一版把「除图片外的所有文件」都塞进 install 的 addAll：85 项、8.4MB，
  // 里面还有 1.1MB 的 icon-1024.png、656KB 的数据库、640KB 的 wasm。
  // 结果首次访问时 SW 安装把带宽全占了，主 JS（379KB）排在后面，
  // 手机上表现就是「扫码进去一直转圈、登录框半天不出来」。
  //
  // 现在 install 只装 index.html（几毫秒），立刻 skipWaiting 接管；
  // 其余资源由 fetch 事件按需缓存 —— 用户第一次打开就走原生速度，
  // 摸过的每个文件都进缓存，第二次起才是离线秒开。
  const precache = ['./', './index.html']
  const swSrc = await fsp.readFile(path.join(HERE, 'sw.js'), 'utf8')
  const sw = swSrc
    .replace('__SW_VERSION__', VERSION)
    .replace('__PRECACHE__', JSON.stringify([...new Set(precache)]))
  await fsp.writeFile(path.join(SITE, 'sw.js'), sw, 'utf8')
  await fsp.writeFile(
    path.join(SITE, 'assets', 'img-list.json'),
    JSON.stringify(imgs.map((f) => './' + f)),
    'utf8'
  )

  console.log('[7/7] 改 index.html')
  let html = await fsp.readFile(path.join(SITE, 'index.html'), 'utf8')
  html = html.replace(/<script[^>]*jsvm_all\.js[^>]*>\s*<\/script>\s*/gi, '')

  // 主 JS 的路径随构建 hash 变，从 HTML 里抓出来做 modulepreload，
  // 让浏览器在解析 HTML 时就开始下载，而不是等解析到 <script> 那一行。
  const mainJs = (html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/) || [])[1]

  if (!html.includes('manifest.webmanifest')) {
    // uni-app 编译出来的 index.html 自带两条：<link rel="icon" href="/assets/favicon-xxxx.ico">
    // 和 <link rel="apple-touch-icon" href="/assets/icon-180-xxxx.png">。
    // 绝对路径 + 带 hash 的 assets 目录在离线站点上很脆（SW 缓存一过期就 404，
    // 「添加到主屏幕」直接变成灰图标）。先删掉，再由下面注入指向 static/brand/ 的固定路径。
    html = html.replace(/<link[^>]*rel="(?:apple-touch-icon|icon|shortcut icon)"[^>]*>\s*/gi, '')
    const head = [
      '  <link rel="manifest" href="manifest.webmanifest">',
      '  <meta name="apple-mobile-web-app-capable" content="yes">',
      '  <meta name="apple-mobile-web-app-status-bar-style" content="default">',
      '  <meta name="apple-mobile-web-app-title" content="Sushi Mate">',
      // iOS 不看 manifest 的 icons，只认 apple-touch-icon；缺了它「添加到主屏幕」
      // 就是一张网页截图的灰图标。多给几个尺寸，iPad 上也清晰。
      '  <link rel="apple-touch-icon" sizes="152x152" href="static/brand/icon-152.png">',
      '  <link rel="apple-touch-icon" sizes="167x167" href="static/brand/icon-167.png">',
      '  <link rel="apple-touch-icon" sizes="180x180" href="static/brand/icon-180.png">',
      // 标签页图标用 32px PNG（1.9KB）。不用 icon.svg —— 那张 449KB，
      // Chrome 会当首选图标下载，手机上每次冷启动白等它。
      '  <link rel="icon" type="image/png" sizes="32x32" href="static/brand/icon-32.png">',
      '  <link rel="icon" type="image/png" sizes="192x192" href="static/brand/icon-192.png">',
      // 主 JS / 数据库 / wasm 都可能走 jsDelivr，提前建连省掉 2 次 TLS 握手
      '  <link rel="preconnect" href="https://fastly.jsdelivr.net" crossorigin>',
      '  <link rel="preconnect" href="https://testingcf.jsdelivr.net" crossorigin>',
      '  <link rel="dns-prefetch" href="https://fastly.jsdelivr.net">',
      '  <link rel="dns-prefetch" href="https://testingcf.jsdelivr.net">',
    ]
    if (mainJs) head.push(`  <link rel="modulepreload" href="${mainJs}" crossorigin>`)
    html = html.replace('</head>', head.join('\n') + '\n</head>')
  }
  if (!html.includes('serviceWorker')) {
    html = html.replace(
      '</body>',
      `<script>
// 1) ?reset 一键清空所有缓存与 Service Worker（发新版后老 SW 卡住时的急救键）
// 2) 注册 SW，然后**空闲时**后台把世界菜单图一张张拉进缓存。
// 预热的三个纪律（每一条都是踩坑换来的）：
//   · 必须等主 JS 跑完、首屏出来之后再开始 —— 早一步就是抢登录页的带宽，
//     手机上表现为「一直转圈，登录框半天不出来」。
//   · 用 requestIdleCallback 排队，浏览器忙就自动往后让。
//   · 并发 2、每张歇 120ms，且 document.hidden 时完全停下 ——
//     1778 张图是「有网就慢慢补」，不是「必须一次拉完」。
if ('serviceWorker' in navigator) {
  // ── 发新版后自动换新 ──────────────────────────────────────────
  // SW 激活时会把自己的 VERSION 通过 postMessage 报给页面。
  // 页面发现「这次报的和上次记的不一样」= 线上发新版了，
  // 就自动刷新一次，让浏览器重新拉新的 index.html 和带新 hash 的 JS/CSS。
  // 刷新只做一次：用 sessionStorage 记住「这个版本我已刷过」，防止死循环。
  // 用户正在输入框里打字时不打断，等他停手再刷。
  var SWV_KEY = 'sushimate-sw-v';
  var REFRESHED_KEY = 'sushimate-sw-refreshed';
  var swLast = null;
  try { swLast = localStorage.getItem(SWV_KEY); } catch (e) {}
  function swTyping() {
    var a = document.activeElement;
    return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.value);
  }
  function swReload(v) {
    try {
      if (sessionStorage.getItem(REFRESHED_KEY) === v) return;
    } catch (e) {}
    var go = function () {
      try { sessionStorage.setItem(REFRESHED_KEY, v); } catch (e) {}
      location.reload();
    };
    if (document.visibilityState !== 'visible') {
      document.addEventListener('visibilitychange', function h() {
        if (document.visibilityState === 'visible' && !swTyping()) {
          document.removeEventListener('visibilitychange', h);
          go();
        }
      });
      return;
    }
    if (swTyping()) {
      var t = setInterval(function () {
        if (!swTyping()) { clearInterval(t); go(); }
      }, 1500);
      return;
    }
    go();
  }
  try {
    navigator.serviceWorker.addEventListener('message', function (ev) {
      var d = (ev && ev.data) || {};
      if (d.type !== 'sw-version' || !d.v) return;
      var prev = swLast;
      swLast = d.v;
      try { localStorage.setItem(SWV_KEY, d.v); } catch (e) {}
      // 第一次装（本地没记过版本）不用刷；版本变了才刷
      if (prev && prev !== d.v) swReload(d.v);
    });
  } catch (e) {}

  if (/[?&]reset\\b/.test(location.search)) {
    try {
      navigator.serviceWorker.getRegistrations().then(function (rs) {
        rs.forEach(function (r) { r.unregister(); });
      });
      if (window.caches) caches.keys().then(function (ks) {
        ks.forEach(function (k) { caches.delete(k); });
      });
    } catch (e) {}
    setTimeout(function () { location.replace(location.pathname); }, 800);
  } else {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});

      // 先让首屏彻底稳住，再谈预热
      setTimeout(function () {
        var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1500); };
        idle(function () {
          navigator.serviceWorker.ready.then(function () {
            var conn = navigator.connection || {};
            if (conn.saveData) return null;
            if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g' || conn.effectiveType === '3g') return null;
            return fetch('assets/img-list.json').then(function (r) { return r.json(); });
          }).then(function (list) {
            if (!list) return;
            var i = 0, running = 0, CONC = 2;
            function pump() {
              if (document.hidden) { setTimeout(pump, 3000); return; }
              while (running < CONC && i < list.length) {
                var u = list[i++];
                running++;
                fetch(u, { cache: 'force-cache' }).catch(function () {}).then(function () {
                  running--;
                  setTimeout(pump, 120);
                });
              }
            }
            pump();
          }).catch(function () {});
        });
      }, 2500);
    });
  }
}
</script>
</body>`
    )
  }
  await fsp.writeFile(path.join(SITE, 'index.html'), html, 'utf8')

  const sizes = { shell: 0, img: 0 }
  for (const f of all) {
    const s = (await fsp.stat(path.join(SITE, f))).size
    if (f.startsWith('worldimg/') || f.startsWith('uploads/')) sizes.img += s
    else sizes.shell += s
  }
  console.log(`完成：${all.length} 文件，图片 ${kb(sizes.img)}，其它 ${kb(sizes.shell)}`)
  console.log(`预缓存：shell ${shell.length} 项，图片 ${imgs.length} 项，VERSION ${VERSION}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
