// 后端地址解析
// ---------------------------------------------------------------------------
// 三种运行环境，三套地址，互不干扰：
//   1) H5 用公网/局域网域名打开  → 跟随当前页面的 hostname（端口 13000）
//   2) 小程序 / App              → 用 PUBLIC_BASE（内网穿透拿到的 HTTPS 地址）
//   3) 本机 localhost 调试       → 127.0.0.1:13000
// ---------------------------------------------------------------------------

// 内网穿透拿到的公网地址；空字符串表示没有配置，回落到局域网 IP
const PUBLIC_BASE = 'https://e9188230da444d23-14-24-196-23.serveousercontent.com'

// 局域网兜底：手机与电脑同一 WiFi 时可用
const LAN_HOST = '192.168.137.1'

function stripSlash(u) {
  return String(u || '').replace(/\/+$/, '')
}

function resolveBase() {
  // ① 小程序 / App：优先公网地址
  // #ifdef MP-WEIXIN || APP-PLUS
  if (PUBLIC_BASE) return stripSlash(PUBLIC_BASE)
  return 'http://' + LAN_HOST + ':13000'
  // #endif

  // ② H5：跟随页面域名；公网地址可用时优先
  // #ifndef MP-WEIXIN || APP-PLUS
  if (PUBLIC_BASE) return stripSlash(PUBLIC_BASE)
  try {
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
      const h = window.location.hostname
      if (h && h !== 'localhost' && h !== '127.0.0.1') return 'http://' + h + ':13000'
    }
  } catch (e) { /* ignore */ }
  return 'http://127.0.0.1:13000'
  // #endif
}

export const BASE_URL = resolveBase()

/**
 * 评级字典（v2）。`tier` 是「吃到的东西相对这家店的平均水平如何」，
 * 不是「好不好吃」的绝对分。key 已写进数据库
 * `meal_evaluations.tier` 里，改 key 会让历史记录成孤儿）。
 * 后端 `evaluate.js` 的 `TIER_RULES` 已同步改为 v2，两边必须一致。
 */
export const TIER_LABEL = { hang: '很棒', top: '不错', elite: '一般', npc: '偏多', lame: '偏少' }
export const TIER_COLOR = { hang: '#c0392f', top: '#b07400', elite: '#2563a8', npc: '#6b7280', lame: '#5b6470' }
export const STATUS_LABEL = { pending: '待上架', on_sale: '在售', off_sale: '已下架' }
export const PREF_LABEL = { like: '喜欢', dislike: '不喜欢', avoid: '忌口', allergy: '过敏' }

/**
 * 给「用户自己上传的照片」拼图片地址（审计 B3）。
 *
 * 后端 /uploads/<文件名> 现在分两类：
 *   · 菜单菜品图 —— 公开，任何人（含未登录）都能看；
 *   · 用户上传的账单/菜品照片 —— 必须登录，且只能是上传者本人或管理员。
 * 小程序的 <image src> 没有 header，带不了 Authorization，所以后端额外接受
 * 查询参数 `?t=<token>`。**只对用户上传的照片用它**，菜单图不用，
 * 免得把 token 扩散到会被缓存/分享的图片地址里。
 */
export function authImgUrl(filePath) {
  if (!filePath) return ''
  const t = typeof uni !== 'undefined' && uni.getStorageSync ? uni.getStorageSync('token') : ''
  if (!t) return BASE_URL + filePath
  const sep = filePath.indexOf('?') >= 0 ? '&' : '?'
  return BASE_URL + filePath + sep + 't=' + encodeURIComponent(t)
}
