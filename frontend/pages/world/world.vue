<template>
  <view class="page" :class="{ 'no-anim': noAnim }">
    <!-- 页头：深蓝细条 + 标题 + 当前范围。搜索卡压在页头上，露出浮起层次 -->
    <view class="lk-head">
      <text class="lk-head-title">{{ t('七地区世界菜单') }}</text>
      <text class="lk-head-sub">{{ scopeText }}</text>
    </view>

    <view class="lk-body">
      <!-- 顶部搜索 -->
      <view class="card search-card anim-card">
        <view class="row">
          <input
            class="input flex1"
            v-model="search"
            :placeholder="t('搜菜名 / 食材，如 三文鱼、tuna、鮭魚')"
            confirm-type="search"
            @confirm="reload"
          />
          <view class="btn btn-sm btn-primary search-btn" @tap="reload" aria-role="button">{{ t('搜索') }}</view>
          <!-- 语言开关：原来只有首页有，用户在菜单页想切语言找不到入口 -->
          <lang-switch />
        </view>
        <view v-if="search" class="row between stats">
          <text class="muted">{{ t('搜索：{q}', { q: search }) }}</text>
          <text class="clear-link" @tap="clearSearch" aria-role="button">{{ t('清除') }}</text>
        </view>
      </view>

      <!-- 地区切换 -->
      <scroll-view scroll-x class="chips" :show-scrollbar="false">
        <view :class="['chip', region === 'ALL' ? 'active' : '']" @tap="setRegion('ALL')" aria-role="button">
          {{ t('全部 {n}', { n: total }) }}
        </view>
        <view
          v-for="r in regions"
          :key="r.code"
          :class="['chip', region === r.code ? 'active' : '']"
          @tap="setRegion(r.code)" aria-role="button"
        >{{ regionLabel(r.code, r.name) }} {{ r.count }}</view>
      </scroll-view>

      <!-- 分类 -->
      <scroll-view scroll-x class="chips" :show-scrollbar="false">
        <view :class="['chip', 'chip-sm', category === '' ? 'active' : '']" @tap="setCategory('')" aria-role="button">{{ t('全部分类') }}</view>
        <view
          v-for="c in categories"
          :key="c.name"
          :class="['chip', 'chip-sm', category === c.name ? 'active' : '']"
          @tap="setCategory(c.name)" aria-role="button"
        >{{ c.label || catLabel(c.name) }} {{ c.count }}</view>
      </scroll-view>

      <view v-if="loading" class="empty">{{ t('加载中…') }}</view>
      <view v-else-if="!dishes.length" class="empty-state">
        <view class="empty-ico">🌏</view>
        <text class="empty-txt">{{ t('没有找到菜品') }}</text>
        <text class="empty-sub">{{ t('换个地区，或者把关键词删掉') }}</text>
      </view>

      <!-- 菜品网格：.grid 本身就是 flex 布局，直接叠 .anim-list（它的 > view 阶梯延迟照常生效） -->
      <view v-else class="grid anim-list">
        <view v-for="d in dishes" :key="d.id" class="dish" @tap="openDish(d)" aria-role="button">
          <view class="thumb-box">
            <image v-if="d.image" :src="BASE_URL + d.image" mode="aspectFill" class="thumb" lazy-load />
            <view v-else class="thumb thumb-none">
              <text class="thumb-none-txt">{{ regionLabel(d.region_code, d.region) }}</text>
              <text class="thumb-none-sub">{{ t('无单品图') }}</text>
            </view>
            <view class="region-badge">{{ regionLabel(d.region_code, d.region) }}</view>
          </view>
          <view class="dish-body">
            <text class="dish-name">{{ dnWorld(d).main }}</text>
            <text v-if="dnWorld(d).sub" class="dish-zh">{{ dnWorld(d).sub }}</text>
            <!-- 价格行：当地币种在上（红色大数字），折合人民币在下（灰小字）。
                 原来两个挤在同一行，双列窄卡里换行很乱 -->
            <view class="price-row">
              <text class="price"><text class="price-unit">¥</text>{{ d.price_cny }}</text>
              <text class="cny">{{ d.price_display }}</text>
            </view>
            <text class="cat-txt">{{ catLabel(d.category) }}</text>
          </view>
        </view>
      </view>

      <!-- 分页加载 -->
      <view v-if="dishes.length" class="load-more">
        <text v-if="loadingMore" class="muted">{{ t('加载中…') }}</text>
        <text v-else-if="hasMore" class="more-link" @tap="loadMore" aria-role="button">{{ t('加载更多（{a}/{b}）', { a: dishes.length, b: matched }) }}</text>
        <text v-else class="muted">{{ t('已全部加载 {n} 道', { n: dishes.length }) }}</text>
      </view>
    </view>

    <!-- 详情 -->
    <view v-if="detail" class="mask" @tap="detail = null" aria-role="button">
      <view class="sheet anim-pop" @tap.stop aria-role="button">
        <view class="sheet-grip"></view>
        <image v-if="detail.image" :src="BASE_URL + detail.image" mode="aspectFit" class="detail-img" />
        <view class="row between">
          <text class="title">{{ dnWorld(detail).main }}</text>
          <text class="sheet-close" @tap="detail = null" aria-role="button">✕</text>
        </view>
        <text v-if="dnWorld(detail).sub" class="detail-zh">{{ dnWorld(detail).sub }}</text>
        <view class="detail-meta">
          <text class="tag tag-region">{{ detail.region }}</text>
          <text class="tag">{{ catLabel(detail.category) }}</text>
        </view>
        <view class="detail-price">
          <view class="dp-item">
            <text class="dp-num">{{ detail.price_display }}</text>
            <text class="dp-label">{{ t('当地售价') }}</text>
          </view>
          <view class="dp-item">
            <text class="dp-num price"><text class="price-unit">¥</text>{{ detail.price_cny }}</text>
            <text class="dp-label">{{ t('折合人民币') }}</text>
          </view>
        </view>

        <view v-if="detail.ingredients || detail.forms || detail.flavors" class="soft kv-box">
          <view v-if="detail.ingredients" class="kv">
            <text class="kv-k">{{ t('食材') }}</text>
            <text class="kv-v">{{ labelOf(detail.ingredients, ING_ZH) }}</text>
          </view>
          <view v-if="detail.forms" class="kv">
            <text class="kv-k">{{ t('形态') }}</text>
            <text class="kv-v">{{ labelOf(detail.forms, FORM_ZH) }}</text>
          </view>
          <view v-if="detail.flavors" class="kv">
            <text class="kv-k">{{ t('风味') }}</text>
            <text class="kv-v">{{ labelOf(detail.flavors, FLAVOR_ZH) }}</text>
          </view>
        </view>

        <view v-if="siblings.length" class="sib-box">
          <text class="sib-title">{{ sibTitle }}</text>
          <view v-for="(s, i) in allSiblings" :key="i" class="sib-row">
            <text :class="['sib-region', s.isSelf ? 'sib-self' : '']">{{ s.region }}</text>
            <text class="sib-name">{{ dnWorld(s).main }}</text>
            <text class="sib-price">{{ s.price_display }}</text>
            <text class="sib-cny">¥{{ s.price_cny }}</text>
            <text v-if="s.isSelf" class="sib-flag">{{ t('本页') }}</text>
            <text v-else-if="s.flavorMatch === false" class="sib-flag sib-flag-diff">{{ t('口味不同') }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onReachBottom, onShow } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { BASE_URL } from '../../common/config.js'
