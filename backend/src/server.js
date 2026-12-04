import http from 'node:http';
import { existsSync, statSync, createReadStream } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { getDb, initSchema, UPLOAD_DIR, DB_PATH, PROJECT_DIR } from './db.js';
import { seedAll } from './seed.js';
import { sha256 } from './auth.js';
import { matchRoute } from './routes.js';
import { readJson, getQuery, fail } from './util.js';

const PORT = Number(process.env.PORT || 13000);
const HOST = process.env.HOST || '0.0.0.0';

const db = getDb();
initSchema(db);
const seedResult = seedAll(db);

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

// 文本类才值得压；图片本身已压过，再 gzip 只烧 CPU
const GZIP_EXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.map', '.svg', '.txt', '.webmanifest']);

// 离线包：同一个端口把 H5 前端也托管了。
// 前端 config.js 在非 localhost 下返回同源 BASE_URL，所以静态页和 /api 必须同源，
// 否则手机扫码进来会跨域白屏。打包时 H5 产物放在 <包根>/app。
const STATIC_DIR = process.env.SUSHI_WEB || path.join(PROJECT_DIR, 'app');
const STATIC_READY = existsSync(path.join(STATIC_DIR, 'index.html'));

// 世界菜单图片目录
// 离线包里图片统一压成 WebP 放在 images/ 下（SUSHI_IMG 指过去）；
// 开发时仍读仓库里的 catalog*/images 原图。resolveImagePath 会做扩展名兜底。
const IMG_ROOT = process.env.SUSHI_IMG || null;
const worldDir = (devFolder) =>
  IMG_ROOT ? path.join(IMG_ROOT, devFolder, 'images') : path.join(PROJECT_DIR, devFolder, 'images');

const WORLD_IMG_DIRS = {
  TW: worldDir('catalog'),
  JP: worldDir('catalog_jp'),
  KR: worldDir('catalog_kr'),
  HK: worldDir('catalog_hk'),
  SG: worldDir('catalog_sg'),
  MY: worldDir('catalog_my'),
  ID: worldDir('catalog_id'),
};

/**
 * 静态文件响应：流式 + 文本类 gzip + ETag。
 *
 * 之前的实现是 readFileSync 全量读进内存再 writeHead，主 JS 包接近 400 KB 时
 * 经免费隧道会被截断（实测只下到 380922 B，ES module 解析失败 → 白屏）。
 * 现在改成 createReadStream 边读边发，文本类压到 1/3，小体积一次传完。
 */
function serveFile(req, res, filePath, { cache = 'public, max-age=86400', immutable = false } = {}) {
  let st;
  try {
    st = statSync(filePath);
  } catch {
    return fail(res, '文件不存在', 404);
  }
  if (!st.isFile()) return fail(res, '文件不存在', 404);

  const ext = path.extname(filePath).toLowerCase();
  const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const cacheControl = immutable ? 'public, max-age=31536000, immutable' : cache;

  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl,
    ETag: etag,
    'Last-Modified': new Date(st.mtimeMs).toUTCString(),
    'Accept-Ranges': 'none',
  };

  if (req && req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  const wantsGzip =
    req && GZIP_EXT.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding'] || '')) && st.size > 1024;

  if (!wantsGzip) {
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req && req.method === 'HEAD') return res.end();
    const stream = createReadStream(filePath);
    stream.on('error', () => res.destroy());
    return stream.pipe(res);
  }

  res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
  if (req.method === 'HEAD') return res.end();
  const gz = zlib.createGzip({ level: 9 });
  const stream = createReadStream(filePath);
  stream.on('error', () => res.destroy());
  gz.on('error', () => res.destroy());
  stream.pipe(gz).pipe(res);
}

/** SPA 兜底：没有扩展名的路径一律回 index.html，交给前端路由（#/pages/... 也走这里） */
function serveSpa(req, res) {
  if (!STATIC_READY) return fail(res, '前端未打包（缺少 app/index.html）', 404);
  return serveFile(req, res, path.join(STATIC_DIR, 'index.html'), { cache: 'no-cache' });
}

