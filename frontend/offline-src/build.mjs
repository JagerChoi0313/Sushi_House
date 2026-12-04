// 把后端源码打成一个浏览器能跑的 bundle。
//
// 后端那 2000 多行（routes / recommend / evaluate / allergens / auth / util）
// 全是纯 JS + SQL，唯一的平台依赖是 node:path、node:fs、node:crypto、
// node:url、node:sqlite。这里把这五个换成 offline-src/shim 里的实现，
// 其余原样打包 —— 不改后端一行代码，行为与线上完全一致。
import * as esbuild from 'esbuild'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

const HERE = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND = path.resolve(HERE, '..')
const BACKEND_SRC = path.resolve(FRONTEND, '..', 'backend', 'src')
const OUT = path.resolve(FRONTEND, 'unpackage', 'dist', 'build', 'h5', 'assets')

const shim = (name) => path.join(HERE, 'shim', name)
const BUFFER_PATH = require.resolve('buffer/')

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

const aliasPlugin = {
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
}

const result = await esbuild.build({
  entryPoints: [path.join(HERE, 'index.js')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  outfile: path.join(OUT, 'offline-api.js'),
  plugins: [aliasPlugin],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  inject: [path.join(HERE, 'shim', 'inject.js')],
  minify: true,
  sourcemap: false,
  legalComments: 'none',
  logLevel: 'info',
})

console.log('errors', result.errors.length, 'warnings', result.warnings.length)
const st = fs.statSync(path.join(OUT, 'offline-api.js'))
console.log('offline-api.js size', st.size)
