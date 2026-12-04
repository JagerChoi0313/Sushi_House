// 离线运行时入口（被 common/api.js 调用）。
//
// 只有在 H5 环境、并且 assets/offline-api.js 加载成功时才启用离线模式；
// 小程序 / App 走原来的 uni.request，行为完全不变。
let modPromise = null
let ready = false

function assetUrl(rel) {
  const base = document.baseURI || location.href
  return new URL(rel, base).href
}

/** 懒加载离线模块；不可用时返回 null（调用方回落网络请求） */
export function loadOffline() {
  if (modPromise) return modPromise
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    modPromise = Promise.resolve(null)
    return modPromise
  }
  modPromise = import(/* @vite-ignore */ assetUrl('assets/offline-api.js'))
    .then((m) => {
      ready = true
      return m
    })
    .catch(() => null)
  return modPromise
}

export function isOfflineReady() {
  return ready
}

/** 打开离线库（幂等）。页面启动时调一次即可。 */
export async function warmUpOffline() {
  const m = await loadOffline()
  if (!m) return false
  try {
    await m.openOfflineDb()
    return true
  } catch (e) {
    ready = false
    return false
  }
}
