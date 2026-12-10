<script>
export default {
  onLaunch() {
    if (!uni.getStorageSync('token')) {
      uni.reLaunch({ url: '/pages/login/login' })
    }
  },
}
</script>

<style>
/* ——— 动效（第 6 条）———
   节奏参考麦当劳小程序那类快餐点单页：240–320ms、ease-out，位移小（8–14rpx），
   不用弹跳、不做长动画。小程序里 transform/opacity 走 GPU 合成，比改 top/height 省。 */
@keyframes lc-fade-up {
  from { opacity: 0; transform: translateY(14rpx); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes lc-pop-in {
  0%   { opacity: 0; transform: scale(.94); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes lc-pulse {
  0%, 100% { opacity: 1; }
  50%      { opacity: .62; }
}
/* 卡片进场：默认就用，任何页面加 .anim-card 即可 */
.anim-card { animation: lc-fade-up .28s ease-out both; }
.anim-pop  { animation: lc-pop-in .26s ease-out both; }
/* 审计 B7：原来是 1.1s infinite —— 一直闪的动画对阅读障碍与前庭敏感的人不友好，
   也没有任何关掉的入口。改成只闪 3 次（1.1s × 3 ≈ 3.3s）就停。 */
.anim-pulse { animation: lc-pulse 1.1s ease-in-out 3; }
/* 列表错开进场：给 .anim-list 下的直接子元素按序号加延迟（最多 8 项，再多不值当） */
.anim-list > view { animation: lc-fade-up .28s ease-out both; }
.anim-list > view:nth-child(1) { animation-delay: .02s; }
.anim-list > view:nth-child(2) { animation-delay: .06s; }
.anim-list > view:nth-child(3) { animation-delay: .10s; }
.anim-list > view:nth-child(4) { animation-delay: .14s; }
.anim-list > view:nth-child(5) { animation-delay: .18s; }
.anim-list > view:nth-child(6) { animation-delay: .22s; }
.anim-list > view:nth-child(7) { animation-delay: .26s; }
.anim-list > view:nth-child(8) { animation-delay: .30s; }

/* 审计 B7：系统开了「减弱动态效果」时全部关掉动画。
   微信小程序支持 @media (prefers-reduced-motion: reduce)，但基础库版本参差，
   所以再给一个显式的 .no-anim 类，用户可在「我的」页关掉（存 storage）。 */
@media (prefers-reduced-motion: reduce) {
  .anim-card, .anim-pop, .anim-pulse, .anim-list > view { animation: none !important; }
}
.no-anim .anim-card,
.no-anim .anim-pop,
.no-anim .anim-pulse,
.no-anim .anim-list > view { animation: none !important; }

/* ——— 新版设计语言 token（深蓝 + 金 + 白）———
   深蓝主色 + 金色点缀 + 32rpx 大圆角 + 全胶囊按钮。
   主色 #1b3fa0 / 深 #12286b，金 #e0a93b / 浅金 #f2c14e，
   底色 #f1f3f8，正文 #14213d，次级 #6b7488。 */
page {
  background: #f1f3f8;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: #14213d;
  font-size: 28rpx;
}
.page { padding: 24rpx; }

/* 顶部深蓝 banner：与导航栏同色，视觉上连成一片 */
.lk-hero {
  position: relative;
  overflow: hidden;
  background: linear-gradient(160deg, #2448b0 0%, #1b3fa0 42%, #12286b 100%);
  color: #ffffff;
  padding: 36rpx 32rpx 92rpx;
}
/* 右上角的金色光晕，给深蓝底一点呼吸感 */
.lk-hero::after {
  content: '';
  position: absolute;
  right: -80rpx;
  top: -120rpx;
  width: 320rpx;
  height: 320rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(242, 193, 78, 0.34) 0%, rgba(242, 193, 78, 0) 70%);
  pointer-events: none;
}
/* 压在 banner 上的白色浮起面板 */
.lk-sheet {
  position: relative;
  z-index: 1;
  background: #f1f3f8;
  border-radius: 40rpx 40rpx 0 0;
  margin-top: -52rpx;
  padding: 32rpx 24rpx 32rpx;
  min-height: 60vh;
  box-sizing: border-box;
}
/* 会员/优惠条：金色细条，会员券位置 */
.lk-strip {
  display: flex;
  align-items: center;
  height: 84rpx;
  padding: 0 28rpx;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #f7d58b, #e0a93b);
  color: #4a3208;
  font-size: 26rpx;
  font-weight: 600;
  box-shadow: 0 8rpx 22rpx rgba(224, 169, 59, 0.3);
}

.card {
  background: #ffffff;
  border-radius: 30rpx;
  padding: 30rpx;
  margin-bottom: 22rpx;
  box-shadow: 0 10rpx 30rpx rgba(18, 40, 107, 0.07);
}
.row { display: flex; align-items: center; }
.between { justify-content: space-between; }
.wrap { flex-wrap: wrap; }
.flex1 { flex: 1; }
/* 审计 B5：次要文字原来 #8a8f99 在白底上只有 3.25:1，低于 WCAG AA 的 4.5:1。
   换成 #6b7488（约 4.9:1）；字号从 24rpx 提到 26rpx，微信建议正文不小于 24rpx。 */
.muted { color: #6b7488; font-size: 26rpx; }
.title { font-size: 34rpx; font-weight: 700; }
/* 小节标题：左侧一根金色竖条 */
.section-title {
  position: relative;
  font-size: 30rpx;
  font-weight: 700;
  margin: 6rpx 0 20rpx;
  padding-left: 20rpx;
}
.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  width: 8rpx;
  height: 28rpx;
  margin-top: -14rpx;
  border-radius: 4rpx;
  background: linear-gradient(180deg, #f2c14e, #e0a93b);
}
.tag {
  display: inline-block;
  padding: 6rpx 18rpx;
  border-radius: 999rpx;
  background: #eef1f7;
  color: #55607a;
  font-size: 22rpx;
  margin: 0 10rpx 10rpx 0;
}
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  border-radius: 999rpx;
  font-size: 30rpx;
  font-weight: 600;
}
.btn-primary {
  background: linear-gradient(135deg, #2448b0, #12286b);
  color: #ffffff;
  box-shadow: 0 10rpx 24rpx rgba(27, 63, 160, 0.28);
}
.btn-ghost {
  background: #ffffff;
  border: 2rpx solid #e1e5ee;
  color: #14213d;
}
.btn-gold {
  background: linear-gradient(135deg, #f7d58b, #e0a93b);
  color: #4a3208;
  box-shadow: 0 10rpx 24rpx rgba(224, 169, 59, 0.3);
}
.btn-sm {
  height: 64rpx;
  font-size: 24rpx;
  padding: 0 30rpx;
  border-radius: 999rpx;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.btn[disabled] { opacity: 0.55; }
.input {
  background: #f4f6fa;
  border-radius: 20rpx;
  padding: 0 26rpx;
  font-size: 28rpx;
  height: 92rpx;
  box-sizing: border-box;
}
.input-area {
  background: #f4f6fa;
  border-radius: 20rpx;
  padding: 22rpx 26rpx;
  font-size: 28rpx;
  width: 100%;
  box-sizing: border-box;
}
.divider { height: 1rpx; background: #eaeef4; margin: 22rpx 0; }
/* 审计 B5：#9aa0a8 在白底只有 2.64:1。空状态也要读得清。 */
.empty { text-align: center; color: #6b7488; padding: 60rpx 0; font-size: 26rpx; }
.pill {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 18rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 600;
}

/* ——— 通用页面头（各内页顶部）———
   深蓝细条 + 金色竖条标题，和首页 banner 的语言统一。
   页头下面第一张卡用负 margin 往上压，露出一截白边，形成「浮起」层次。 */
.lk-head {
  position: relative;
  overflow: hidden;
  background: linear-gradient(160deg, #2448b0 0%, #1b3fa0 42%, #12286b 100%);
  padding: 30rpx 32rpx 76rpx;
  color: #ffffff;
}
.lk-head::after {
  content: '';
  position: absolute;
  right: -60rpx;
  top: -110rpx;
  width: 260rpx;
  height: 260rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(242, 193, 78, 0.3) 0%, rgba(242, 193, 78, 0) 70%);
  pointer-events: none;
}
.lk-head-title {
  display: block;
  font-size: 40rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
}
.lk-head-sub {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.72);
}
/* 页头里的分段控制器：半透明白底，当前项实心白 */
.lk-seg {
  display: flex;
  background: rgba(255, 255, 255, 0.14);
  border-radius: 999rpx;
  padding: 6rpx;
}
.lk-seg-item {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  border-radius: 999rpx;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.7);
}
.lk-seg-item.on {
  background: #ffffff;
  color: #1b3fa0;
  font-weight: 700;
  box-shadow: 0 4rpx 12rpx rgba(18, 40, 107, 0.22);
}
/* 压在页头上的浮起面板 */
.lk-body {
  position: relative;
  z-index: 1;
  margin-top: -44rpx;
  padding: 0 24rpx 32rpx;
}

/* ——— 空状态：图标 + 主文案 + 副文案 + 可选动作 ——— */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 72rpx 40rpx 80rpx;
  text-align: center;
}
.empty-ico {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: #eef2fb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 52rpx;
  margin-bottom: 20rpx;
}
.empty-txt {
  font-size: 28rpx;
  font-weight: 600;
  color: #55607a;
}
.empty-sub {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #9aa2b4;
  line-height: 1.6;
}

/* ——— 列表行：左内容右箭头 ——— */
.cell {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 1rpx solid #f1f3f8;
}
.cell:last-child { border-bottom: none; }
.cell-label { flex: 1; font-size: 28rpx; }
.cell-value { font-size: 26rpx; color: #6b7488; margin-right: 10rpx; }
.cell-arrow { font-size: 28rpx; color: #c3cad8; line-height: 1; }

/* ——— 价格：红色大数字，强调视觉重量 ——— */
.price {
  font-size: 30rpx;
  font-weight: 700;
  color: #d9363e;
}
.price-unit { font-size: 22rpx; font-weight: 600; margin-right: 2rpx; }

/* ——— 卡片内嵌的小灰块（详情里的 kv、提示条） ——— */
.soft {
  background: #f4f6fa;
  border-radius: 20rpx;
  padding: 20rpx 24rpx;
}
</style>
