import { defineConfig } from 'vite'
import uniModule from '@dcloudio/vite-plugin-uni'

// @dcloudio/vite-plugin-uni 是 CJS 包，在本项目（"type": "module"）里
// 用 ESM 默认导入拿到的是 { default: fn } 的包装，直接调用会报
// "uni is not a function"。这里两种形态都兼容一下。
const uni = typeof uniModule === 'function' ? uniModule : uniModule.default

const PLATFORM = process.env.UNI_PLATFORM || 'h5'

/**
 * H5 专用补丁：`resolve.alias: vue -> @dcloudio/uni-h5-vue`。
 * uni-cli-shared 只在 isInHBuilderX() 为真时才做这个映射
 * （uni-cli-shared/dist/hbx/alias.js）。纯 CLI 下 `vue` 会解析到官方
 * vue.runtime.esm-bundler，而 @dcloudio/uni-h5 要 import 的 `injectHook`
 * 只有 uni-h5-vue 才有 → "does not provide an export named 'injectHook'"。
 * 小程序 / App 平台不能加这个 alias，否则 vue 会被换成 H5 实现。
 */
const h5Patch =
  PLATFORM === 'h5'
    ? {
        resolve: {
          alias: [{ find: /^vue$/, replacement: '@dcloudio/uni-h5-vue' }],
        },
        optimizeDeps: {
          exclude: ['@dcloudio/uni-h5', '@dcloudio/uni-h5-vue', '@dcloudio/uni-shared'],
        },
        // 本机 Windows 对 vite 的临时配置文件 watcher 报 EBUSY
        // （.vite.config.js.*.tmpdir 被占用），dev server 直接崩。关掉没有热更新，
        // 但页面能正常编译，预览验证够用。
        server: { watch: null },
      }
    : {}

/**
 * @type {import('vite').UserConfig}
 */
export default defineConfig({
  plugins: [uni()],
  ...h5Patch,
})
