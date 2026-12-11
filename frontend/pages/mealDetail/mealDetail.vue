<template>
  <view class="page" :class="{ 'no-anim': noAnim }" v-if="meal">
    <!-- 页头：日期 + 状态胶囊；实付/自评做进深蓝条里，不用再开一张卡 -->
    <view class="lk-head">
      <view class="row between">
        <text class="lk-head-title">{{ fmtDate(meal.eaten_at) }}</text>
        <text :class="['pill', 'st-' + meal.status]">{{ statusLabel }}</text>
      </view>
      <text class="lk-head-sub">{{ t('实付 ¥{x} · 自评 {s}', { x: fmtMoney(meal.actual_paid), s: stars(meal.rating) }) }}</text>
      <view v-if="isVoid" class="void-note">
        <text class="void-note-txt">{{ t('这顿已作废，不计入图鉴进度与勋章统计，评级仅供参考。') }}</text>
      </view>
    </view>

    <view class="lk-body">
    <view v-if="meal.comment" class="card anim-card">
      <text class="section-title">{{ t('短评') }}</text>
      <text class="comment-txt">{{ commentText(meal.comment) }}</text>
      <text v-if="commentIsOriginal(meal.comment)" class="muted comment-note">{{ t('用户留言原文') }}</text>
    </view>

    <view class="card anim-card">
      <text class="section-title">{{ t('菜品明细') }}</text>
      <view class="anim-list">
        <view v-for="it in meal.items" :key="it.id" class="item-row">
          <text class="flex1 item-name">{{ dn(it.dish_name) }}</text>
          <text class="item-qty">x{{ it.quantity }}</text>
          <text class="price">¥{{ fmtMoney(it.unit_price) }}</text>
          <text class="item-kcal">{{ it.unit_calories != null ? it.unit_calories + ' kcal' : '—' }}</text>
        </view>
      </view>
    </view>

    <view v-if="meal.evaluation" class="card anim-card" :class="{ 'card-dim': isVoid }">
      <view class="row between">
        <text class="section-title">{{ t('系统评级') }}<text v-if="isVoid" class="muted">{{ t('（已作废）') }}</text></text>
        <text v-if="showTier" class="muted score-txt">{{ t('{n} 分', { n: meal.evaluation.score }) }}</text>
      </view>
      <text v-if="showTier" class="tier" :style="{ color: isVoid ? '#6b7488' : tierColor(evalTierKey) }">{{ evalTierLabel }}</text>
      <view v-else class="tier-off-tip">
        {{ t('你关掉了系统评级，档位与分数不显示。下面的预算 / 热量 / 口味匹配是这顿饭的事实，照常显示。') }}
      </view>
      <view class="basis">
        <text class="basis-line">{{ t('预算：{x}', { x: budgetText }) }}</text>
        <text class="basis-line">{{ t('热量：{x}', { x: calorieText }) }}</text>
        <text class="basis-line">{{ t('口味匹配：{n}%', { n: pct(basis.prefRatio) }) }}</text>
      </view>
    </view>

    <view v-if="meal.uploads && meal.uploads.length" class="card anim-card">
      <text class="section-title">{{ t('照片') }}</text>
      <view class="row wrap">
        <image
          v-for="u in meal.uploads"
          :key="u.id"
          :src="authImgUrl(u.file_path)"
          mode="aspectFill"
          class="thumb"
          @tap="preview"
        />
      </view>
      <text class="muted photo-note">{{ t('这些照片只有你自己能看到。长按可以删除。') }}</text>
      <view class="row wrap">
        <text
          v-for="u in meal.uploads"
          :key="'del-' + u.id"
          class="del-link"
          @tap="delUpload(u)" aria-role="button"
        >{{ t('删除照片') }}</text>
      </view>
    </view>

    <!-- 草稿态的两个动作：主按钮 2/3 宽作废 1/3 宽。原来一样大，看不出哪个是主操作 -->
    <view v-if="meal.status === 'draft'" class="row draft-actions">
      <view class="btn btn-primary draft-primary" @tap="confirmIt" aria-role="button">{{ t('确认用餐') }}</view>
      <view class="btn btn-ghost draft-secondary" @tap="voidIt" aria-role="button">{{ t('作废') }}</view>
    </view>

    <!-- 审计 B3：用户要能把自己交出去的东西收回来 -->
    <view class="danger-zone">
      <text class="danger-title">{{ t('删除这条记录') }}</text>
      <text class="danger-note">
        {{ t('作废只是打上标记、不计入统计，记录本身还在。彻底删除会把明细、评级和它带来的图鉴进度一起回滚，找不回来。') }}
      </text>
      <view class="btn btn-danger" @tap="delMeal" aria-role="button">{{ t('彻底删除') }}</view>
    </view>
    </view>
  </view>
  <view v-else class="page">
    <view v-if="loadError" class="empty-state">
      <view class="empty-ico">🔌</view>
      <text class="empty-txt">{{ loadError }}</text>
      <text class="empty-sub">{{ t('请先启动服务，然后重新进入') }}</text>
    </view>
    <view v-else class="empty">{{ t('加载中…') }}</view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { BASE_URL, authImgUrl, TIER_COLOR, TIER_LABEL } from '../../common/config.js'
