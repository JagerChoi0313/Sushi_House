// 本地 H5 预览启动器（vite JS API 版）。
//
// 存在的理由：从 PowerShell / cmd 传中文路径给 node 会被按 GBK 解码成乱码
// （D:\ai\工作区 → D:\ai\宸ヤ綔鍖猴級，导致 uni 找不到 manifest.json。
// 这里路径全部由 node 自己按 UTF-8 解析，绕开 shell 的编码问题。
//
// 用法：node _hxdev.mjs [port]
// 默认端口 5199，可用环境变量 PORT 或第一个参数覆盖。
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))
const port = Number(process.argv[2] || process.env.PORT || 5199)

process.env.UNI_PLATFORM = 'h5'
process.env.UNI_INPUT_DIR = dir
process.env.UNI_OUTPUT_DIR = dir + '/unpackage/dist/dev/h5'
process.env.NODE_ENV = 'development'

const server = await createServer({
  configFile: dir + '/vite.config.js',
  root: dir,
  server: {
    port,
    host: '0.0.0.0',
    strictPort: true,
    // common/config.js 里 H5 的 BASE_URL 是空串（同源），后端在 13000。
    // 纯 vite dev server 没有反代，/api 会被 vite 当静态资源 404。
    // 这里补上，和 _serve.mjs 的反代行为保持一致。
    proxy: {
      '/api': { target: 'http://127.0.0.1:13000', changeOrigin: true },
      '/uploads': { target: 'http://127.0.0.1:13000', changeOrigin: true },
      '/worldimg': { target: 'http://127.0.0.1:13000', changeOrigin: true },
    },
  },
})
await server.listen()
server.printUrls()
