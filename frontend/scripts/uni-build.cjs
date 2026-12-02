#!/usr/bin/env node
/**
 * 跨平台 uni-app 构建入口。
 *
 * 为什么不用 `uni build -p mp-weixin` 直接跑：
 *   1. uni-cli-shared 在纯 CLI 模式下默认把 UNI_INPUT_DIR 当成 <cwd>/src，
 *      而 HBuilderX 项目的源码就在 frontend/ 根目录（pages.json、manifest.json
 *      都在根上），不设 UNI_INPUT_DIR 会报
 *      ENOENT: open '.../src/manifest.json'。
 *   2. Windows 上从 cmd/PowerShell 传中文路径给 node 会被按 GBK 解码成乱码，
 *      由 node 自己算路径就没有这个问题。
 *   3. Windows 上 `FOO=bar node ...` 这种内联环境变量语法不生效，
 *      所以要一个 node 脚本来设，避免依赖 cross-env。
 *
 * 用法：
 *   node scripts/uni-build.cjs mp-weixin     # 构建微信小程序
 *   node scripts/uni-build.cjs h5            # 构建 H5
 *   node scripts/uni-build.cjs app           # 构建 App
 *   node scripts/uni-build.cjs mp-weixin --watch
 *
 * 产物默认落在 frontend/unpackage/dist/build/<platform>/，
 * 与 HBuilderX 的约定一致。
 */
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const platform = process.argv[2] || 'mp-weixin'
const extra = process.argv.slice(3)

const root = path.resolve(__dirname, '..') // frontend/
const outDir = path.join(root, 'unpackage', 'dist', 'build', platform)

process.env.UNI_INPUT_DIR = root
process.env.UNI_OUTPUT_DIR = outDir
process.env.UNI_PLATFORM = platform
process.env.NODE_ENV = 'production'

// vite-plugin-uni 的 CLI 是 CJS 入口，直接用 node 跑它最稳
const cli = require.resolve('@dcloudio/vite-plugin-uni/bin/uni.js', { paths: [root] })

const args = [cli, 'build', '-p', platform, ...extra]
console.log('[uni-build] platform =', platform)
console.log('[uni-build] input    =', root)
console.log('[uni-build] output   =', outDir)

const res = spawnSync(process.execPath, args, {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})

if (res.status !== 0) {
  process.exit(res.status || 1)
}

// 小程序产物要剪枝（uni-app 会把整个 static/ 原样拷进去，品牌素材撑爆主包）
if (platform === 'mp-weixin') {
  const prune = path.join(__dirname, 'prune-mp.cjs')
  const p = spawnSync(process.execPath, [prune, outDir], { stdio: 'inherit', cwd: root })
  if (p.status !== 0) process.exit(p.status || 1)
}
