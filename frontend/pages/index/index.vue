<template>
  <view class="lk-page" :class="{ 'no-anim': noAnim }">
    <!-- ① 顶部全幅轮播 banner：文案在左、产品在右（生成图已镜像过），
         底部用白色波浪接到下面的会员条。 -->
    <view class="hero-wrap">
      <swiper
        class="hero-swiper"
        :autoplay="true"
        :interval="4200"
        :duration="420"
        :circular="true"
        :indicator-dots="true"
        indicator-color="rgba(18,40,107,.22)"
        indicator-active-color="#1b3fa0"
      >
        <swiper-item v-for="(s, i) in slides" :key="i">
          <view class="slide" @tap="s.tap && s.tap()" aria-role="button">
            <image class="slide-img" :src="s.img" mode="aspectFill" />
            <view class="slide-body">
              <view class="slide-chip"><text>{{ t(s.chip) }}</text></view>
              <text class="slide-title">{{ t(s.title) }}</text>
              <text class="slide-sub">{{ t(s.sub) }}</text>
              <view class="slide-cta"><text>{{ t(s.cta) }}</text></view>
            </view>
          </view>
        </swiper-item>
      </swiper>
      <view class="hero-wave"></view>
    </view>

    <view class="lk-sheet">
      <!-- ② 深色会员条：头像 + 问候 + 金色等级 -->
      <view class="member anim-card" @tap="switchTab('/pages/profile/profile')" aria-role="button">
        <view class="member-avatar">{{ avatarChar }}</view>
        <view class="flex1">
          <text class="member-hello">{{ t('Hey，{name}，来跟寿司打个招呼！', { name: user.nickname || user.username || t('食客') }) }}</text>
          <view class="member-progress">
            <view class="member-bar" :style="{ width: progressPct + '%' }"></view>
          </view>
        </view>
        <view class="member-lv"><text>{{ lvText }}</text></view>
      </view>

      <!-- ③ 金刚区：上 3 下 4，图标 + 粗体标题 + 灰色副标 -->
      <view class="card kingkong anim-card">
        <view class="kk-row kk-row-3">
          <view
            v-for="k in kings3"
            :key="k.title"
            class="kk"
            @tap="k.tap()"
            aria-role="button"
          >
            <text class="kk-ico">{{ k.ico }}</text>
            <text class="kk-title">{{ t(k.title) }}</text>
            <text class="kk-sub">{{ t(k.sub) }}</text>
          </view>
        </view>
        <view class="kk-row kk-row-4">
          <view
            v-for="k in kings4"
            :key="k.title"
            class="kk"
            @tap="k.tap()"
            aria-role="button"
          >
            <view class="kk-ico-wrap">
              <text class="kk-ico">{{ k.ico }}</text>
              <text v-if="k.badge" class="kk-badge">{{ t(k.badge) }}</text>
            </view>
            <text class="kk-title">{{ t(k.title) }}</text>
            <text class="kk-sub">{{ t(k.sub) }}</text>
          </view>
        </view>
      </view>

      <!-- ④ 统计卡：三个数字 + 图鉴进度条 -->
      <view class="card anim-card">
        <view class="row between">
          <view class="stat">
            <text class="stat-num">{{ stats.mealCount }}</text>
            <text class="muted">{{ t('已确认用餐') }}</text>
          </view>
          <view class="stat">
            <text class="stat-num">{{ stats.unlocked }}/{{ enc.total }}</text>
            <text class="muted">{{ t('图鉴解锁') }}</text>
          </view>
          <view class="stat">
            <text class="stat-num">{{ stats.badgeCount }}/{{ stats.badgeTotal }}</text>
            <text class="muted">{{ t('获得勋章') }}</text>
          </view>
        </view>
        <view class="progress">
          <view class="progress-bar" :style="{ width: progressPct + '%' }"></view>
        </view>
      </view>

      <!-- ⑤ 错位双列卡：左一张大卡，右两张小卡 -->
      <view class="duo">
        <view class="duo-big anim-card" @tap="go('/pages/plan/plan')" aria-role="button">
          <text class="duo-chip">{{ t('预算挑战') }}</text>
          <text class="duo-title">{{ t('¥80 吃出') }}</text>
          <text class="duo-title2">{{ t('一整桌') }}</text>
          <view class="duo-cta"><text>{{ t('立即搭配') }}</text></view>
        </view>
        <view class="duo-col">
          <view class="duo-small anim-card" @tap="go('/pages/record/record')" aria-role="button">
            <text class="duo-small-title">{{ t('拍张照') }}</text>
            <text class="duo-small-title2">{{ t('自动记账') }}</text>
            <text class="duo-small-go">{{ t('去记录 ›') }}</text>
          </view>
          <view class="duo-small duo-small-gold anim-card" @tap="switchTab('/pages/world/world')" aria-role="button">
            <text class="duo-small-title">{{ t('七地区') }}</text>
            <text class="duo-small-title2">{{ t('1525 道比价') }}</text>
            <text class="duo-small-go">{{ t('去看看 ›') }}</text>
          </view>
        </view>      </view>

      <!-- ⑥ 人气推荐：横向商品卡 -->
      <view class="card anim-card">
        <view class="row between">
          <text class="section-title">{{ t('人气推荐') }}</text>
          <text class="more-link" @tap="switchTab('/pages/menu/menu')" aria-role="button">{{ t('全部 ›') }}</text>
        </view>
        <scroll-view class="pop-scroll" scroll-x :show-scrollbar="false">
          <view class="pop-list">
            <view
              v-for="d in popular"
              :key="d.id"
              class="pop-item"
              @tap="switchTab('/pages/menu/menu')"
              aria-role="button"
            >
              <image class="pop-img" :src="BASE_URL + d.image" mode="aspectFill" />
              <text class="pop-name">{{ d.name }}</text>
              <view class="row">
                <text class="pop-price">¥{{ d.price }}</text>
                <text v-if="d.calories" class="pop-kcal">{{ d.calories }} kcal</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- ⑦ 最近用餐 -->
      <view class="card">
        <view class="row between">
          <text class="section-title">{{ t('最近用餐') }}</text>
          <text class="more-link" @tap="go('/pages/history/history')" aria-role="button">{{ t('全部 ›') }}</text>
        </view>
        <view v-if="!meals.length" class="empty">{{ t('还没有记录，去记一顿吧') }}</view>
        <view class="anim-list">
          <view v-for="m in meals" :key="m.id" class="meal-row" @tap="go('/pages/mealDetail/mealDetail?id=' + m.id)" aria-role="button">
            <view class="flex1">
              <text class="meal-date">{{ fmtDate(m.eaten_at) }}</text>
              <text class="muted">{{ t('{n} 道菜 · 实付 ¥{x}', { n: m.item_count, x: m.actual_paid == null ? '—' : m.actual_paid }) }}</text>
            </view>
            <text v-if="m.status === 'void'" class="pill void">{{ t('已作废') }}</text>
            <!-- 审计 B4：关掉评级后不能退回「草稿」—— 已确认就是已确认，只是不给档位 -->
            <view v-else-if="m.status === 'confirmed' && m.tier && showTier" class="pill" :style="{ background: tierBg(m.tier), color: tierFg(m.tier) }">
              {{ t('{t} · {n} 分', { t: tierLabel(m.tier), n: m.score }) }}
            </view>
            <text v-else-if="m.status === 'confirmed'" class="muted">{{ t('已确认') }}</text>
            <text v-else class="muted">{{ t('草稿') }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
// 审计 B7：动效开关。系统「减弱动态效果」由 CSS 的 prefers-reduced-motion 兜住，
// 这里再给一个应用内开关 —— 有些人不改系统设置，但确实会被闪动影响。
const noAnim = ref(false)
function syncNoAnim() {
  try {
    noAnim.value = uni.getStorageSync('noAnim') === true
  } catch {
    noAnim.value = false
  }
}
syncNoAnim()

import { onShow } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { BASE_URL, TIER_COLOR, TIER_LABEL } from '../../common/config.js'
import { fmtDate } from '../../common/util.js'
import { showTier, syncShowTier } from '../../common/uiPrefs.js'
import { t, useLocale, locale, setLocale } from '../../common/i18n.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('寿司管家点餐测评')

syncShowTier()

const user = ref({})
const stats = ref({ mealCount: 0, unlocked: 0, badgeCount: 0, badgeTotal: 0 })
const enc = ref({ total: 0, unlocked: 0 })
const meals = ref([])
const popular = ref([])

const progressPct = computed(() => {
  const base = enc.value.total || 1
  return Math.round((enc.value.unlocked / base) * 100)
})

// 头像取昵称首字；英文昵称取首字母大写，中文取第一个字
const avatarChar = computed(() => {
  const n = user.value.nickname || user.value.username || ''
  return n ? n.trim()[0].toUpperCase() : 'S'
})

// 会员等级：按已确认用餐数算，和「我的」页的勋章体系解耦，只做展示
const LV_NAMES = ['寿司新人', '握寿司学徒', '刺身达人', '金枪鱼猎手', '寿司管家']

const lv = computed(() => {
  const n = stats.value.mealCount || 0
  return n >= 20 ? 4 : n >= 10 ? 3 : n >= 5 ? 2 : n >= 1 ? 1 : 0
})
const lvText = computed(() => 'Lv' + (lv.value + 1) + ' ' + t(LV_NAMES[lv.value]))

function go(url) { uni.navigateTo({ url }) }
function switchTab(url) { uni.switchTab({ url }) }

// 轮播：三张生成图（食物在右、文案留白在左），文案压在左侧
const slides = [
  {
    img: '/static/banner/hero-sushi.jpg',
    chip: 'Sushi Mate · 圣诞季',
    title: '点寿司 得限定徽章',
    sub: '解锁 12 道新菜，勋章同步到账',
    cta: '立即解锁 ›',
    tap: () => uni.switchTab({ url: '/pages/encyclopedia/encyclopedia' }),
  },
  {
    img: '/static/banner/hero-ramen.jpg',
    chip: '暖冬新品',
    title: '一碗拉面 暖到心底',
    sub: '七地区 1525 道菜，比价再下单',
    cta: '去看看 ›',
    tap: () => uni.switchTab({ url: '/pages/menu/menu' }),
  },
  {
    img: '/static/banner/hero-curry.jpg',
    chip: '拍照记账',
    title: '拍张照 自动记好账',
    sub: 'OCR 识别菜品，预算一目了然',
    cta: '去记录 ›',
    tap: () => uni.navigateTo({ url: '/pages/record/record' }),
  },
]

const kings3 = [
  { ico: '🍱', title: '餐前推荐', sub: '按预算搭一桌', tap: () => go('/pages/plan/plan') },
  { ico: '🌏', title: '世界菜单', sub: '七地区比价', tap: () => switchTab('/pages/world/world') },
  { ico: '📷', title: '餐后记录', sub: '拍照自动记账', tap: () => go('/pages/record/record') },
]
const kings4 = [
  { ico: '📜', title: '用餐历史', sub: '回看评级', tap: () => go('/pages/history/history') },
  { ico: '🏅', title: '图鉴勋章', sub: '解锁寿司', tap: () => switchTab('/pages/encyclopedia/encyclopedia') },
  { ico: '🍣', title: '菜单浏览', sub: '191 道在售', tap: () => switchTab('/pages/menu/menu') },
  { ico: '🎯', title: '我的口味', sub: '忌口与偏好', tap: () => switchTab('/pages/profile/profile') },
]

function tierLabel(k) { return t(TIER_LABEL[k] || k) }
function tierBg(t) { return (TIER_COLOR[t] || '#6b7488') + '1a' }
function tierFg(t) { return TIER_COLOR[t] || '#6b7488' }

// 首页右上角的语言开关：点一下在中 / 英之间来回切。
// 只写 storage 并触发 t() 重渲染，不发请求；标题与 tabBar 由 useLocale 的 onShow 兜住。
function switchLang() {
  const next = locale.value === 'zh' ? 'en' : 'zh'
  setLocale(next)
  uni.showToast({ title: next === 'en' ? 'Switched to English' : '已切回中文', icon: 'none' })
}

async function load() {
  try {
    const p = await api.get('/api/user/profile')
    user.value = p.user || {}
    stats.value = { ...stats.value, ...p.stats }
    uni.setStorageSync('user', p.user)
    const [b, e, h, d] = await Promise.all([
      api.get('/api/badges'),
      api.get('/api/encyclopedia'),
      api.get('/api/meals'),
      // dedupe=1：库里 78 组同名重复（只有分类不同）不去重会在首页出现两次
      api.get('/api/dishes?dedupe=1&limit=8'),
    ])
    stats.value.badgeCount = b.ownedCount
    stats.value.badgeTotal = b.total
    enc.value = e.stats
    meals.value = (h.meals || []).slice(0, 3)
    popular.value = (d.dishes || []).slice(0, 8)
  } catch (e) {
    /* 未登录由 api 统一跳转 */
  }
}

onShow(() => load())

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('我把 ¥80 吃成了一整盘，你的预算能吃多少？'),
  path: '/pages/index/index',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('我把 ¥80 吃成了一整盘，你的预算能吃多少？'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
.lk-page { padding-bottom: 40rpx; }

/* ——— ① 轮播 banner ——— */
.hero-wrap { position: relative; }
.hero-swiper { width: 750rpx; height: 560rpx; }
.slide { position: relative; width: 750rpx; height: 560rpx; }
.slide-img { position: absolute; left: 0; top: 0; width: 750rpx; height: 560rpx; }
/* 文案压在左侧 56% 里，右侧留给产品图。
   食物图的浅蓝底和深蓝标题对比度够，但生成图的托盘边缘会伸到文案区，
   加一层从左到右的白色渐变垫底，保证标题永远读得清。 */
.slide::before {
  content: '';
  position: absolute; left: 0; top: 0; bottom: 0; width: 480rpx; z-index: 1;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.72) 62%, rgba(255, 255, 255, 0) 100%);
  pointer-events: none;
}
.slide-body {
  position: absolute; left: 40rpx; top: 0; bottom: 0; z-index: 2;
  width: 400rpx; display: flex; flex-direction: column; justify-content: center;
}
.slide-chip {
  align-self: flex-start;
  background: rgba(27, 63, 160, 0.92); color: #fff;
  border-radius: 999rpx; padding: 6rpx 20rpx;
  font-size: 20rpx; font-weight: 600; letter-spacing: 1rpx;
}
.slide-title {
  display: block; margin-top: 20rpx;
  font-size: 46rpx; font-weight: 900; line-height: 1.22; color: #12286b;
}
.slide-sub { display: block; margin-top: 12rpx; font-size: 24rpx; color: #55607a; }
.slide-cta {
  align-self: flex-start; margin-top: 30rpx;
  background: linear-gradient(135deg, #2448b0, #12286b); color: #fff;
  border-radius: 999rpx; padding: 14rpx 34rpx;
  font-size: 26rpx; font-weight: 700;
  box-shadow: 0 10rpx 24rpx rgba(27, 63, 160, 0.3);
}
/* 底部白色波浪，把 banner 接到下面的面板 */
.hero-wave {
  position: absolute; left: 0; right: 0; bottom: -1rpx;
  height: 60rpx; pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 750 60' preserveAspectRatio='none'%3E%3Cpath d='M0,34 Q94,2 187,34 T375,34 T562,34 T750,34 L750,60 L0,60 Z' fill='%23f1f3f8'/%3E%3C/svg%3E");
  background-size: 100% 100%;
}

.lk-sheet { padding: 8rpx 24rpx 32rpx; }

/* ——— ② 深色会员条 ——— */
.member {
  display: flex; align-items: center;
  background: #1a1a1c; border-radius: 30rpx;
  padding: 22rpx 26rpx; margin-bottom: 22rpx;
  box-shadow: 0 12rpx 30rpx rgba(0, 0, 0, 0.18);
}
.member-avatar {
  width: 76rpx; height: 76rpx; border-radius: 50%; flex-shrink: 0;
  margin-right: 22rpx;
  background: linear-gradient(135deg, #f7d58b, #e0a93b);
  color: #4a3208; font-size: 32rpx; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
}
.member-hello { display: block; font-size: 26rpx; color: #fff; font-weight: 600; }
.member-progress {
  height: 8rpx; background: rgba(255, 255, 255, 0.16);
  border-radius: 999rpx; margin-top: 12rpx; overflow: hidden;
}
.member-bar { height: 100%; background: linear-gradient(90deg, #f7d58b, #e0a93b); border-radius: 999rpx; }
.member-lv {
  flex-shrink: 0; margin-left: 20rpx;
  color: #f7d58b; font-size: 24rpx; font-weight: 700;
  border: 2rpx solid rgba(247, 213, 139, 0.4);
  border-radius: 999rpx; padding: 6rpx 20rpx;
}

/* ——— ③ 金刚区 ——— */
.kingkong { padding: 30rpx 10rpx 24rpx; }
.kk-row { display: flex; }
.kk-row-3 { margin-bottom: 26rpx; }
.kk { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; }
.kk-ico-wrap { position: relative; }
.kk-ico { font-size: 52rpx; line-height: 1.1; }
.kk-title { display: block; margin-top: 10rpx; font-size: 26rpx; font-weight: 700; color: #14213d; }
.kk-sub { display: block; margin-top: 4rpx; font-size: 20rpx; color: #6b7488; }
.kk-badge {
  position: absolute; left: 100%; top: -4rpx; margin-left: -14rpx;
  background: #e8590c; color: #fff;
  border-radius: 999rpx 999rpx 999rpx 2rpx;
  padding: 2rpx 10rpx; font-size: 18rpx; font-weight: 700; white-space: nowrap;
}

/* ——— ④ 统计 ——— */
.stat { flex: 1; text-align: center; }
.stat-num { display: block; font-size: 40rpx; font-weight: 800; color: #14213d; }
.progress { height: 14rpx; background: #eef1f7; border-radius: 999rpx; margin: 26rpx 0 0; overflow: hidden; }
.progress-bar { height: 100%; background: linear-gradient(90deg, #f2c14e, #1b3fa0); border-radius: 999rpx; }

/* ——— ⑤ 错位双列 ——— */
.duo { display: flex; gap: 20rpx; margin-bottom: 22rpx; }
.duo-big {
  flex: 1.25; border-radius: 30rpx; padding: 32rpx 28rpx;
  background: linear-gradient(150deg, #e6eeff 0%, #f6f8ff 100%);
  box-shadow: 0 10rpx 30rpx rgba(18, 40, 107, 0.07);
  display: flex; flex-direction: column;
}
.duo-chip {
  align-self: flex-start; background: #1b3fa0; color: #fff;
  border-radius: 999rpx; padding: 4rpx 18rpx; font-size: 20rpx; font-weight: 600;
}
.duo-title { display: block; margin-top: 18rpx; font-size: 40rpx; font-weight: 900; color: #12286b; }
.duo-title2 { display: block; font-size: 40rpx; font-weight: 900; color: #c0392f; }
.duo-cta {
  align-self: flex-start; margin-top: 26rpx;
  background: linear-gradient(135deg, #e8590c, #d9480f); color: #fff;
  border-radius: 999rpx; padding: 12rpx 30rpx; font-size: 24rpx; font-weight: 700;
}
.duo-col { flex: 1; display: flex; flex-direction: column; gap: 20rpx; }
.duo-small {
  flex: 1; background: #fff; border-radius: 30rpx; padding: 22rpx 24rpx;
  box-shadow: 0 10rpx 30rpx rgba(18, 40, 107, 0.07);
  display: flex; flex-direction: column; justify-content: center;
}
.duo-small-gold { background: linear-gradient(150deg, #fff6e0 0%, #fffdf6 100%); }
.duo-small-title { display: block; font-size: 28rpx; font-weight: 800; color: #14213d; }
.duo-small-title2 { display: block; font-size: 28rpx; font-weight: 800; color: #1b3fa0; }
.duo-small-go { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7488; }

/* ——— ⑥ 人气推荐 ——— */
.pop-scroll { width: 100%; white-space: nowrap; }
.pop-list { display: inline-flex; gap: 20rpx; padding-bottom: 8rpx; }
.pop-item { width: 210rpx; flex-shrink: 0; }
.pop-img { width: 210rpx; height: 210rpx; border-radius: 24rpx; background: #eef1f7; display: block; }
.pop-name {
  display: block; margin-top: 12rpx;
  font-size: 26rpx; font-weight: 600; color: #14213d;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.pop-price { font-size: 28rpx; font-weight: 800; color: #c0392f; }
.pop-kcal { margin-left: 12rpx; font-size: 20rpx; color: #6b7488; }

/* ——— ⑦ 最近用餐 ——— */
.more-link { color: #1b3fa0; font-size: 26rpx; font-weight: 600; }
.meal-row { display: flex; align-items: center; padding: 22rpx 0; border-bottom: 1rpx solid #eaeef4; }
.meal-row:last-child { border-bottom: none; }
/* 日期单独占一行：H5 里 <text> 是 inline，不加 block 会和后面的「6 道菜」粘成「15:536 道菜」 */
.meal-date { display: block; font-size: 27rpx; font-weight: 600; color: #14213d; }
.void { background: #fdeaea; color: #c0392f; }
</style>
