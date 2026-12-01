/**
 * 小程序包瘦身：删掉 mp-weixin 产物里没被引用的品牌素材。
 *
 * 背景：uni-app 会把整个 static/ 目录原样拷进小程序包，而 static/brand
 * 里有 40 多个尺寸的图标、lockup、overview、分享卡源文件 —— 这些只服务
 * H5 / App 的图标和宣传物料，小程序里用不到，却把主包撑到 1.69 MB，
 * 超过微信 1.5 MB 的主包限制。
 *
 * 小程序真正需要的只有 share-card.jpg（onShareAppMessage 的 imageUrl），
 * tabBar 图标在 static/tabbar/，不受影响。
 *
 * 用法：
 *   node scripts/prune-mp.cjs                 # 默认清 dist/build/mp-weixin
 *   node scripts/prune-mp.cjs <outputDir>     # 指定产物目录
 */
const fs = require('node:fs')
const path = require('node:path')

const outDir = process.argv[2] || path.join(__dirname, '..', 'dist', 'build', 'mp-weixin')
const brandDir = path.join(outDir, 'static', 'brand')

// 小程序运行时会用到的品牌文件，其余全部删除
const KEEP = new Set(['share-card.jpg'])

function main() {
  if (!fs.existsSync(outDir)) {
    console.error('产物目录不存在:', outDir)
    process.exit(1)
  }
  if (!fs.existsSync(brandDir)) {
    console.log('没有 static/brand，跳过')
    return
  }

  let removed = 0
  let bytes = 0
  for (const name of fs.readdirSync(brandDir)) {
    if (KEEP.has(name)) continue
    const p = path.join(brandDir, name)
    const st = fs.statSync(p)
    if (!st.isFile()) continue
    bytes += st.size
    fs.unlinkSync(p)
    removed++
  }

  const total = dirSize(outDir)
  console.log(
    '删除 %d 个未引用素材，省下 %s KB；产物现在 %s KB',
    removed,
    (bytes / 1024).toFixed(1),
    (total / 1024).toFixed(1)
  )
}

function dirSize(dir) {
  let sum = 0
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) sum += dirSize(p)
    else sum += fs.statSync(p).size
  }
  return sum
}

main()
