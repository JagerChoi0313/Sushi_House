<template>
  <view class="login-wrap" :class="{ 'no-anim': noAnim }">
    <!-- 深蓝品牌区：与导航栏同色连成一片 -->
    <view class="lk-hero login-hero">
      <!-- 语言开关：登录前也要能切。之前只有首页有，用户扫码进来第一屏就是登录页，
           看到中文界面却找不到切换入口，会以为整站不支持英文。 -->
      <view class="row top-bar">
        <lang-switch dark />
      </view>

      <view class="brand anim-card">
        <view class="brand-mark">🍣</view>
        <text class="brand-title">{{ t('寿司管家点餐测评') }}</text>
        <text class="brand-sub">{{ t('优化预算 · 判断口味 · 以最低成本得到良好体验') }}</text>
      </view>
    </view>

    <view class="lk-sheet login-sheet">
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
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../common/api.js'
import { errMsg } from '../../common/util.js'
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
    uni.showToast({ title: errMsg(e), icon: 'none' })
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
.login-wrap { min-height: 100vh; background: #f1f3f8; }
.login-hero { padding: 28rpx 48rpx 108rpx; }
/* 语言开关靠右，压在标题上方，不干扰居中排版 */
.top-bar { justify-content: flex-end; }
.brand { text-align: center; margin-top: 40rpx; }
/* 金色圆形品牌标，替代原来标题前那个裸 emoji */
.brand-mark {
  width: 128rpx; height: 128rpx; margin: 0 auto 26rpx;
  border-radius: 40rpx;
  background: linear-gradient(135deg, #f7d58b, #e0a93b);
  display: flex; align-items: center; justify-content: center;
  font-size: 64rpx;
  box-shadow: 0 12rpx 30rpx rgba(224, 169, 59, 0.34);
}
.brand-title { display: block; font-size: 46rpx; font-weight: 800; color: #ffffff; letter-spacing: 2rpx; }
.brand-sub { display: block; margin-top: 16rpx; font-size: 24rpx; color: rgba(255, 255, 255, 0.74); }
.login-sheet { padding: 36rpx 32rpx 48rpx; }
/* 品牌块比卡片先到：卡片晚 80ms 出现，形成「标题先落、表单跟上」的层次 */
.login-card { animation-delay: .08s; padding: 34rpx 30rpx; }
.tabs { display: flex; margin-bottom: 34rpx; background: #eef1f7; border-radius: 999rpx; padding: 6rpx; }
.tab { flex: 1; text-align: center; padding: 18rpx 0; border-radius: 999rpx; font-size: 28rpx; color: #55607a; }
.tab.active { background: #ffffff; color: #1b3fa0; font-weight: 700; box-shadow: 0 4rpx 12rpx rgba(18,40,107,0.10); }
.field { margin-bottom: 26rpx; }
.label { display: block; font-size: 24rpx; color: #55607a; margin-bottom: 12rpx; }
.hint { margin-top: 24rpx; text-align: center; }
.btn { width: 100%; margin-top: 16rpx; }
</style>
