<template>
  <view class="page" :class="{ 'no-anim': noAnim }">
    <!-- 页头：深蓝细条 + 进度条 + 分段控制器。分段控制器放在页头里（半透明白底 / 当前项实心白），
         原来它直接贴在导航栏下面，和内页内容混在一起 -->
    <view class="lk-head">
      <view class="row between">
        <text class="lk-head-title">{{ tab === 'dish' ? t('寿司图鉴') : t('成就勋章') }}</text>
        <lang-switch dark />
      </view>
      <text class="lk-head-sub">
        {{ tab === 'dish'
          ? t('已解锁 {a} / {b} 道', { a: encStats.unlocked, b: encStats.total })
          : t('已获得 {a} / {b} 枚', { a: badgeStats.owned, b: badgeStats.total }) }}
      </text>
      <view class="head-progress">
        <view class="head-progress-bar" :style="{ width: (tab === 'dish' ? encPct : badgePct) + '%' }"></view>
      </view>
      <view class="lk-seg enc-seg">
        <view :class="['lk-seg-item', tab === 'dish' ? 'on' : '']" @tap="tab = 'dish'" aria-role="button">
          {{ t('图鉴 {a}/{b}', { a: encStats.unlocked, b: encStats.total }) }}
        </view>
        <view :class="['lk-seg-item', tab === 'badge' ? 'on' : '']" @tap="tab = 'badge'" aria-role="button">
          {{ t('勋章 {a}/{b}', { a: badgeStats.owned, b: badgeStats.total }) }}
        </view>
      </view>
    </view>

    <view class="lk-body">
      <view v-if="tab === 'dish'">
        <view class="row wrap filters">
          <view
            v-for="f in dishFilters"
            :key="f.value"
            :class="['chip', dishFilter === f.value ? 'active' : '']"
            @tap="setDishFilter(f.value)" aria-role="button"
          >{{ t(f.label) }}</view>
        </view>

        <view v-if="loadErr" class="empty-state">
          <view class="empty-ico">🔌</view>
          <text class="empty-txt">{{ t('连不上后端') }}</text>
          <text class="empty-sub">{{ t('请先启动服务，然后重新进入') }}</text>
        </view>
        <view v-else-if="!dishes.length" class="empty-state">
          <view class="empty-ico">📖</view>
          <text class="empty-txt">{{ t('暂无菜品') }}</text>
        </view>
        <view v-else-if="!shownDishes.length" class="empty-state">
          <view class="empty-ico">🔍</view>
          <text class="empty-txt">{{ t('这个筛选下还没有菜品') }}</text>
          <text class="empty-sub">{{ t('换回「全部」看看') }}</text>
        </view>
        <view v-else class="grid">
          <!-- 已解锁：白卡 + 金色描边；未解锁：浅灰底 + 灰图 + 锁角标。
               原来未解锁是整卡 opacity .55，三列网格一屏里一半发灰，看着像加载失败 -->
          <view v-for="d in shownDishes" :key="d.id" :class="['dish-cell', d.unlocked ? 'unlocked anim-pop' : 'locked']">
            <view class="dish-pic">
              <image v-if="d.image" :src="BASE_URL + d.image" mode="aspectFill" :class="['dish-img', d.unlocked ? '' : 'dim']" lazy-load />
              <text v-else class="dish-emoji">{{ d.unlocked ? '🍣' : '🔒' }}</text>
              <text v-if="!d.unlocked" class="lock-tag">🔒</text>
            </view>
            <text class="dish-name">{{ dn(d.name) }}</text>
            <text v-if="d.unlocked" class="dish-cnt">{{ t('{n} 次 · {m} 份', { n: d.eat_count, m: d.portion_count }) }}</text>
            <text v-else class="dish-cnt locked-txt">{{ t('未解锁') }}</text>
          </view>
        </view>

        <view v-if="shownDishes.length < filteredDishes.length" class="load-more">
          <text class="more-link" @tap="showMore" aria-role="button">{{ t('加载更多（{a}/{b}）', { a: shownDishes.length, b: filteredDishes.length }) }}</text>
        </view>
      </view>

      <view v-else>
        <view class="row wrap filters">
          <view
            v-for="f in badgeFilters"
            :key="f.value"
            :class="['chip', badgeFilter === f.value ? 'active' : '']"
            @tap="badgeFilter = f.value" aria-role="button"
          >{{ t(f.label) }}</view>
        </view>

        <view v-if="!badges.length" class="empty-state">
          <view class="empty-ico">🏅</view>
          <text class="empty-txt">{{ t('暂无勋章') }}</text>
        </view>
        <view v-else-if="!shownBadges.length" class="empty-state">
          <view class="empty-ico">🔍</view>
          <text class="empty-txt">{{ t('这个筛选下还没有勋章') }}</text>
        </view>
        <view class="anim-list">
          <view v-for="b in shownBadges" :key="b.id" :class="['card', 'badge-row', b.owned ? 'owned' : '']">
            <view :class="['badge-ico', b.owned ? 'owned' : '']">
              <text class="badge-icon">{{ b.owned ? '🏅' : '🔒' }}</text>
            </view>
            <view class="flex1">
              <view class="row between">
                <text class="badge-name">{{ badgeLabel(b.name) }}</text>
                <text v-if="b.owned" class="owned-flag">{{ t('已获得') }}</text>
              </view>
              <text class="muted badge-desc">{{ badgeDesc(b.description) }}</text>
              <view class="progress">
                <view class="progress-bar" :style="{ width: progressPct(b) + '%' }"></view>
              </view>
              <text class="muted">{{ Math.min(b.current, b.required_count) }}/{{ b.required_count }}</text>
            </view>
          </view>
        </view>

        <view v-if="shownBadges.length < filteredBadges.length" class="load-more">
          <text class="more-link" @tap="showMoreBadge" aria-role="button">{{ t('加载更多（{a}/{b}）', { a: shownBadges.length, b: filteredBadges.length }) }}</text>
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

