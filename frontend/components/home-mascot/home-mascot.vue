<template>
  <view class="sushi-chef" :class="{ 'sushi-chef--greeting': greeting && !reduced }" aria-hidden="true">
    <view class="sushi-chef__puppet">
      <image class="sushi-chef__layer" src="/static/mascot/body.png" mode="aspectFit" @load="ready('body')" />
      <image class="sushi-chef__layer sushi-chef__eyes" src="/static/mascot/eyes.png" mode="aspectFit" @load="ready('eyes')" />
      <image class="sushi-chef__layer sushi-chef__hat" src="/static/mascot/hat.png" mode="aspectFit" @load="ready('hat')" />
    </view>
  </view>
</template>

<script setup>
import { onUnmounted, ref, watch } from 'vue'

const props = defineProps({ reduced: Boolean })
const greeting = ref(false)
const loaded = new Set()
let seen = false
let timer

function stopGreeting() {
  clearTimeout(timer)
  greeting.value = false
}

function ready(layer) {
  loaded.add(layer)
  if (seen || loaded.size !== 3) return
  seen = true
  if (props.reduced) return
  greeting.value = true
  // 880ms 是三层中最长的一段（含延迟），播完释放合成状态。
  timer = setTimeout(stopGreeting, 920)
}

watch(() => props.reduced, (reduced) => { if (reduced) stopGreeting() })
onUnmounted(stopGreeting)
</script>

<style scoped>
.sushi-chef {
  position: relative;
  width: 86rpx;
  height: 86rpx;
  flex-shrink: 0;
}
.sushi-chef__puppet,
.sushi-chef__layer {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}
.sushi-chef__puppet { transform-origin: 50% 84%; }
.sushi-chef__eyes { transform-origin: 50% 62%; }
.sushi-chef__hat { transform-origin: 76% 37%; }

.sushi-chef--greeting .sushi-chef__puppet { animation: sushi-chef-nod 780ms ease-in-out 100ms both; }
.sushi-chef--greeting .sushi-chef__eyes { animation: sushi-chef-blink 160ms ease-in-out 340ms both; }
.sushi-chef--greeting .sushi-chef__hat { animation: sushi-chef-hat 700ms ease-in-out 150ms both; }

@keyframes sushi-chef-nod {
  0%, 100% { transform: none; }
  18% { transform: translateY(-1rpx) rotate(-3deg); }
  43% { transform: translateY(4rpx) rotate(9deg) scaleY(.93); }
  81% { transform: translateY(-1rpx) rotate(-2deg); }
}
@keyframes sushi-chef-blink {
  0%, 100% { transform: none; }
  44%, 57% { transform: scaleY(.15); }
}
@keyframes sushi-chef-hat {
  0%, 100% { transform: none; }
  40% { transform: translateY(-2rpx) rotate(-6deg); }
  73% { transform: translateY(1rpx) rotate(4deg); }
}
@media (prefers-reduced-motion: reduce) {
  .sushi-chef--greeting .sushi-chef__puppet,
  .sushi-chef--greeting .sushi-chef__eyes,
  .sushi-chef--greeting .sushi-chef__hat { animation: none; }
}
</style>
