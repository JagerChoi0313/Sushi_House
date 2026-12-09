<template>
  <view class="lk-page" :class="{ 'no-anim': noAnim }">
    <!-- 深蓝 banner：头像 + 昵称 + 四项数据，与导航栏连成一片 -->
    <view class="lk-hero">
      <view class="row">
        <view class="avatar">{{ avatarChar }}</view>
        <view class="flex1" style="margin-left: 22rpx">
          <text class="nick">{{ user.nickname || user.username }}</text>
          <text class="nick-sub">@{{ user.username }} · {{ user.role === 'admin' ? t('管理员') : t('食客') }}</text>
        </view>
        <lang-switch dark />
      </view>
      <!-- 四项数据加竖分隔线：原来四个数字挤在一起，看不出是四格 -->
      <view class="row stats">
        <view class="stat" @tap="goHistory" aria-role="button">
          <text class="stat-num">{{ stats.mealCount }}</text>
          <text class="stat-lb">{{ t('用餐') }}</text>
        </view>
        <view class="stat" @tap="goPlan" aria-role="button">
          <text class="stat-num">{{ stats.planCount }}</text>
          <text class="stat-lb">{{ t('计划') }}</text>
        </view>
        <view class="stat" @tap="goEncyclopedia" aria-role="button">
          <text class="stat-num">{{ stats.unlocked }}</text>
          <text class="stat-lb">{{ t('解锁') }}</text>
        </view>
        <view class="stat" @tap="goEncyclopedia" aria-role="button">
          <text class="stat-num">{{ stats.badgeCount }}</text>
          <text class="stat-lb">{{ t('勋章') }}</text>
        </view>
      </view>
    </view>

    <view class="lk-sheet">
      <!-- 主导航：最常用，排在最上面 -->
      <view class="card">
        <view class="cell" @tap="goHistory" aria-role="button">
          <text class="cell-ico ico-blue">📜</text>
          <text class="cell-label">{{ t('用餐历史') }}</text>
          <text class="cell-value">{{ t('{n} 条', { n: stats.mealCount }) }}</text>
          <text class="cell-arrow">›</text>
        </view>
        <view class="cell" @tap="goPlan" aria-role="button">
          <text class="cell-ico ico-gold">🧾</text>
          <text class="cell-label">{{ t('推荐计划') }}</text>
          <text class="cell-value">{{ t('{n} 条', { n: stats.planCount }) }}</text>
          <text class="cell-arrow">›</text>
        </view>
        <view class="cell" @tap="goEncyclopedia" aria-role="button">
          <text class="cell-ico ico-blue">📖</text>
          <text class="cell-label">{{ t('图鉴与勋章') }}</text>
          <text class="cell-value">{{ stats.unlocked }} / {{ stats.badgeCount }}</text>
          <text class="cell-arrow">›</text>
        </view>
        <view class="cell" @tap="goWorld" aria-role="button">
          <text class="cell-ico ico-gold">🌏</text>
          <text class="cell-label">{{ t('七地区世界菜单') }}</text>
          <text class="cell-value">{{ t('1525 道') }}</text>
          <text class="cell-arrow">›</text>
        </view>
      </view>

      <!-- 口味偏好：图例放在标题下面，标签只保留 3 种颜色（喜欢绿 / 忌口+过敏红 / 不喜欢灰），
           原来五种颜色混在一屏里，看不出哪个是「已选」 -->
      <view class="card">
        <view class="row between">
          <text class="section-title">{{ t('口味偏好与忌口') }}</text>
          <view class="btn btn-sm btn-primary" @tap="savePrefs" aria-role="button">{{ t('保存偏好') }}</view>
        </view>
        <view class="pref-legend">
          <text class="legend-item lg-like">{{ t('喜欢') }}</text>
          <text class="legend-item lg-dislike">{{ t('不喜欢') }}</text>
          <text class="legend-item lg-avoid">{{ t('忌口') }}</text>
          <text class="legend-item lg-allergy">{{ t('过敏') }}</text>
          <text class="legend-tip">{{ t('点标签切换') }}</text>
        </view>
        <view class="tags">
          <text v-for="tg in tags" :key="tg.id" :class="['tag', 'pref-tag', prefClass(tg)]" @tap="choosePref(tg)" aria-role="button">
            {{ tagLabel(tg.name) }}<text v-if="tg.preference" class="pref-mark">{{ t(PREF_LABEL[tg.preference]) }}</text>
          </text>
        </view>
      </view>

      <!-- 账号：昵称 + 密码合进一张卡，密码默认折叠（多数人不会天天改） -->
      <view class="card">
        <text class="section-title">{{ t('账号') }}</text>
        <view class="row">
          <input class="input flex1" v-model="nickname" :placeholder="t('昵称')" />
          <view class="btn btn-sm btn-primary" style="margin-left: 16rpx" @tap="saveNickname" aria-role="button">{{ t('保存') }}</view>
        </view>
        <view class="row between pwd-head" @tap="showPwd = !showPwd" aria-role="button">
          <text class="cell-label">{{ t('修改密码') }}</text>
          <text class="fold-arrow" :class="{ up: showPwd }">⌄</text>
        </view>
        <view v-if="showPwd">
          <input class="input" v-model="oldPwd" password :placeholder="t('原密码')" style="margin-bottom: 16rpx" />
          <input class="input" v-model="newPwd" password :placeholder="t('新密码（至少 6 位）')" />
          <view class="btn btn-ghost" style="margin-top: 16rpx" @tap="changePwd" aria-role="button">{{ t('确认修改') }}</view>
        </view>
      </view>

      <!-- 设置：三个开关类合并成一张卡，每行一条 cell。原来三张卡长得一样，分不出主次 -->
      <view class="card">
        <text class="section-title">{{ t('设置') }}</text>
        <view class="cell cell-block">
          <text class="cell-label">{{ t('语言') }}</text>
          <view class="lang-row">
            <view
              v-for="l in LOCALES"
              :key="l.key"
              :class="['lang-chip', locale === l.key ? 'lang-on' : '']"
              @tap="pickLocale(l.key)"
              aria-role="button"
              :aria-label="'switch language to ' + l.label"
            >{{ l.label }}</view>
          </view>
          <text class="cell-note">{{ t('界面文字用哪种语言。菜名和商家信息不翻译。') }}</text>
        </view>
        <view class="cell" @tap="toggleAnim" aria-role="button" :aria-label="t('切换界面动效')">
          <view class="flex1">
            <text class="cell-label">{{ t('界面动效') }}</text>
            <text class="cell-note">{{ t('列表进场、加载闪动这类动画。觉得晃眼可以关掉。') }}</text>
          </view>
          <view :class="['sw', noAnim ? '' : 'sw-on']">
            <view class="sw-dot" :style="{ transform: noAnim ? 'translateX(0)' : 'translateX(40rpx)' }"></view>
          </view>
        </view>
        <view class="cell" @tap="toggleTier" aria-role="button" :aria-label="t('切换是否显示系统评级')">
          <view class="flex1">
            <text class="cell-label">{{ t('显示系统评级') }}</text>
            <text class="cell-note">{{ t('关掉后不再显示「很棒 / 不错 / 一般」这类档位和分数。预算、热量、口味匹配照常显示，评分数据一条不删。') }}</text>
          </view>
          <view :class="['sw', showTier ? 'sw-on' : '']">
            <view class="sw-dot" :style="{ transform: showTier ? 'translateX(40rpx)' : 'translateX(0)' }"></view>
          </view>
        </view>
      </view>

      <view v-if="user.role === 'admin'" class="card admin-card" @tap="goAdmin" aria-role="button">
        <text class="cell-ico ico-blue">🛠️</text>
        <text class="cell-label">{{ t('管理后台') }}</text>
        <text class="cell-value">{{ t('菜品 / 标签 / 勋章') }}</text>
        <text class="cell-arrow">›</text>
      </view>

      <view class="btn btn-ghost logout" @tap="logout" aria-role="button">{{ t('退出登录') }}</view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { api } from '../../common/api.js'