import { errMsg, fmtDate, fmtMoney, pct, stars } from '../../common/util.js'
import { showTier, syncShowTier } from '../../common/uiPrefs.js'
import { t, useLocale } from '../../common/i18n.js'
import { dn } from '../../common/dishNames.js'
import { commentText, commentIsOriginal } from '../../common/i18nData.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('记录详情')

// 动效开关（与首页/我的同一份 storage）：关掉后 .no-anim 让全站 anim-* 失效
const noAnim = ref(false)
try {
  noAnim.value = uni.getStorageSync('noAnim') === true
} catch {
  noAnim.value = false
}

syncShowTier()

const meal = ref(null)
const mealId = ref(null)
const loadError = ref('')

const isVoid = computed(() => !!meal.value && meal.value.status === 'void')
const basis = computed(() => (meal.value && meal.value.evaluation && meal.value.evaluation.basis) || {})

// GET 详情返回的 evaluation 是库内原始行：tier 字段
// POST confirm 返回的是转换后形状：tierKey / tierLabel
// 这里统一兼容两种来源，避免字段名不一致导致档位空白
const evalTierKey = computed(() => {
  const e = meal.value && meal.value.evaluation
  if (!e) return ''
  return e.tierKey || e.tier || ''
})
const evalTierLabel = computed(() => {
  const e = meal.value && meal.value.evaluation
  if (!e) return ''
  // 先用当前的 TIER_LABEL 翻译 key，再回落到库里存的那份 tierLabel。
  // 顺序不能反：tierLabel 是评级当时写进 meal_evaluations 的快照，
  // 还是旧 v1 的「顶级 / 人上人 / NPC / 拉完了」。key 一直没变，
  // 所以按 key 现翻一遍，历史记录就会自动跟着新词表走，不用改库（审计 B4）。
  return t(TIER_LABEL[evalTierKey.value] || e.tierLabel || evalTierKey.value || '—')
})

const statusLabel = computed(() => {
  const s = meal.value && meal.value.status
  return s === 'draft' ? t('草稿') : s === 'confirmed' ? t('已确认') : s === 'void' ? t('已作废') : s
})

const budgetText = computed(() => {
  const b = basis.value
  if (b.budgetMet == null) return t('未设置计划')
  if (b.budgetMet) return t('达成 ✓')
  return t('超支 {x} 元', { x: fmtMoney(b.budgetDelta) })
})
const calorieText = computed(() => {
  const b = basis.value
  if (b.calorieMet == null) return t('未设置上限')
  return b.calorieMet ? t('达成 ✓') : t('超出')
})

function tierColor(t) { return TIER_COLOR[t] || '#6b7488' }

async function load() {
  try {
    meal.value = await api.get('/api/meals/' + mealId.value)
  } catch (e) {
    loadError.value = errMsg(e, t('记录加载失败'))
    uni.showToast({ title: loadError.value, icon: 'none' })
  }
}