import { errMsg, splitList } from '../../common/util.js'
import { locale, t, useLocale } from '../../common/i18n.js'
import { dnWorld } from '../../common/dishNames.js'
import { catLabel, regionLabel } from '../../common/i18nData.js'

// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('七地区世界菜单')

// 动效开关（与首页/我的同一份 storage）：关掉后 .no-anim 让全站 anim-* 失效
const noAnim = ref(false)
try {
  noAnim.value = uni.getStorageSync('noAnim') === true
} catch {
  noAnim.value = false
}

const PAGE_SIZE = 60

const regions = ref([])
const total = ref(0)
const withImage = ref(0)
const region = ref('ALL')
const category = ref('')
const search = ref('')
const dishes = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const matched = ref(0)
const hasMore = ref(false)
const detail = ref(null)
const detailLoading = ref(false)
const siblings = ref([])
const siblingsTotal = ref(0)

// 三张独立字典：食材 / 形态 / 风味，避免混表后同名 key 互相覆盖
const ING_ZH = {
  salmon: '三文鱼', tuna: '金枪鱼', shrimp: '虾', squid: '鱿鱼', octopus: '章鱼',
  egg: '鸡蛋', mackerel: '鲭鱼', yellowtail: '鰤鱼', eel: '鳗鱼', crab: '蟹',
  scallop: '扇贝', clam: '蛤蜊', ark_shell: '赤贝', uni: '海胆', roe: '鱼卵',
  ikura: '鲑鱼卵', herring: '鲱鱼', bonito: '鲣鱼', bream: '鲷鱼', flounder: '比目鱼',
  beef: '牛肉', chicken: '鸡肉', pork: '猪肉', ham: '火腿', cheese: '奶酪',
  avocado: '牛油果', cucumber: '黄瓜', onion: '洋葱', seaweed: '海苔', natto: '纳豆',
  corn: '玉米', tofu: '豆腐', inari: '豆皮', rice: '米饭', noodle: '面',
  udon: '乌冬', soysauce: '酱油', miso: '味噌', mayo: '蛋黄酱', wasabi: '芥末',
  ginger: '姜', garlic: '蒜', sesame: '芝麻', tomato: '番茄', lettuce: '生菜',
  potato: '土豆', pumpkin: '南瓜', mushroom: '蘑菇', asparagus: '芦笋',
  mentaiko: '明太子', radish: '萝卜', okra: '秋葵', yam: '山药', beef_galbi: '牛肋排',
}
const FORM_ZH = {
  nigiri: '握寿司', gunkan: '军舰', maki: '卷类', temaki: '手卷', tsutsumi: '海苔包',
  sashimi: '刺身', aburi: '炙烤', salad: '沙拉', soup: '汤', ramen: '拉面',
  donburi: '盖饭', dessert: '甜点', drink: '饮料', set: '套餐', platter: '拼盘',
  wrap: '手卷', oshisushi: '押寿司', inari: '豆皮寿司', bowl: '丼',
}
const FLAVOR_ZH = {
  spicy: '辣', grilled: '烤', fried: '炸', sweet: '甜', salty: '咸', sour: '酸',
  creamy: '奶香', smoky: '烟熏', fresh: '鲜', savory: '咸鲜', light: '清爽',
}

