<template>
  <!-- 语言开关：圆圈 + 斜杠，斜杠左上是「中」、右下是「EN」。
       只切界面文案，菜名 / 店家名不翻（见 common/i18n.js 顶部注释）。
       原来只有首页 hero 里有这一个，用户在菜单 / 世界 / 图鉴页想切语言找不到入口，
       所以抽成组件，四个 tab 页顶部都放一个。 -->
  <view
    class="lang-btn"
    @tap="switchLang"
    aria-role="button"
    :aria-label="locale === 'zh' ? 'switch language to English' : '切换到中文'"
  >
    <view class="lang-slash"></view>
    <text class="lang-a" :class="{ on: locale === 'zh' }">中</text>
    <text class="lang-b" :class="{ on: locale === 'en' }">EN</text>
  </view>
</template>

<script setup>
import { locale, setLocale } from '../../common/i18n.js'

// 只写 storage + 触发 t() 重渲染，不发请求。
// 标题与 tabBar 由各页 useLocale 的 onShow 兜住。
function switchLang() {
  setLocale(locale.value === 'zh' ? 'en' : 'zh')
}
</script>

<style scoped>
.lang-btn {
  position: relative;
  width: 76rpx;
  height: 76rpx;
  border-radius: 50%;
  border: 2rpx solid #e3e6ea;
  background: #fff;
  overflow: hidden;
  flex-shrink: 0;
}
.lang-btn:active {
  background: #f4f6f9;
}
/* 斜杠走「左下 → 右上」，把圆分成左上 / 右下两块，两端留给文字 */
.lang-slash {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 2rpx;
  height: 42rpx;
  background: #d5dae1;
  transform: translate(-50%, -50%) rotate(45deg);
}
.lang-a {
  position: absolute;
  left: 10rpx;
  top: 7rpx;
  font-size: 21rpx;
  font-weight: 700;
  line-height: 1;
  color: #b9c0ca;
}
.lang-b {
  position: absolute;
  right: 7rpx;
  bottom: 8rpx;
  font-size: 15rpx;
  font-weight: 700;
  line-height: 1;
  color: #b9c0ca;
}
/* 当前语言高亮：另一半变灰，一眼看出现在是哪一版 */
.lang-a.on,
.lang-b.on {
  color: #2d6ef7;
}
</style>