async function confirmIt() {
  try {
    uni.showLoading({ title: t('评级中…') })
    const r = await api.post('/api/meals/' + mealId.value + '/confirm')
    uni.hideLoading()
    uni.showToast({ title: t('已确认：{t}', { t: t(r.evaluation.tierLabel) }), icon: 'none' })
    await load()
  } catch (e) {
    uni.hideLoading()
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

async function voidIt() {
  const ok = await new Promise((resolve) => {
    uni.showModal({ title: t('确认作废'), content: t('作废后不计入图鉴进度，确定吗？'), cancelText: t('取消'), confirmText: t('确定'),
      success: (r) => resolve(r.confirm) })
  })
  if (!ok) return
  try {
    await api.post('/api/meals/' + mealId.value + '/void')
    uni.showToast({ title: t('已作废'), icon: 'none' })
    await load()
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

function preview() {
  const urls = meal.value.uploads.map((u) => authImgUrl(u.file_path))
  uni.previewImage({ urls, current: urls[0] })
}

/** 删除一张自己上传的照片（审计 B3：用户要能撤回自己交出去的东西） */
async function delUpload(u) {
  const ok = await new Promise((resolve) => {
    uni.showModal({
      title: t('删除这张照片'),
      content: t('照片会从服务器上删掉，删了找不回来。'),
      cancelText: t('取消'),
      confirmText: t('删除'),
        confirmColor: '#1b3fa0',
      success: (r) => resolve(r.confirm),
    })
  })
  if (!ok) return
  try {
    await api.del('/api/uploads/' + u.id)
    uni.showToast({ title: t('已删除'), icon: 'none' })
    await load()
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

/** 物理删除整条记录（审计 B3）。作废只是打标记，删除才是真的不再存在。 */
async function delMeal() {
  const ok = await new Promise((resolve) => {
    uni.showModal({
      title: t('彻底删除这条记录'),
      content: t('明细、评级、图鉴进度都会一起回滚，删了找不回来。如果只是想让它不计入统计，用「作废」就好。'),
      cancelText: t('取消'),
      confirmText: t('彻底删除'),
        confirmColor: '#1b3fa0',
      success: (r) => resolve(r.confirm),
    })
  })
  if (!ok) return
  try {
    await api.del('/api/meals/' + mealId.value)
    uni.showToast({ title: t('已删除'), icon: 'none' })
    setTimeout(() => uni.navigateBack(), 600)
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

onLoad((options) => {
  if (!options || !options.id) {
    loadError.value = t('缺少记录编号')
    return
  }
  mealId.value = options.id
  load()
})

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('这一顿花了多少，一目了然'),
  path: '/pages/mealDetail/mealDetail',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('这一顿花了多少，一目了然'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
/* 页头里的状态胶囊：深蓝底上要反白，不然灰胶囊看不见 */
.st-draft { background: rgba(255, 255, 255, 0.16); color: #ffffff; }
.st-confirmed { background: linear-gradient(135deg, #f7d58b, #e0a93b); color: #4a3208; }
.st-void { background: rgba(255, 255, 255, 0.16); color: #ffd0cc; }
.void-note {
  margin-top: 20rpx; padding: 16rpx 20rpx;
  background: rgba(255, 255, 255, 0.12); border-radius: 18rpx;
}
.void-note-txt { font-size: 24rpx; color: rgba(255, 255, 255, 0.82); line-height: 1.6; }

.card-dim { opacity: 0.75; }
.comment-txt { display: block; font-size: 28rpx; line-height: 1.7; color: #14213d; white-space: pre-wrap; word-break: break-word; }
.comment-note { display: block; margin-top: 8rpx; }

.item-row { display: flex; align-items: center; padding: 20rpx 0; border-bottom: 1rpx solid #f1f3f8; }
.item-row:last-child { border-bottom: none; }
.item-name { font-size: 28rpx; color: #14213d; min-width: 0; }
.item-qty { font-size: 26rpx; color: #6b7488; margin: 0 16rpx; flex-shrink: 0; }
.item-kcal { font-size: 24rpx; color: #9aa2b4; margin-left: 16rpx; width: 150rpx; text-align: right; flex-shrink: 0; }

.tier { display: block; font-size: 64rpx; font-weight: 800; margin: 8rpx 0 4rpx; }
.score-txt { font-size: 26rpx; }
/* 审计 B4：关掉评级后的替代表述。不用灰字小字，否则等于换个方式贬低同一个信息 */
.tier-off-tip { font-size: 26rpx; color: #55607a; line-height: 1.7; margin-top: 12rpx; }
.basis { margin-top: 16rpx; padding: 18rpx 22rpx; background: #f4f6fa; border-radius: 20rpx; }
.basis-line { display: block; font-size: 26rpx; color: #55607a; line-height: 1.8; }

.thumb { width: 180rpx; height: 180rpx; border-radius: 18rpx; margin: 0 16rpx 16rpx 0; background: #f4f6fa; }
.photo-note { display: block; margin-top: 4rpx; }
.del-link {
  font-size: 24rpx; color: #a8443f; margin: 0 16rpx 12rpx 0;
  border: 2rpx solid #f0c9c9; background: #fdf6f6;
  border-radius: 999rpx; padding: 8rpx 24rpx;
}

/* 草稿态动作：主按钮 2/3 宽 */
.draft-actions { margin-top: 24rpx; }
.draft-primary { flex: 2; margin-right: 16rpx; }
.draft-secondary { flex: 1; }

.danger-zone { margin-top: 32rpx; padding: 28rpx; border: 2rpx solid #f3d3d3; border-radius: 24rpx; background: #fffafa; }
.danger-title { font-size: 28rpx; font-weight: 700; color: #a8443f; display: block; }
.danger-note { font-size: 24rpx; color: #6b7488; line-height: 1.7; display: block; margin: 12rpx 0 22rpx; }
.btn-danger { background: #fdeaea; color: #a8443f; font-size: 28rpx; height: 80rpx; line-height: 80rpx; border-radius: 999rpx; text-align: center; font-weight: 600; }
</style>
