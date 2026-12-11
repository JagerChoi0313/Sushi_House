<template>
  <view class="page" :class="{ 'no-anim': noAnim }">
    <!-- 页头：管理后台是「别的页面不会来」的地方，深蓝条 + 金色「＋ 新增」把主操作提到最上面 -->
    <view class="lk-head">
      <view class="row between">
        <text class="lk-head-title">{{ t('管理后台') }}</text>
        <view class="head-add" @tap="openForm()" aria-role="button">{{ t('＋ 新增') }}</view>
      </view>
      <text class="lk-head-sub">{{ t('菜品管理（{n}）', { n: dishes.length }) }}</text>
    </view>

    <view class="lk-body">
    <view class="card anim-card">
      <view class="anim-list">
        <view v-for="d in dishes" :key="d.id" class="admin-row">
          <image v-if="d.image" :src="BASE_URL + d.image" mode="aspectFill" class="dish-thumb" />
          <view v-else class="dish-thumb dish-thumb-none"><text class="dish-thumb-txt">🍣</text></view>
          <view class="flex1 admin-main">
            <view class="row admin-title-row">
              <text class="dish-name">{{ dn(d.name) }}</text>
              <text :class="['st-pill', 'st-' + d.status]">{{ t(STATUS_LABEL[d.status]) }}</text>
            </view>
            <text class="muted row-sub">¥{{ d.price }} · {{ d.calories != null ? d.calories + ' kcal' : t('热量未录入') }}</text>
          </view>
          <view class="row-btn" @tap="openForm(d)" aria-role="button">{{ t('编辑') }}</view>
          <view class="row-btn row-btn-danger" @tap="removeDish(d)" aria-role="button">{{ t('删除') }}</view>
        </view>
      </view>
    </view>

    <view class="card anim-card">
      <text class="section-title">{{ t('分类 / 标签') }}</text>
      <view class="row">
        <input class="input flex1" v-model="newCategory" :placeholder="t('新分类名')" />
        <view class="btn btn-sm btn-primary add-btn" @tap="addCategory" aria-role="button">{{ t('添加') }}</view>
      </view>
      <view class="row add-row">
        <input class="input flex1" v-model="newTag" :placeholder="t('新标签名（食材/口味）')" />
        <view class="btn btn-sm btn-primary add-btn" @tap="addTag" aria-role="button">{{ t('添加') }}</view>
      </view>
    </view>

    <view class="card anim-card">
      <text class="section-title">{{ t('勋章门槛') }}</text>
      <view class="row">
        <input class="input flex1" v-model="badgeName" :placeholder="t('勋章名称，如 天妇罗达人')" />
      </view>
      <view class="row add-row">
        <picker :range="tagNames" @change="onBadgeTagChange" style="flex: 1; margin-right: 12rpx">
          <view class="input picker-in">{{ t('目标：{n}', { n: badgeTagName }) }}</view>
        </picker>
        <input class="input count-in" type="number" v-model="badgeCount" :placeholder="t('次数')" />
        <view class="btn btn-sm btn-primary add-btn" @tap="addBadgeRule" aria-role="button">{{ t('添加') }}</view>
      </view>
      <view class="divider"></view>
      <view class="anim-list">
        <view v-for="b in badgeRules" :key="b.id" class="admin-row badge-row">
          <view class="flex1 admin-main">
            <text class="dish-name">{{ badgeLabel(b.name) }}</text>
            <text class="muted row-sub">{{ b.type === 'unlock' ? t('首尝解锁') : t('累计') + ' · ' + t('需要 {n} 次', { n: b.required_count }) }}</text>
            <text class="muted badge-desc">{{ badgeDesc(b.description) }}</text>
          </view>
        </view>
      </view>
    </view>
    </view>

    <view v-if="showForm" class="mask" @tap="showForm = false" aria-role="button">
      <view class="sheet anim-pop" @tap.stop aria-role="button">
        <view class="sheet-grip"></view>
        <view class="row between sheet-head">
          <text class="title">{{ form.id ? t('编辑菜品') : t('新增菜品') }}</text>
          <view class="sheet-close" @tap="showForm = false" aria-role="button">✕</view>
        </view>
        <view class="field"><text class="label">{{ t('菜名') }}</text><input class="input" v-model="form.name" /></view>
        <view class="field">
          <text class="label">{{ t('分类') }}</text>
          <picker :range="categoryNames" @change="onCategoryChange">
            <view class="input picker-in">{{ categoryName(form.categoryId) }}</view>
          </picker>
        </view>
        <view class="row">
          <view class="field flex1" style="margin-right: 12rpx">
            <text class="label">{{ t('价格（元）') }}</text>
            <input class="input" type="digit" v-model="form.price" />
          </view>
          <view class="field flex1">
            <text class="label">{{ t('热量（kcal）') }}</text>
            <input class="input" type="digit" v-model="form.calories" />
          </view>
        </view>
        <view class="field">
          <text class="label">{{ t('状态') }}</text>
          <picker :range="statusLabels" @change="onStatusChange">
            <view class="input picker-in">{{ t(STATUS_LABEL[form.status]) }}</view>
          </picker>
        </view>
        <view class="field" v-if="form.status === 'pending'">
          <text class="label">{{ t('预计上架日期') }}</text>
          <input class="input" v-model="form.expectedDate" placeholder="2026-12-15" />
        </view>
        <view class="field">
          <text class="label">{{ t('标签') }}</text>
          <view class="tags">
            <text
              v-for="t in allTags"
              :key="t.id"
              :class="['tag', form.tagIds.indexOf(t.id) >= 0 ? 'tag-on' : '']"
              @tap="toggleTag(t.id)"
            >{{ tagLabel(t.name) }}</text>
          </view>
        </view>
        <view class="row sheet-actions">
          <view class="btn btn-ghost sheet-secondary" @tap="showForm = false" aria-role="button">{{ t('取消') }}</view>
          <view class="btn btn-primary sheet-primary" @tap="submitForm" aria-role="button">{{ t('保存') }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { STATUS_LABEL, BASE_URL } from '../../common/config.js'
import { t, useLocale } from '../../common/i18n.js'
import { badgeDesc, badgeLabel, catLabel, tagLabel } from '../../common/i18nData.js'
import { errMsg } from '../../common/util.js'
import { dn } from '../../common/dishNames.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('管理后台')

// 动效开关（与首页/我的同一份 storage）：关掉后 .no-anim 让全站 anim-* 失效
const noAnim = ref(false)
try {
  noAnim.value = uni.getStorageSync('noAnim') === true
} catch {
  noAnim.value = false
}

const dishes = ref([])
const categories = ref([])
const allTags = ref([])
const badgeRules = ref([])
const showForm = ref(false)
const newCategory = ref('')
const newTag = ref('')
const badgeName = ref('')
const badgeCount = ref('15')
const badgeTagIndex = ref(0)

const emptyForm = () => ({ id: null, name: '', categoryId: null, price: '', calories: '', status: 'on_sale', expectedDate: '', tagIds: [] })
const form = ref(emptyForm())

const statusOptions = [
  { label: '在售', value: 'on_sale' },
  { label: '待上架', value: 'pending' },
  { label: '已下架', value: 'off_sale' },
]
const statusLabels = computed(() => statusOptions.map((s) => t(s.label)))
const categoryNames = computed(() => categories.value.map((c) => catLabel(c.name)))
const tagNames = computed(() => allTags.value.map((tg) => tagLabel(tg.name)))
const badgeTagName = computed(() => (allTags.value[badgeTagIndex.value] ? tagLabel(allTags.value[badgeTagIndex.value].name) : t('选择标签')))

function toast(t) { uni.showToast({ title: t, icon: 'none' }) }
function categoryName(id) {
  const c = categories.value.find((x) => x.id === id)
  return c ? catLabel(c.name) : t('未分类')
}

function onCategoryChange(e) {
  const idx = Number(e.detail.value)
  form.value.categoryId = categories.value[idx] ? categories.value[idx].id : null
}
function onStatusChange(e) {
  form.value.status = statusOptions[Number(e.detail.value)].value
}
function onBadgeTagChange(e) {
  badgeTagIndex.value = Number(e.detail.value)
}
function toggleTag(id) {
  const i = form.value.tagIds.indexOf(id)
  if (i >= 0) form.value.tagIds.splice(i, 1)
  else form.value.tagIds.push(id)
}

function openForm(d) {
  if (d) {
    form.value = {
      id: d.id,
      name: d.name,
      categoryId: d.category_id,
      price: d.price,
      calories: d.calories == null ? '' : d.calories,
      status: d.status,
      expectedDate: d.expected_date || '',
      tagIds: (d.tags || []).map((t) => t.id),
    }
  } else {
    form.value = emptyForm()
  }
  showForm.value = true
}

async function load() {
  try {
    const [d, c, t, b] = await Promise.all([
      api.get('/api/dishes?status=on_sale,pending,off_sale'),
      api.get('/api/categories'),
      api.get('/api/tags'),
      api.get('/api/badges'),
    ])
    dishes.value = d.dishes || []
    categories.value = c.categories || []
    allTags.value = t.tags || []
    badgeRules.value = b.badges || []
  } catch (e) {
    toast(errMsg(e))
  }
}

async function submitForm() {
  if (!form.value.name.trim()) return toast(t('请填写菜名'))
  const payload = {
    name: form.value.name.trim(),
    categoryId: form.value.categoryId,
    price: Number(form.value.price) || 0,
    calories: form.value.calories === '' ? null : Number(form.value.calories),
    status: form.value.status,
    expectedDate: form.value.status === 'pending' ? form.value.expectedDate || null : null,
    tagIds: form.value.tagIds,
  }
  try {
    if (form.value.id) await api.put('/api/admin/dishes/' + form.value.id, payload)
    else await api.post('/api/admin/dishes', payload)
    showForm.value = false
    toast(t('已保存'))
    load()
  } catch (e) {
    toast(errMsg(e))
  }
}

async function removeDish(d) {
  const ok = await new Promise((r) =>
    uni.showModal({ title: t('删除菜品'), content: t('确定删除「{n}」？历史记录中的菜品会保留。', { n: dn(d.name) }), cancelText: t('取消'), confirmText: t('确定'),
      success: (res) => r(res.confirm) })
  )
  if (!ok) return
  try {
    await api.del('/api/admin/dishes/' + d.id)
    toast(t('已删除'))
    load()
  } catch (e) {
    toast(errMsg(e))
  }
}

async function addCategory() {
  if (!newCategory.value.trim()) return toast(t('请输入分类名'))
  try {
    await api.post('/api/admin/categories', { name: newCategory.value.trim() })
    newCategory.value = ''
    toast(t('已添加'))
    load()
  } catch (e) {
    toast(errMsg(e))
  }
}

async function addTag() {
  if (!newTag.value.trim()) return toast(t('请输入标签名'))
  try {
    await api.post('/api/admin/tags', { name: newTag.value.trim() })
    newTag.value = ''
    toast(t('已添加'))
    load()
  } catch (e) {
    toast(errMsg(e))
  }
}

async function addBadgeRule() {
  if (!badgeName.value.trim()) return toast(t('请输入勋章名称'))
  const tag = allTags.value[badgeTagIndex.value]
  if (!tag) return toast(t('请选择标签'))
  try {
    await api.post('/api/admin/badge-rules', {
      type: 'milestone',
      tagId: tag.id,
      requiredCount: Number(badgeCount.value) || 1,
      name: badgeName.value.trim(),
      description: t('累计确认吃过「{t}」标签菜品 {n} 次解锁', { t: tag.name, n: Number(badgeCount.value) || 1 }),
    })
    badgeName.value = ''
    toast(t('已添加'))
    load()
  } catch (e) {
    toast(errMsg(e))
  }
}

onShow(() => load())

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('Sushi Mate 管理后台'),
  path: '/pages/admin/admin',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('Sushi Mate 管理后台'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
/* 页头里的「＋ 新增」：金色胶囊，深蓝底上最显眼的一个动作 */
.head-add {
  font-size: 26rpx;
  font-weight: 700;
  color: #4a3208;
  background: linear-gradient(135deg, #f7d58b, #e0a93b);
  border-radius: 999rpx;
  padding: 10rpx 28rpx;
  box-shadow: 0 6rpx 16rpx rgba(18, 40, 107, 0.28);
  flex-shrink: 0;
}

.admin-row { display: flex; align-items: center; padding: 22rpx 0; border-bottom: 1rpx solid #f1f3f8; }
.admin-row:last-child { border-bottom: none; }
.admin-main { min-width: 0; }
.dish-thumb { width: 104rpx; height: 104rpx; border-radius: 18rpx; margin-right: 20rpx; flex-shrink: 0; background: #f4f6fa; }
.dish-thumb-none { display: flex; align-items: center; justify-content: center; }
.dish-thumb-txt { font-size: 44rpx; }
.admin-title-row { align-items: center; }
/* 菜名：最多两行，第三行省略。原来的单行 ellipsis 会把「三文鱼寿」后面截掉 */
.dish-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #14213d;
  flex: 1;
  min-width: 0;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.row-sub { display: block; margin-top: 6rpx; }
/* 状态单独做成胶囊：原来和价格挤在一行，被两个按钮一压就折行 */
.st-pill {
  flex-shrink: 0;
  font-size: 22rpx;
  border-radius: 999rpx;
  padding: 2rpx 14rpx;
  margin-left: 12rpx;
}
.st-on_sale { background: #eaf7ee; color: #1f7a33; }
.st-pending { background: #fff4e6; color: #b4460a; }
.st-off_sale { background: #eef1f7; color: #6b7488; }

/* 行内动作：描边小按钮。原来两个蓝色/红色文字链接紧挨着，一眼分不清哪个危险。
   宽度写死，避免 H5 里 <view> 默认 block 把整行撑满 */
.row-btn {
  flex-shrink: 0;
  width: 96rpx;
  text-align: center;
  font-size: 24rpx;
  color: #1b3fa0;
  border: 2rpx solid #c3d0f2;
  background: #f4f7fd;
  border-radius: 999rpx;
  padding: 8rpx 0;
  margin-left: 10rpx;
}
.row-btn-danger { color: #a8443f; border-color: #f0c9c9; background: #fdf6f6; }

.badge-row { align-items: flex-start; }
.badge-desc { display: block; margin-top: 8rpx; font-size: 23rpx; line-height: 1.6; }

.field { margin-bottom: 24rpx; }
.field:last-child { margin-bottom: 0; }
.label { display: block; font-size: 26rpx; font-weight: 600; color: #14213d; margin-bottom: 12rpx; }
.add-row { margin-top: 16rpx; }
.add-btn { margin-left: 12rpx; flex-shrink: 0; }
.count-in { width: 160rpx; flex-shrink: 0; text-align: center; }
/* picker 伪装成输入框：补上右侧箭头，不然看不出能点 */
.picker-in { position: relative; }
.picker-in::after {
  content: '▾';
  position: absolute; right: 24rpx; top: 50%;
  transform: translateY(-50%);
  font-size: 24rpx; color: #9aa2b4;
}

.tags { display: flex; flex-wrap: wrap; }
.tags > .tag { margin: 0 12rpx 12rpx 0; }
.tag-on { background: linear-gradient(135deg, #2448b0, #12286b); color: #fff; font-weight: 600; box-shadow: 0 4rpx 12rpx rgba(27, 63, 160, 0.22); }

.mask {
  position: fixed; left: 0; top: 0; right: 0; bottom: 0;
  background: rgba(10, 16, 34, 0.5); display: flex; align-items: flex-end; z-index: 99;
}
.sheet {
  width: 100%; background: #fff; border-radius: 32rpx 32rpx 0 0;
  padding: 20rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
  box-sizing: border-box; max-height: 88vh; overflow-y: auto;
}
.sheet-grip { width: 72rpx; height: 8rpx; border-radius: 999rpx; background: #d6dbe6; margin: 0 auto 20rpx; }
.sheet-head { margin-bottom: 24rpx; }
.sheet-close {
  width: 56rpx; height: 56rpx; border-radius: 50%; background: #f4f6fa;
  display: flex; align-items: center; justify-content: center;
  font-size: 26rpx; color: #6b7488; flex-shrink: 0;
}
.sheet-actions { margin-top: 28rpx; }
.sheet-secondary { flex: 1; margin-right: 16rpx; }
.sheet-primary { flex: 2; }
</style>
