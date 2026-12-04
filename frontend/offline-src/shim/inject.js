// esbuild inject：给后端源码补上它假定存在的全局。
//   Buffer —— auth.js / util.js / routes.js 里都有 Buffer.from / Buffer.byteLength
//   process —— routes.js 里没有，但 db.js 有 process.env.SUSHI_DB 之类；
//              shim 版的 db.js 不走这条路，这里给个最小壳防止打包期报错。
export { Buffer } from 'buffer'

export const process = {
  env: { NODE_ENV: 'production' },
  platform: 'browser',
  browser: true,
  version: '',
  versions: { node: '22.5.0' },
  nextTick: (fn, ...args) => Promise.resolve().then(() => fn(...args)),
  cwd: () => '/',
}