/** 静态资源：挡住 ../ 穿越，命中就发，没命中交回 false 让上层继续 */
function tryServeStatic(req, res, pathname) {
  if (!STATIC_READY) return false;
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  if (rel.includes('\0')) return false;
  const target = path.resolve(STATIC_DIR, '.' + rel);
  const rootWithSep = STATIC_DIR.endsWith(path.sep) ? STATIC_DIR : STATIC_DIR + path.sep;
  if (target !== STATIC_DIR && !target.startsWith(rootWithSep)) return false;
  let st;
  try {
    st = statSync(target);
  } catch {
    return false;
  }
  if (!st.isFile()) return false;
  // Vite 产物文件名带 hash，可以永久缓存
  const immutable = rel.startsWith('/assets/');
  serveFile(req, res, target, { immutable });
  return true;
}

function extractToken(req) {
  const h = req.headers['authorization'];
  if (h && h.startsWith('Bearer ')) return h.slice(7).trim();
  const x = req.headers['x-token'];
  if (x) return String(x).trim();
  return null;
}

function resolveUser(db, token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.nickname, u.avatar, u.role, u.status
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > datetime('now','localtime')`
    )
    .get(sha256(token));
  if (!row || row.status !== 1) return null;
  return row;
}

/**
 * 图片路径解析：库里记的是原始扩展名（.png/.jpg），但离线包里统一压成了 .webp。
 * 先按原名找，找不到再换 .webp 找，两个都没有才 404 —— 这样同一份数据库
 * 在「原图仓库」和「WebP 离线包」两种部署下都能直接跑。
 */
function resolveImagePath(dir, filename) {
  const exact = path.join(dir, filename);
  if (existsSync(exact)) return exact;
  const ext = path.extname(filename).toLowerCase();
  if (ext !== '.webp') {
    const alt = path.join(dir, path.basename(filename, path.extname(filename)) + '.webp');
    if (existsSync(alt)) return alt;
  }
  return exact;
}

/**
 * /uploads/<文件名> 的访问控制（审计 B3）。
 *
 * 这里混着两类完全不同的文件：
 *   ① 菜单菜品图 —— `dishes.image` 指向它们，属于**公开数据**，任何人看菜单都该看到；
 *   ② 用户自己拍的账单/菜品照片 —— 记在 `meal_uploads` 里，属于**私人数据**。
 *
 * 旧实现一律 `serveFile`，于是没有任何 token 也能拿到用户上传的照片：
 *   GET /uploads/1794192004160_714xlu.png  →  200 image/png
 * 文件名是 `Date.now()_random6`，不好猜，但一旦被转发/截图/日志记录就永久公开，
 * 而用户没有任何撤回手段。
 *
 * 新规则：
 *   · 被 `dishes.image` 引用的 → 公开（不改变现有菜单体验）
 *   · 只被 `meal_uploads` 引用的 → 需要登录，且必须是上传者本人或管理员
 * 因为小程序 `<image src>` 带不了 Authorization 头，这里额外接受 `?t=<token>`，
 * 前端拼私人图片时用它（菜单图不需要）。
 */
function serveUpload(db, req, res, url, filename) {
  const rel = '/uploads/' + filename;
  const isMenuImage = db.prepare('SELECT 1 FROM dishes WHERE image=? LIMIT 1').get(rel);
  if (isMenuImage) return serveFile(req, res, resolveImagePath(UPLOAD_DIR, filename));

  const owner = db.prepare('SELECT user_id FROM meal_uploads WHERE file_path=? LIMIT 1').get(filename);
  if (!owner) {
    // 既不是菜单图也没人认领 —— 不给「猜文件名」留口子
    return fail(res, '文件不存在', 404);
  }

  let token = extractToken(req);
  if (!token) {
    const q = url.searchParams.get('t') || url.searchParams.get('token');
    if (q) token = String(q).trim();
  }
  const viewer = resolveUser(db, token);
  if (!viewer) return fail(res, '未登录或登录已过期', 401);
  if (viewer.role !== 'admin' && viewer.id !== owner.user_id) return fail(res, '无权访问该文件', 403);
  return serveFile(req, res, resolveImagePath(UPLOAD_DIR, filename));
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Token');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return fail(res, 'bad url', 400);
  }
  const pathname = url.pathname;

  // 静态托管上传图片
  // 世界菜单图片：/worldimg/<REGION>/<文件名>
  if (pathname.startsWith('/worldimg/')) {
    const parts = pathname.slice('/worldimg/'.length).split('/');
    if (parts.length !== 2) return fail(res, 'bad path', 400);
    const region = parts[0];
    const dir = WORLD_IMG_DIRS[region];
    if (!dir) return fail(res, '未知地区', 404);
    const file = path.basename(decodeURIComponent(parts[1]));
    return serveFile(req, res, resolveImagePath(dir, file));
  }

  if (pathname.startsWith('/uploads/')) {
    const rel = decodeURIComponent(pathname.slice('/uploads/'.length));
    return serveUpload(db, req, res, url, path.basename(rel));
  }

  // 部署自检：确认服务活着、数据库能读、菜品图目录在不在。
  // 部署到新机器时第一件事就是打这个，比猜「为什么一片空白」快得多。
  if (pathname === '/api/health') {
    let dishes = 0;
    let world = 0;
    try {
      dishes = db.prepare('SELECT COUNT(*) AS n FROM dishes').get().n;
      world = db.prepare('SELECT COUNT(*) AS n FROM world_dishes').get().n;
    } catch (e) {
      return fail(res, '数据库不可用：' + e.message, 500);
    }
    const imgDirs = {};
    for (const [region, dir] of Object.entries(WORLD_IMG_DIRS)) {
      imgDirs[region] = existsSync(dir);
    }
    const missingImg = Object.entries(imgDirs).filter(([, ok]) => !ok).map(([r]) => r);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: true,
        node: process.version,
        uptime: Math.round(process.uptime()),
        db: { path: DB_PATH, dishes, worldDishes: world },
        images: {
          ready: missingImg.length === 0,
          missing: missingImg,
          hint: missingImg.length ? '跑 python tools/fetch-images.py 补齐七地区菜品图' : null,
        },
        web: { dir: STATIC_DIR, ready: STATIC_READY },
      })
    );
    return;
  }

  // 前端静态资源（离线包里同一个端口托管，前端 BASE_URL 走同源）
  if (!pathname.startsWith('/api/')) {
    if (tryServeStatic(req, res, pathname)) return;
    // 有扩展名却没命中 = 真 404；无扩展名 = 前端路由，回 index.html
    if (path.extname(pathname)) return fail(res, '文件不存在', 404);
    return serveSpa(req, res);
  }

  const match = matchRoute(req.method, pathname);
  if (!match) return fail(res, '接口不存在', 404);

  const token = extractToken(req);
  const user = resolveUser(db, token);
  if (match.auth === 'user' && !user) return fail(res, '未登录或登录已过期', 401);
  if (match.auth === 'admin' && (!user || user.role !== 'admin')) return fail(res, '需要管理员权限', 403);

  let body = {};
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      body = await readJson(req);
    } catch (e) {
      return fail(res, e.message, 400);
    }
  }

  const ctx = { req, res, db, user, token, params: match.params, query: getQuery(url), body };
  try {
    await match.handler(ctx);
  } catch (e) {
    console.error('[server error]', e);
    if (!res.headersSent) fail(res, '服务器内部错误：' + e.message, 500);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[Sushi Mate 后端] 已启动: http://127.0.0.1:${PORT}`);
  console.log(`[数据库] ${DB_PATH}`);
  console.log(seedResult.skipped ? '[种子数据] 已存在，跳过' : '[种子数据] 已初始化（admin/admin123, demo/demo123）');
});