// 标签字典：中文用原字典，英文直接把 key 原样显示（key 本身就是英文单词），
// 只有少数几个需要换成人话（soysauce → soy sauce 之类）。
const ING_EN = {
  soysauce: 'soy sauce', ark_shell: 'ark shell', beef_galbi: 'beef galbi',
  roe: 'roe', ikura: 'salmon roe', mentaiko: 'mentaiko',
}
function labelOf(s, dict) {
  const en = locale.value === 'en'
  return splitList(s)
    .map((k) => (en ? ING_EN[k] || k.replace(/_/g, ' ') : dict[k] || k))
    .join(en ? ', ' : '、')
}

// 审计修复：库里分类简繁各存一份（握寿司 379 / 握壽司 173），中文模式是两个词，
// 英文翻译后完全同名，chip 会重复出现「Nigiri 379」「Nigiri 173」。
// 英文模式按译文聚合成一个 chip，把多个原值用逗号拼进 name，后端支持多值筛选。
function mergeByLabel(list) {
  if (locale.value !== 'en') return list.map((c) => ({ ...c, label: catLabel(c.name) }))
  const m = new Map()
  for (const c of list) {
    const lb = catLabel(c.name)
    const cur = m.get(lb)
    if (cur) {
      cur.count += c.count
      cur.name += ',' + c.name
    } else {
      m.set(lb, { name: c.name, label: lb, count: c.count })
    }
  }
  return [...m.values()].sort((a, b) => b.count - a.count)
}

