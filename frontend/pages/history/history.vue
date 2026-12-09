<template>
  <view class="page" :class="{ 'no-anim': noAnim }">
    <!-- 页头：深蓝细条 + 记录数 + 作废开关。原来是一张只有一个数字的白卡，占了一屏的 1/8 -->
    <view class="lk-head">
      <view class="row between">
        <text class="lk-head-title">{{ t('用餐历史') }}</text>
        <text v-if="voidCount" class="head-switch" @tap="showVoid = !showVoid" aria-role="button">
          {{ showVoid ? t('隐藏作废') : t('显示作废（{n}）', { n: voidCount }) }}
        </text>
      </view>
      <text class="lk-head-sub">{{ t('共 {n} 条记录', { n: meals.length }) }}</text>
    </view>

    <view class="lk-body">
      <view v-if="loading" class="empty">{{ t('加载中…') }}</view>
      <view v-else-if="!list.length" class="empty-state">
        <view class="empty-ico">🍽️</view>
        <text class="empty-txt">{{ t('还没有用餐记录') }}</text>
        <text class="empty-sub">{{ t('去记一顿吧') }}</text>
        <view class="btn btn-primary empty-btn" @tap="goRecord" aria-role="button">{{ t('记一顿') }}</view>
      </view>

      <view class="anim-list">
        <view v-for="m in list" :key="m.id" :class="['card', 'meal-card', m.status === 'void' ? 'is-void' : '']">
          <view class="meal-main" @tap="go(m.id)" aria-role="button">
            <view class="row between">
              <text class="date">{{ fmtDate(m.eaten_at) }}</text>
              <!-- 作废优先：作废单不计入评级，即使后端仍返回 tier/score 也不显示档位 -->
              <text v-if="m.status === 'void'" class="pill void">{{ t('已作废') }}</text>
              <view
                v-else-if="m.status === 'confirmed' && m.tier && showTier"
                class="pill"
                :style="{ background: tierBg(m.tier), color: tierFg(m.tier) }"
              >{{ t('{t} · {n} 分', { t: tierLabel(m.tier), n: m.score }) }}</view>
              <!-- 审计 B4：关掉评级不等于这条记录变回草稿 -->
              <text v-else-if="m.status === 'confirmed'" class="pill draft">{{ t('已确认') }}</text>
              <text v-else class="pill draft">{{ t('草稿') }}</text>
            </view>
            <view class="muted meal-meta">
              {{ t('{n} 道菜', { n: m.item_count }) }}<text v-if="m.actual_paid != null">{{ t(' · 实付 ¥{x}', { x: fmtMoney(m.actual_paid) }) }}</text>
              <text v-if="m.rating">{{ t(' · 自评 {n} 星', { n: m.rating }) }}</text>
            </view>
          </view>
          <!-- 审计 B3：列表上直接能删，不用先点进详情。
               做成描边小按钮而不是灰色文字链接：原来那个「删除」太像误触的装饰 -->
          <view class="del-btn" @tap.stop="del(m)" aria-role="button">{{ t('删除') }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { TIER_COLOR, TIER_LABEL } from '../../common/config.js'
import { errMsg, fmtDate, fmtMoney } from '../../common/util.js'
import { showTier, syncShowTier } from '../../common/uiPrefs.js'
import { t, useLocale } from '../../common/i18n.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('用餐历史')

// 动效开关（与首页/我的同一份 storage）：关掉后 .no-anim 让全站 anim-* 失效
const noAnim = ref(false)
try {
  noAnim.value = uni.getStorageSync('noAnim') === true
} catch {
  noAnim.value = false
}

syncShowTier()

const meals = ref([])
const loading = ref(false)
const showVoid = ref(false)

const voidCount = computed(() => meals.value.filter((m) => m.status === 'void').length)
const filtered = computed(() => (showVoid.value ? meals.value : meals.value.filter((m) => m.status !== 'void')))
// 作废单默认折叠；展开时排到最后，避免与正常记录混排
const list = computed(() => {
  const arr = filtered.value.slice()
  if (showVoid.value) arr.sort((a, b) => (a.status === 'void' ? 1 : 0) - (b.status === 'void' ? 1 : 0))
  return arr
})

function tierBg(t) { return (TIER_COLOR[t] || '#6b7488') + '1a' }
function tierFg(t) { return TIER_COLOR[t] || '#6b7488' }
function tierLabel(k) { return t(TIER_LABEL[k] || k) }
function go(id) { uni.navigateTo({ url: '/pages/mealDetail/mealDetail?id=' + id }) }
function goRecord() { uni.navigateTo({ url: '/pages/record/record' }) }

/** 删除单条记录（审计 B3）。作废 ≠ 删除，这两个动作在界面上要分得开。 */
async function del(m) {
  const isVoidRow = m.status === 'void'
  const ok = await new Promise((resolve) => {
    uni.showModal({
      title: t('彻底删除这条记录'),
      content:
        fmtDate(m.eaten_at) +
        ' · ' +
        m.item_count +
        t(' 道菜。明细、评级和它带来的图鉴进度都会回滚，删了找不回来。') +
        (isVoidRow ? '' : t('如果只是不想让它计入统计，用详情页的「作废」就好。')),
      cancelText: t('取消'),
      confirmText: t('彻底删除'),
        confirmColor: '#1b3fa0',
      success: (r) => resolve(r.confirm),
    })
  })
  if (!ok) return
  try {
    await api.del('/api/meals/' + m.id)
    uni.showToast({ title: t('已删除'), icon: 'none' })
    await load()
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

async function load() {
  loading.value = true
  try {
    const data = await api.get('/api/meals')
    meals.value = data.meals || []
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  } finally {
    loading.value = false
  }
}

onShow(() => load())

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('每一顿都留了记录'),
  path: '/pages/history/history',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('每一顿都留了记录'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
/* 页头里的作废开关：深蓝底上要反白，不然看不见 */
.head-switch {
  font-size: 24rpx;
  font-weight: 600;
  color: #f7d58b;
  background: rgba(255, 255, 255, 0.14);
  border: 2rpx solid rgba(255, 255, 255, 0.3);
  border-radius: 999rpx;
  padding: 8rpx 22rpx;
}

.date { font-size: 30rpx; font-weight: 700; color: #14213d; }
/* 卡片本身是 block，要显式 flex 才能让「内容」和「删除」并排 */
.meal-card { padding: 26rpx 30rpx; display: flex; align-items: flex-start; }
.meal-main { min-width: 0; flex: 1; }
.meal-meta { margin-top: 12rpx; }
.draft { background: #eef1f7; color: #55607a; }
.void { background: #fdeaea; color: #c0392f; }
.is-void { opacity: 0.62; }

/* 删除做成描边小按钮：原来那个灰色「删除」文字链接太像装饰，容易误触。
   宽度写死，避免 H5 里 <view> 默认 block 把整行撑满 */
.del-btn {
  flex-shrink: 0;
  width: 120rpx;
  text-align: center;
  margin-left: 20rpx;
  font-size: 24rpx;
  color: #a8443f;
  border: 2rpx solid #f0c9c9;
  background: #fdf6f6;
  border-radius: 999rpx;
  padding: 8rpx 0;
}

.empty-btn { margin-top: 32rpx; width: 320rpx; }
</style>
