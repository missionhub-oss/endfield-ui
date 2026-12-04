<script lang="ts">
/* 公开类型：直径接受数字（px）或任意长度字符串。 */
export type TickRingSize = number | string;
</script>

<script setup lang="ts">
/*
 * 刻度圆环：细内环 + 一圈刻度 + 两段不对称的粗弧，围住一个主体（模型、头像、地图焦点）。
 * 纯装饰，只用在展示性的画面上。颜色继承文字：浅色底上是墨与灰，
 * 压在深色画面上时给它加 data-theme="dark"。
 *
 * 用法：
 *   <TickRing><span>03</span></TickRing>
 *   <TickRing :size="200" :ticks="24" spin>…</TickRing>
 *   <TickRing size="100%">…</TickRing>
 *
 * 它不承载数据；表示进度用 ProgressRing。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 直径：数字按 px 处理；也可以传 "100%" 这类长度（高度跟着宽度走）。默认 240。 */
    size?: TickRingSize;
    /** 外圈刻度的根数，默认 40。 */
    ticks?: number;
    /** 整体缓慢匀速旋转（60 秒一圈）。 */
    spin?: boolean;
  }>(),
  { size: 240, ticks: 40, spin: false },
);


/* 负数、0、小数都收敛到至少一根刻度。 */
const count = computed(() => Math.max(1, Math.round(props.ticks)));

/* 刻度周长归一化后每根占 10 个单位：短线 1.5、间隔 8.5。 */
const pathLength = computed(() => count.value * 10);

/* 数字补 px，字符串原样透传。 */
const rootStyle = computed(() => ({
  width: typeof props.size === "number" ? `${props.size}px` : props.size,
}));
</script>

<template>
  <div class="ef-tick-ring" :style="rootStyle">
    <svg
      class="ef-tick-ring__art"
      :class="{ 'is-spinning': spin }"
      viewBox="0 0 240 240"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <!-- 细内环 -->
      <circle cx="120" cy="120" r="96" stroke-opacity="0.35" />
      <!-- 刻度圈：pathLength 把周长归一化成“每根刻度 10 个单位” -->
      <circle
        cx="120"
        cy="120"
        r="114"
        stroke-opacity="0.5"
        stroke-width="8"
        :pathLength="pathLength"
        stroke-dasharray="1.5 8.5"
        :data-ticks="count"
      />
      <!-- 两段弧一长一短、不对称摆放：等长对称的两段会被看成加载指示 -->
      <path
        d="M120 6A114 114 0 0 1 218.7 63M81 227.1A114 114 0 0 1 25.5 183.7"
        stroke-opacity="0.55"
        stroke-width="5"
      />
    </svg>
    <div class="ef-tick-ring__body">
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 方的容器里居中一颗圆；宽度由 size 给，高度跟着。 */
/* :where 让使用方的文字色工具类可以覆盖默认的 ink。 */
:where(.ef-tick-ring) {
  color: var(--ef-ink);
}

.ef-tick-ring {
  position: relative;
  display: inline-grid;
  flex-shrink: 0;
  aspect-ratio: 1;
  place-items: center;

  &__art {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    user-select: none;
  }

  &__art.is-spinning {
    animation: ef-spin 60s linear infinite;
  }

  &__body {
    position: relative;
  }

  &__body:empty { display: none; }

  /* 装饰层在高对比与打印下整个去掉，主体保留。 */
  @media (forced-colors: active), print {
    .ef-tick-ring__art {
      display: none;
    }
  }
}
</style>
