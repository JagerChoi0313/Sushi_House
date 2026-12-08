<template>
  <view class="login-wrap" :class="{ 'no-anim': noAnim }">
    <!-- 语言开关：登录前也要能切。之前只有首页有，用户扫码进来第一屏就是登录页，
         看到中文界面却找不到切换入口，会以为整站不支持英文。 -->
    <view class="row top-bar">
      <lang-switch />
    </view>

    <view class="brand anim-card">
      <text class="brand-title">{{ t('🍣 寿司管家点餐测评') }}</text>
      <text class="brand-sub">{{ t('优化预算 · 判断口味 · 以最低成本得到良好体验') }}</text>
    </view>

    <view class="card anim-card login-card">
      <view class="tabs">
        <view :class="['tab', mode === 'login' ? 'active' : '']" @tap="mode = 'login'" aria-role="button">{{ t('登录') }}</view>
        <view :class="['tab', mode === 'register' ? 'active' : '']" @tap="mode = 'register'" aria-role="button">{{ t('注册') }}</view>
      </view>

      <view class="field">
        <text class="label">{{ t('用户名') }}</text>
        <input class="input" v-model="form.username" :placeholder="t('3-20 位字母/数字/下划线')" />
      </view>
      <view class="field">
        <text class="label">{{ t('密码') }}</text>
        <input class="input" v-model="form.password" type="password" :placeholder="t('至少 6 位')" />
      </view>
      <view class="field" v-if="mode === 'register'">
        <text class="label">{{ t('昵称') }}</text>
        <input class="input" v-model="form.nickname" :placeholder="t('选填')" />
      </view>

      <button class="btn btn-primary" :disabled="loading" @tap="submit">
        {{ loading ? t('请稍候…') : mode === 'login' ? t('登录') : t('注册并登录') }}
      </button>

      <view class="hint">
        <text class="muted">{{ t('演示账号：demo / demo123 管理员：admin / admin123') }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../common/api.js'
import { t, useLocale } from '../../common/i18n.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('登录 / 注册')

// 动效开关（与首页/我的同一份 storage）：关掉后 .no-anim 让全站 anim-* 失效
const noAnim = ref(false)
try {
  noAnim.value = uni.getStorageSync('noAnim') === true
} catch {
  noAnim.value = false
}

const mode = ref('login')
const form = ref({ username: '', password: '', nickname: '' })
const loading = ref(false)

async function submit() {
  const username = (form.value.username || '').trim()
  const password = form.value.password || ''
  if (!username || !password) return uni.showToast({ title: t('请填写账号密码'), icon: 'none' })
  if (mode.value === 'register' && password.length < 6)
    return uni.showToast({ title: t('密码至少 6 位'), icon: 'none' })

  loading.value = true
  try {
    const data =
      mode.value === 'login'
        ? await api.post('/api/auth/login', { username, password })
        : await api.post('/api/auth/register', {
            username,
            password,
            nickname: (form.value.nickname || '').trim() || username,
          })
    uni.setStorageSync('token', data.token)
    uni.setStorageSync('user', data.user)
    uni.showToast({ title: t('欢迎回来'), icon: 'success' })
    setTimeout(() => uni.reLaunch({ url: '/pages/index/index' }), 300)
  } catch (e) {
    uni.showToast({ title: e.message || t('操作失败'), icon: 'none' })
  } finally {
    loading.value = false
  }
}

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('Sushi Mate —— 每一口都算数，每一单有惊喜'),
  path: '/pages/login/login',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('Sushi Mate —— 每一口都算数，每一单有惊喜'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
.login-wrap { min-height: 100vh; padding: 120rpx 48rpx 48rpx; box-sizing: border-box; }
/* 语言开关靠右，压在标题上方，不干扰居中排版 */
.top-bar { justify-content: flex-end; margin-bottom: 24rpx; }
.brand { text-align: center; margin-bottom: 60rpx; }
.brand-title { display: block; font-size: 44rpx; font-weight: 700; color: #1f2329; }
.brand-sub { display: block; margin-top: 16rpx; font-size: 24rpx; color: #6b7280; }
/* 品牌块比卡片先到：卡片晚 80ms 出现，形成「标题先落、表单跟上」的层次 */
.login-card { animation-delay: .08s; }
.tabs { display: flex; margin-bottom: 30rpx; background: #f1f2f5; border-radius: 14rpx; padding: 6rpx; }
.tab { flex: 1; text-align: center; padding: 18rpx 0; border-radius: 12rpx; font-size: 28rpx; color: #5b6470; }
.tab.active { background: #ffffff; color: #2d6ef7; font-weight: 600; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.06); }
.field { margin-bottom: 24rpx; }
.label { display: block; font-size: 24rpx; color: #5b6470; margin-bottom: 10rpx; }
.hint { margin-top: 22rpx; text-align: center; }
.btn { width: 100%; margin-top: 12rpx; }
</style>