import { onReachBottom, onShow } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { BASE_URL } from '../../common/config.js'
import { errMsg, zh } from '../../common/util.js'
import { t, useLocale } from '../../common/i18n.js'
import { dn, dnWorld } from '../../common/dishNames.js'
import { badgeDesc, badgeLabel } from '../../common/i18nData.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('寿司管家图鉴')

const STEP = 60

const tab = ref('dish')
const dishes = ref([])
const encStats = ref({ total: 0, unlocked: 0 })
const badges = ref([])
const badgeStats = ref({ owned: 0, total: 0 })
// 页头进度条用：total 为 0 时给 0，避免 0/0 出 NaN 宽度
const encPct = computed(() => {
  const t = encStats.value.total
  return t > 0 ? Math.round((encStats.value.unlocked / t) * 100) : 0
})
const badgePct = computed(() => {
  const t = badgeStats.value.total
  return t > 0 ? Math.round((badgeStats.value.owned / t) * 100) : 0
})

const dishFilter = ref('all')
// 加载失败 ≠ 图鉴是空的。前者是后端没起来，后者是数据真的没有。
const loadErr = ref(false)
const dishFilters = [
  { label: '全部', value: 'all' },
  { label: '已解锁', value: 'unlocked' },
  { label: '未解锁', value: 'locked' },
]
const badgeFilter = ref('all')
const badgeFilters = [
  { label: '全部', value: 'all' },
  { label: '已获得', value: 'owned' },
  { label: '未获得', value: 'locked' },
]

const dishLimit = ref(STEP)
const badgeLimit = ref(STEP)

// 分母与列表口径已对齐（2026-11-13）：后端按菜名去重后，列表长度 === stats.total。
// 去重原因：库里 78 组同名重复（156 道，只有 category_id 不同），不去重会出现
// 「一格解锁、旁边一格一模一样的还锁着」。进度按菜名合并 —— 吃过任意一份就算解锁。
const filteredDishes = computed(() => {
  if (dishFilter.value === 'unlocked') return dishes.value.filter((d) => d.unlocked)
  if (dishFilter.value === 'locked') return dishes.value.filter((d) => !d.unlocked)
  return dishes.value
})
const shownDishes = computed(() => filteredDishes.value.slice(0, dishLimit.value))

const filteredBadges = computed(() => {
  if (badgeFilter.value === 'owned') return badges.value.filter((b) => b.owned)
  if (badgeFilter.value === 'locked') return badges.value.filter((b) => !b.owned)
  return badges.value
})
const shownBadges = computed(() => filteredBadges.value.slice(0, badgeLimit.value))

function setDishFilter(v) {
  dishFilter.value = v
  dishLimit.value = STEP
}
function showMore() {
  dishLimit.value += STEP
}
function showMoreBadge() {
  badgeLimit.value += STEP
}

function progressPct(b) {
  const t = b.required_count || 1
  return Math.min(100, Math.round(((Number(b.current) || 0) / t) * 100))
}

async function load() {
  try {
    const [e, b] = await Promise.all([api.get('/api/encyclopedia'), api.get('/api/badges')])
    loadErr.value = false
    dishes.value = e.dishes || []
    encStats.value = e.stats || encStats.value
    badges.value = b.badges || []
    badgeStats.value = { owned: b.ownedCount, total: b.total }
  } catch (err) {
    loadErr.value = true
    uni.showToast({ title: errMsg(err), icon: 'none' })
  }
}