import { PREF_LABEL } from '../../common/config.js'
import { errMsg } from '../../common/util.js'
import { showTier, syncShowTier, toggleShowTier } from '../../common/uiPrefs.js'
import { LOCALES, locale, setLocale, t, useLocale } from '../../common/i18n.js'
import { tagLabel } from '../../common/i18nData.js'
// 语言：切页时同步 storage 并重刷导航栏 / tabBar 文案
useLocale('我的')

const user = ref({})
const stats = ref({ mealCount: 0, planCount: 0, unlocked: 0, badgeCount: 0 })
const nickname = ref('')
const tags = ref([])
const oldPwd = ref('')
const newPwd = ref('')
// 改密码默认折叠：多数人不会天天改，摊开两个输入框会把这张卡撑得很长
const showPwd = ref(false)
// 头像首字：中文取首字，英文取首字母大写（'食' 在英文界面下不该出现）
const avatarChar = computed(() => {
  const n = (user.value.nickname || user.value.username || '').trim()
  if (!n) return 'S'
  return locale.value === 'en' ? n[0].toUpperCase() : n[0]
})

// 审计 B7：动效开关。默认开；关掉后所有 .anim-* 类都不生效（见 App.vue 的 .no-anim）。
const noAnim = ref(false)
function syncNoAnim() {
  try {
    noAnim.value = uni.getStorageSync('noAnim') === true
  } catch {
    noAnim.value = false
  }
}
syncNoAnim()
function toggleAnim() {
  noAnim.value = !noAnim.value
  try {
    uni.setStorageSync('noAnim', noAnim.value)
  } catch {
    /* 存不进去也不影响本次 */
  }
  uni.showToast({ title: noAnim.value ? t('已关闭动效') : t('已开启动效'), icon: 'none' })
}

