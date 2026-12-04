import { BASE_URL } from './config.js'
import { t } from './i18n.js'
import { loadOffline } from './offline.js'

// 后端没起来时，页面会安静地显示「0 道 / 0/0 图鉴 / 没有找到菜品」，
// 看着像功能坏了，其实是连不上服务。这里做一次统一提示，5 秒内只提醒一次，
// 免得一个页面上四五个请求同时失败就弹四五个 toast。
let lastOfflineTip = 0
function tipOffline() {
  const now = Date.now()
  if (now - lastOfflineTip < 5000) return
  lastOfflineTip = now
  uni.showToast({
    title: t('连不上后端，请先启动服务'),
    icon: 'none',
    duration: 2500,
  })
}

/**
 * 离线优先：H5 上如果 assets/offline-api.js 加载成功，所有 /api 请求都直接
 * 在浏览器里跑后端源码（sql.js + IndexedDB），一个网络包都不发。
 * 加载失败（比如小程序、或没打离线包）就照旧走 uni.request。
 */
async function tryOffline(path, method, data, token) {
  if (typeof path !== 'string' || path.indexOf('/api/') !== 0) return null
  const m = await loadOffline()
  if (!m) return null
  try {
    const r = await m.offlineFetch(method, path, data, token || null)
    return r
  } catch (e) {
    return null
  }
}

export function request(path, { method = 'GET', data, auth = true } = {}) {
  const token = uni.getStorageSync('token')
  return tryOffline(path, method, data, auth ? token : null).then((offline) => {
    if (offline) {
      const body = offline.body
      if (body && body.code === 0) return body.data
      if (offline.status === 401) {
        uni.removeStorageSync('token')
        uni.reLaunch({ url: '/pages/login/login' })
        throw new Error((body && body.message) || t('登录已过期'))
      }
      throw new Error((body && body.message) || t('请求失败 {n}', { n: offline.status }))
    }
    return requestNetwork(path, { method, data, token, auth })
  })
}

function requestNetwork(path, { method, data, token, auth }) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' }
    if (auth && token) header['Authorization'] = 'Bearer ' + token

    uni.request({
      url: BASE_URL + path,
      method,
      data,
      header,
      success: (res) => {
        const body = res.data
        if (body && body.code === 0) {
          resolve(body.data)
        } else if (res.statusCode === 401) {
          uni.removeStorageSync('token')
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error(body && body.message ? body.message : t('登录已过期')))
        } else {
          reject(new Error((body && body.message) || t('请求失败 {n}', { n: res.statusCode })))
        }
      },
      fail: (err) => {
        // errMsg 形如 "request:fail" 或 "request:fail timeout"，都表示没连上
        tipOffline()
        reject(new Error(t('连不上后端，请确认服务已启动（{m}）', { m: err.errMsg || t('网络异常') })))
      },
    })
  })
}

export const api = {
  get: (path, opts = {}) => request(path, { ...opts, method: 'GET' }),
  post: (path, data) => request(path, { method: 'POST', data }),
  put: (path, data) => request(path, { method: 'PUT', data }),
  del: (path) => request(path, { method: 'DELETE' }),
}

/**
 * 读取图片为 base64。
 * 小程序 / App 走 FileSystemManager；H5 上 uni.chooseImage 给的是 blob: URL，
 * 直接 fetch 回来再转 base64（离线包里这条路径必须能用，否则账单照片传不了）。
 */
export function fileToBase64(filePath) {
  return new Promise((resolve, reject) => {
    const fs = uni.getFileSystemManager && uni.getFileSystemManager()
    if (fs) {
      fs.readFile({
        filePath,
        encoding: 'base64',
        success: (r) => resolve(r.data),
        fail: (e) => reject(new Error((e && e.errMsg) || t('读取图片失败'))),
      })
      return
    }
    // H5
    fetch(filePath)
      .then((r) => r.blob())
      .then(
        (blob) =>
          new Promise((res, rej) => {
            const reader = new FileReader()
            reader.onload = () => {
              const s = String(reader.result || '')
              res(s.indexOf(',') >= 0 ? s.slice(s.indexOf(',') + 1) : s)
            }
            reader.onerror = () => rej(new Error(t('读取图片失败')))
            reader.readAsDataURL(blob)
          })
      )
      .then(resolve)
      .catch((e) => reject(new Error((e && e.message) || t('读取图片失败'))))
  })
}

/** 上传图片，返回 { id, path, type } */
export async function uploadImage(type, filePath) {
  const dataBase64 = await fileToBase64(filePath)
  return request('/api/uploads', { method: 'POST', data: { type, dataBase64 } })
}