const categories = computed(() => {
  if (region.value === 'ALL') {
    const m = new Map()
    for (const r of regions.value) {
      for (const c of r.categories || []) {
        m.set(c.name, (m.get(c.name) || 0) + c.count)
      }
    }
    return mergeByLabel([...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count))
  }
  const r = regions.value.find((x) => x.code === region.value)
  return mergeByLabel(r ? r.categories || [] : [])
})

// 顶部统计：切换地区/分类/搜索后必须反映「当前范围」，否则用户会以为筛选没生效
const scopeText = computed(() => {
  const parts = []
  if (region.value !== 'ALL') {
    const r = regions.value.find((x) => x.code === region.value)
    parts.push(r ? regionLabel(r.code, r.name) : region.value)
  }
  // category.value 在英文模式下可能是「握寿司,握壽司」这种多值串（多个原分类聚合成一个 chip），
  // 直接 catLabel 会把原始中文露出来，所以拆开、各自翻译、去重后再拼。
  if (category.value) {
    const labels = [...new Set(category.value.split(',').map((x) => catLabel(x.trim())).filter(Boolean))]
    parts.push(labels.join(' / '))
  }
  if (search.value.trim()) parts.push('“' + search.value.trim() + '”')
  if (!parts.length) {
    return t('七地区共 {n} 道 · 有图 {m} 道', { n: total.value, m: withImage.value })
  }
  return t('{s} 共 {n} 道', { s: parts.join(' · '), n: matched.value })
})

// 比价标题：条数不固定，拆成两条完整句子而不是拼字符串 —— 英文语序拼不出来
const sibTitle = computed(() => {
  const n = siblingPlaces.value
  if (siblingsHidden.value > 0) {
    return t('同食材同形态 · 跨地区比价（共 {n} 地，只显示最便宜 {m} 条）', { n, m: siblings.value.length })
  }
  return t('同食材同形态 · 跨地区比价（共 {n} 地）', { n })
})

// 后端一次最多给 20 条对照，siblingsTotal 是真实条数（最多的一组有 49 行）
const siblingPlaces = computed(() => (siblingsTotal.value > 0 ? siblingsTotal.value + 1 : siblings.value.length + 1))
const siblingsHidden = computed(() => Math.max(0, siblingsTotal.value - siblings.value.length))

const allSiblings = computed(() => {
  if (!detail.value) return []
  const self = {
    region: detail.value.region,
    name: detail.value.name,
    name_zh: detail.value.name_zh,
    price_display: detail.value.price_display,
    price_cny: detail.value.price_cny,
    isSelf: true,
  }
  // 价格可能为空（询价 / 停售），空的排到最后，别让 NaN 把顺序打乱
  const key = (x) => (x.price_cny == null ? Number.POSITIVE_INFINITY : Number(x.price_cny))
  return [self, ...siblings.value].sort((a, b) => key(a) - key(b))
})

function buildQuery(offset) {
  const params = []
  if (region.value !== 'ALL') params.push('region=' + encodeURIComponent(region.value))
  if (category.value) params.push('category=' + encodeURIComponent(category.value))
  if (search.value.trim()) params.push('search=' + encodeURIComponent(search.value.trim()))
  params.push('limit=' + PAGE_SIZE)
  params.push('offset=' + offset)
  return '/api/world/dishes?' + params.join('&')
}

function setRegion(code) {
  region.value = code
  category.value = ''
  reload()
}
function setCategory(name) {
  category.value = name
  reload()
}
function clearSearch() {
  search.value = ''
  reload()
}
function reload() {
  loadDishes(true)
}