// 审计 B4：评级显示开关（与动效开关同一套存取方式，见 common/uiPrefs.js）
syncShowTier()
function toggleTier() {
  toggleShowTier()
}

// 语言切换：只写 storage，页面因为 t() 读的是同一个 ref 会立刻重渲染
function pickLocale(k) {
  setLocale(k)
  uni.showToast({ title: k === 'en' ? 'Switched to English' : '已切回中文', icon: 'none' })
}

function prefClass(tg) {
  if (!tg.preference) return ''
  return 'pref-' + tg.preference
}

async function load() {
  try {
    const [p, pref] = await Promise.all([api.get('/api/user/profile'), api.get('/api/user/preferences')])
    user.value = p.user || {}
    stats.value = p.stats || stats.value
    nickname.value = p.user ? p.user.nickname || '' : ''
    tags.value = pref.tags || []
  } catch (e) {
    /* 首屏拉取失败保留上次数据 */
  }
}

async function saveNickname() {
  try {
    const d = await api.put('/api/user/profile', { nickname: nickname.value })
    user.value = d.user
    uni.setStorageSync('user', d.user)
    uni.showToast({ title: t('已保存'), icon: 'none' })
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

function choosePref(tg) {
  const options = [t('喜欢'), t('不喜欢'), t('忌口'), t('过敏'), t('清除')]
  const values = ['like', 'dislike', 'avoid', 'allergy', null]
  uni.showActionSheet({
    itemList: options,
    success: (res) => {
      tg.preference = values[res.tapIndex]
    },
  })
  // uni 的 showActionSheet 不认 cancelText 参数，取消按钮走的是 uni-h5 内置的
  // i18n 文案，语言由 uni 自己的 locale 决定，和本应用的 locale 不同步。
  // H5 下等它渲染出来后把最后一格（取消）的文案改掉。
  // #ifdef H5
  setTimeout(() => {
    const cells = document.querySelectorAll('.uni-actionsheet__cell')
    const last = cells[cells.length - 1]
    if (last && last.textContent.trim() !== t('取消')) last.textContent = t('取消')
  }, 30)
  // #endif
}

async function savePrefs() {
  const preferences = tags.value
    .filter((tg) => tg.preference)
    .map((tg) => ({ tagId: tg.id, type: tg.preference }))
  try {
    await api.put('/api/user/preferences', { preferences })
    uni.showToast({ title: t('偏好已保存'), icon: 'none' })
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

async function changePwd() {
  if (newPwd.value.length < 6) return uni.showToast({ title: t('新密码至少 6 位'), icon: 'none' })
  try {
    await api.put('/api/user/password', { oldPassword: oldPwd.value, newPassword: newPwd.value })
    oldPwd.value = ''
    newPwd.value = ''
    uni.showToast({ title: t('密码已修改'), icon: 'none' })
  } catch (e) {
    uni.showToast({ title: errMsg(e), icon: 'none' })
  }
}

function goAdmin() { uni.navigateTo({ url: '/pages/admin/admin' }) }
function goHistory() { uni.navigateTo({ url: '/pages/history/history' }) }
function goPlan() { uni.navigateTo({ url: '/pages/plan/plan' }) }
function goEncyclopedia() { uni.switchTab({ url: '/pages/encyclopedia/encyclopedia' }) }
function goWorld() { uni.switchTab({ url: '/pages/world/world' }) }

function logout() {
  api.post('/api/auth/logout').catch(() => {})
  uni.removeStorageSync('token')
  uni.removeStorageSync('user')
  uni.reLaunch({ url: '/pages/login/login' })
}

onShow(() => load())

// #ifdef MP-WEIXIN
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
onShareAppMessage(() => ({
  title: t('每一口都算数，每一单有惊喜 —— Sushi Mate'),
  path: '/pages/profile/profile',
  imageUrl: '/static/brand/share-card.jpg',
}))
onShareTimeline(() => ({
  title: t('每一口都算数，每一单有惊喜 —— Sushi Mate'),
  imageUrl: '/static/brand/share-card.jpg',
}))
// #endif
</script>

<style scoped>
.lk-page { padding-bottom: 40rpx; }
.avatar {
  width: 108rpx; height: 108rpx; border-radius: 50%;
  background: linear-gradient(135deg, #f7d58b, #e0a93b);
  color: #4a3208; font-size: 46rpx; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8rpx 22rpx rgba(224, 169, 59, 0.36);
  flex-shrink: 0;
}
.nick { display: block; font-size: 38rpx; font-weight: 800; color: #ffffff; }
.nick-sub { display: block; margin-top: 8rpx; font-size: 24rpx; color: rgba(255, 255, 255, 0.72); }

/* 四格数据：数字 + 竖分隔线，原来四个数字挤成一团看不出是四格 */
.stats { margin-top: 34rpx; }
.stat { flex: 1; text-align: center; position: relative; }
.stat + .stat::before {
  content: '';
  position: absolute; left: 0; top: 14rpx; bottom: 14rpx; width: 1rpx;
  background: rgba(255, 255, 255, 0.2);
}
.stat-num { display: block; font-size: 40rpx; font-weight: 800; color: #ffffff; }
.stat-lb { display: block; margin-top: 4rpx; font-size: 24rpx; color: rgba(255, 255, 255, 0.68); }

/* 主导航行：彩色圆角图标 + 标题 + 数值 + 箭头 */
.cell-ico {
  width: 64rpx; height: 64rpx; border-radius: 20rpx;
  display: flex; align-items: center; justify-content: center;
  font-size: 30rpx; margin-right: 20rpx; flex-shrink: 0;
}
.ico-blue { background: #eef2fb; }
.ico-gold { background: #fdf3dc; }
.cell-block { flex-wrap: wrap; }
.cell-note {
  display: block; width: 100%; margin-top: 6rpx;
  font-size: 24rpx; color: #6b7488; line-height: 1.5;
}
.admin-card { display: flex; align-items: center; }

/* 口味偏好：图例在标题下，标签上只标当前档位（原来把档位写在括号里，五个颜色混在一屏） */
.pref-legend { display: flex; flex-wrap: wrap; align-items: center; margin: 4rpx 0 18rpx; }
.legend-item {
  font-size: 22rpx; font-weight: 600; border-radius: 999rpx;
  padding: 4rpx 14rpx; margin-right: 10rpx;
}
.lg-like { background: #e6f7ea; color: #1f7a33; }
.lg-dislike { background: #eef1f7; color: #55607a; }
.lg-avoid { background: #fff4e6; color: #b4460a; }
.lg-allergy { background: #fdeaea; color: #c0392f; }
.legend-tip { font-size: 22rpx; color: #9aa2b4; margin-left: 4rpx; }
.tags { display: flex; flex-wrap: wrap; }
.pref-tag { margin: 0 12rpx 12rpx 0; padding: 10rpx 20rpx; font-size: 24rpx; }
.pref-mark { margin-left: 8rpx; font-size: 22rpx; opacity: 0.85; }
.pref-like { background: #e6f7ea; color: #1f7a33; border: 2rpx solid #bfe6c8; }
.pref-dislike { background: #eef1f7; color: #55607a; border: 2rpx solid #d6dbe6; }
.pref-avoid { background: #fff4e6; color: #b4460a; border: 2rpx solid #f7d9b5; }
.pref-allergy { background: #fdeaea; color: #c0392f; border: 2rpx solid #f5c4c4; }

.pwd-head { margin-top: 26rpx; padding-top: 22rpx; border-top: 1rpx solid #f1f3f8; }
.fold-arrow { font-size: 30rpx; line-height: 1; color: #a9b2c6; transition: transform 0.2s ease; }
.fold-arrow.up { transform: rotate(180deg); }
.logout { margin-top: 10rpx; }

/* 语言切换 chip：选中深蓝实心，未选中浅底描边。字号与 mute 文字对齐，不做成小字。 */
.lang-row { display: flex; gap: 16rpx; margin: 12rpx 0 0; width: 100%; }
.lang-chip {
  padding: 12rpx 34rpx;
  border-radius: 999rpx;
  font-size: 26rpx;
  color: #55607a;
  background: #f4f6fa;
  border: 2rpx solid #e1e5ee;
}
.lang-on { background: linear-gradient(135deg, #2448b0, #12286b); color: #fff; border-color: #1b3fa0; }

/* 动效开关（与记录页的儿童模式开关同一套视觉） */
.sw {
  width: 92rpx; height: 52rpx; border-radius: 999rpx;
  background: #d6dbe6; position: relative; transition: background .2s ease;
  flex-shrink: 0; margin-left: 20rpx;
}
.sw-on { background: #1b3fa0; }
.sw-dot {
  position: absolute; top: 4rpx; left: 4rpx;
  width: 44rpx; height: 44rpx; border-radius: 50%;
  background: #fff; transition: transform .2s ease;
  box-shadow: 0 2rpx 6rpx rgba(18, 40, 107, 0.18);
}
</style>