onShow(() => load())

onReachBottom(() => {
  if (tab.value === 'dish' && shownDishes.value.length < filteredDishes.value.length) showMore()
  if (tab.value === 'badge' && shownBadges.value.length < filteredBadges.value.length) showMoreBadge()
})

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('我的寿司图鉴解锁到哪了？来比比'),
  path: '/pages/encyclopedia/encyclopedia',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('我的寿司图鉴解锁到哪了？来比比'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
/* 页头里的进度条：白底半透明槽 + 金色条 */
.head-progress {
  height: 8rpx; border-radius: 999rpx; overflow: hidden;
  background: rgba(255, 255, 255, 0.22); margin: 18rpx 0 24rpx;
}
.head-progress-bar {
  height: 100%; border-radius: 999rpx;
  background: linear-gradient(90deg, #f7d58b, #e0a93b);
  transition: width 0.4s ease;
}
.enc-seg { margin: 0; }
.filters { margin-bottom: 20rpx; }
.chip {
  display: inline-block; padding: 10rpx 24rpx; margin: 0 12rpx 8rpx 0;
  border-radius: 999rpx; background: #fff; color: #55607a; font-size: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(18, 40, 107, 0.05);
}
.chip.active { background: linear-gradient(135deg, #2448b0, #12286b); color: #fff;  box-shadow: 0 6rpx 16rpx rgba(27, 63, 160, 0.26); }

.grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16rpx; }
.dish-cell {
  background: #fff; border-radius: 24rpx; padding: 18rpx 12rpx 20rpx; text-align: center;
  box-shadow: 0 6rpx 20rpx rgba(18, 40, 107, 0.05); display: flex; flex-direction: column; align-items: center;
}
/* 已解锁：金色描边，一眼能认出「这是我的」 */
.dish-cell.unlocked { border: 2rpx solid #f0d49a; box-shadow: 0 6rpx 20rpx rgba(224, 169, 59, 0.14); }
/* 未解锁：浅灰底，图片去色，卡片本身不透明度保持（原来整卡 .55 像加载失败） */
.dish-cell.locked { background: #f6f7fa; box-shadow: none; }
.dish-pic { position: relative; width: 140rpx; height: 140rpx; margin-bottom: 12rpx; }
.dish-img { width: 140rpx; height: 140rpx; border-radius: 16rpx; background: #eef1f7; display: block; }
.dish-img.dim { filter: grayscale(1); opacity: 0.55; }
.dish-emoji {
  display: flex; align-items: center; justify-content: center;
  width: 140rpx; height: 140rpx; border-radius: 16rpx; background: #eef1f7; font-size: 48rpx;
}
.lock-tag {
  position: absolute; right: -6rpx; bottom: -6rpx;
  width: 40rpx; height: 40rpx; border-radius: 50%;
  background: #ffffff; box-shadow: 0 2rpx 8rpx rgba(18, 40, 107, 0.16);
  display: flex; align-items: center; justify-content: center; font-size: 20rpx;
}
.dish-name {
  font-size: 24rpx; font-weight: 600; color: #14213d; margin-bottom: 6rpx; line-height: 1.3;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.dish-cnt { font-size: 22rpx; color: #6b7488; }
.locked-txt { color: #a9b2c6; }

.badge-row { display: flex; align-items: center; }
.badge-row.owned { border: 2rpx solid #f0d49a; }
.badge-ico {
  width: 96rpx; height: 96rpx; border-radius: 28rpx; background: #f4f6fa;
  display: flex; align-items: center; justify-content: center; margin-right: 22rpx; flex-shrink: 0;
}
.badge-ico.owned { background: linear-gradient(135deg, #fdf3dc, #f7d58b); }
.badge-icon { font-size: 46rpx; }
.badge-name { font-size: 28rpx; font-weight: 700; color: #14213d; }
.owned-flag {
  font-size: 22rpx; font-weight: 600; color: #8a6410;
  background: #fdf3dc; border-radius: 999rpx; padding: 4rpx 16rpx; flex-shrink: 0;
}
.badge-desc { display: block; margin: 6rpx 0 12rpx; line-height: 1.5; }
.progress { height: 10rpx; background: #eef1f7; border-radius: 999rpx; overflow: hidden; margin-bottom: 8rpx; }
.progress-bar { height: 100%; background: linear-gradient(90deg, #f2c14e, #1b3fa0); border-radius: 999rpx; }
.load-more { text-align: center; padding: 16rpx 0 40rpx; }
.more-link { color: #1b3fa0; font-size: 26rpx; font-weight: 600; }
</style>