async function loadMeta() {
  try {
    const data = await api.get('/api/world/meta')
    regions.value = data.regions || []
    total.value = data.total || 0
    withImage.value = data.withImage || 0
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

async function loadDishes(reset) {
  if (reset) {
    loading.value = true
    dishes.value = []
    hasMore.value = false
    matched.value = 0
  } else {
    if (loadingMore.value || !hasMore.value) return
    loadingMore.value = true
  }
  try {
    const data = await api.get( buildQuery(reset ? 0 : dishes.value.length) )
    const rows = data.dishes || []
    dishes.value = reset ? rows : dishes.value.concat(rows)
    matched.value = Number(data.total) || dishes.value.length
    hasMore.value = dishes.value.length < matched.value && rows.length > 0
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function loadMore() {
  loadDishes(false)
}

async function openDish(d) {
  // 先用列表项立即渲染，避免点击后空白等待
  detail.value = d
  siblings.value = []
  siblingsTotal.value = 0
  detailLoading.value = true
  try {
    const data = await api.get('/api/world/dishes/' + d.id)
    // 接口返回 { dish, siblings, siblingsTotal }，详情必须用 dish（列表项可能缺字段）
    if (data && data.dish) detail.value = data.dish
    siblings.value = (data && data.siblings) || []
    siblingsTotal.value = (data && data.siblingsTotal) || 0
  } catch (e) {
    /* 详情拉取失败时保留列表项数据，不打断浏览 */
  } finally {
    detailLoading.value = false
  }
}

onShow(() => {
  loadMeta()
  if (!dishes.value.length) loadDishes(true)
})

onReachBottom(() => {
  loadMore()
})

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('7 个地区 1,525 道菜，看看你那边的菜单'),
  path: '/pages/world/world',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('7 个地区 1,525 道菜，看看你那边的菜单'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
.search-card { padding-bottom: 26rpx; }
.search-btn { margin-left: 16rpx; flex-shrink: 0; }
/* 语言开关和搜索按钮之间的呼吸位 */
.row > .lang-btn { margin-left: 16rpx; }
.stats { margin-top: 14rpx; }
.clear-link { color: #1b3fa0; font-size: 24rpx; font-weight: 600; }

.chips { white-space: nowrap; margin: 4rpx 0 12rpx; }
.chip {
  display: inline-block; padding: 12rpx 26rpx; margin: 0 12rpx 8rpx 0;
  border-radius: 999rpx; background: #ffffff; color: #55607a; font-size: 25rpx;
  box-shadow: 0 2rpx 8rpx rgba(18, 40, 107, 0.05);
}
.chip.active { background: linear-gradient(135deg, #2448b0, #12286b); color: #fff; box-shadow: 0 4rpx 12rpx rgba(27, 63, 160, 0.28); }
.chip-sm { padding: 8rpx 20rpx; font-size: 24rpx; }

.grid { display: flex; flex-wrap: wrap; justify-content: space-between; }
.dish {
  width: 48.6%; background: #fff; border-radius: 30rpx; overflow: hidden;
  margin-bottom: 20rpx; box-shadow: 0 10rpx 30rpx rgba(18, 40, 107, 0.07);
}
.thumb-box { position: relative; width: 100%; height: 260rpx; background: #f4f6fa; }
.thumb { width: 100%; height: 260rpx; display: block; }
.thumb-none { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #eef1f7; }
.thumb-none-txt { font-size: 26rpx; color: #6b7488; font-weight: 600; }
.thumb-none-sub { font-size: 24rpx; color: #9aa2b4; margin-top: 6rpx; }
/* 地区徽章：深蓝实底 + 白字，比半透明黑底干净 */
.region-badge {
  position: absolute; left: 14rpx; top: 14rpx; padding: 6rpx 18rpx;
  border-radius: 999rpx; background: #1b3fa0; color: #fff; font-size: 22rpx; font-weight: 600;
  box-shadow: 0 4rpx 12rpx rgba(18, 40, 107, 0.3);
}
.dish-body { padding: 18rpx 20rpx 22rpx; }
.dish-name {
  display: block; font-size: 28rpx; font-weight: 700; color: #14213d; line-height: 1.35;
  height: 76rpx; overflow: hidden;
}
.dish-zh {
  display: block; font-size: 23rpx; color: #6b7488; margin-top: 4rpx;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
/* 价格行：折合人民币是红色大数字（用户真正会拿去比的那个），当地币种是灰小字 */
.price-row { display: flex; align-items: baseline; margin-top: 12rpx; }
.cny { font-size: 22rpx; color: #9aa2b4; margin-left: 12rpx; }
.cat-txt { display: block; font-size: 22rpx; color: #9aa2b4; margin-top: 8rpx; }

.load-more { text-align: center; padding: 24rpx 0 40rpx; }
.more-link { color: #1b3fa0; font-size: 26rpx; font-weight: 600; }

.mask {
  position: fixed; left: 0; top: 0; right: 0; bottom: 0;
  background: rgba(10, 16, 34, 0.5); display: flex; align-items: flex-end; z-index: 9999;
}
.sheet {
  width: 100%; background: #fff; border-radius: 32rpx 32rpx 0 0;
  padding: 20rpx 32rpx calc(40rpx + env(safe-area-inset-bottom));
  box-sizing: border-box; max-height: 82vh; overflow-y: auto;
}
.sheet-grip {
  width: 72rpx; height: 8rpx; border-radius: 999rpx; background: #d6dbe6;
  margin: 0 auto 20rpx;
}
.sheet-close {
  width: 56rpx; height: 56rpx; border-radius: 50%; background: #f4f6fa;
  display: flex; align-items: center; justify-content: center;
  font-size: 26rpx; color: #6b7488; flex-shrink: 0;
}
.detail-img {
  width: 460rpx; height: 340rpx; max-width: 100%; display: block; margin: 0 auto 24rpx;
  border-radius: 24rpx; background: #f4f6fa;
}
.detail-zh { display: block; font-size: 26rpx; color: #6b7488; margin-top: 6rpx; }
.detail-meta { margin: 16rpx 0; }
.tag-region { background: #fff0f0; color: #c92a2a; }
.detail-price { display: flex; background: #f4f6fa; border-radius: 20rpx; padding: 24rpx 0; margin: 10rpx 0 20rpx; }
.dp-item { flex: 1; display: flex; flex-direction: column; align-items: center; }
.dp-item + .dp-item { border-left: 1rpx solid #e6eaf2; }
.dp-num { font-size: 34rpx; font-weight: 800; color: #14213d; }
.dp-label { font-size: 24rpx; color: #6b7488; margin-top: 6rpx; }
.kv-box { margin-bottom: 4rpx; }
.kv { display: flex; padding: 8rpx 0; }
.kv-k { width: 90rpx; font-size: 24rpx; color: #6b7488; flex-shrink: 0; }
.kv-v { flex: 1; font-size: 24rpx; color: #55607a; }
.sib-box { margin-top: 20rpx; padding-top: 20rpx; border-top: 1rpx solid #eaeef4; }
.sib-title { display: block; font-size: 24rpx; font-weight: 700; color: #14213d; margin-bottom: 12rpx; }
.sib-row { display: flex; align-items: center; padding: 12rpx 0; border-bottom: 1rpx dashed #eef1f7; }
.sib-region { width: 100rpx; font-size: 24rpx; color: #6b7488; flex-shrink: 0; }
.sib-self { color: #1b3fa0; font-weight: 700; }
.sib-name { flex: 1; font-size: 23rpx; color: #55607a; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.sib-price { font-size: 24rpx; color: #6b7488; margin: 0 16rpx; }
.sib-cny { font-size: 24rpx; font-weight: 700; color: #d9363e; width: 90rpx; text-align: right; }
.sib-flag { font-size: 22rpx; color: #1b3fa0; border: 1rpx solid #c3d0f2; border-radius: 6rpx; padding: 0 8rpx; margin-left: 8rpx; }
.sib-flag-diff { color: #6b7488; border-color: #e2e5ea; }
</style>
