<script lang="ts">
/*
 * 迷你图的几何：都画在 100 × 100 的格子里，再由 SVG 拉伸到实际的盒子。
 * 导出的 sparklinePath 也方便使用方自己做图例或测试。
 */
export type SparklineVariant = "area" | "line" | "bar";
export type SparklineTone = "info" | "danger" | "accent" | "neutral";

export type SparklineGeometry = {
  line: string;
  area: string;
  bars: string;
};

const SIZE = 100;

/** 保留两位小数：路径短一点，快照也稳定 */
const round = (value: number) => Math.round(value * 100) / 100;

/**
 * 把一串数值换算成折线、面积与柱形的路径。少于两个点时返回 null。
 */
export function sparklinePath(
  data: readonly number[],
  range: { min?: number; max?: number } = {},
): SparklineGeometry | null {
  if (data.length < 2) return null;

  const low = Math.min(...data);
  const high = Math.max(...data);
  const max = range.max ?? high;
  // 默认从最小值往下再留四分之一，让最低的那一点也有厚度
  const min = range.min ?? low - (high - low) * 0.25;
  const span = max - min;

  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * SIZE;
    const ratio = span > 0 ? (value - min) / span : 0.5;
    const y = SIZE - Math.min(Math.max(ratio, 0), 1) * SIZE;
    return { x, y };
  });

  const line = `M${points.map(({ x, y }) => `${round(x)} ${round(y)}`).join("L")}`;
  const area = `${line}L${SIZE} ${SIZE}L0 ${SIZE}Z`;

  /* 柱形：每格留 30% 的缝，从底边 100 长到该点的高度 */
  const slot = SIZE / data.length;
  const width = slot * 0.7;
  const bars = points
    .map(({ y }, index) => {
      const left = round(slot * index + (slot - width) / 2);
      const right = round(left + width);
      return `M${left} ${SIZE}L${left} ${round(y)}L${right} ${round(y)}L${right} ${SIZE}Z`;
    })
    .join("");

  return { line, area, bars };
}
</script>

<script setup lang="ts">
/*
 * 行内的小型图表：没有坐标轴、网格和图例，只有一块面积、一条折线或一排柱子。
 * 撑满给它的盒子（默认高 32px、通宽）。旁边应该有数字——图只是帮着看趋势。
 *
 * 用法：
 *   <Sparkline :data="[42, 58, 51, 77]" />
 *   <Sparkline :data="series" variant="line" tone="danger" />
 *   <Sparkline :data="series" variant="bar" label="近八天产出，总体上升" />
 *
 * 颜色：info 量值蓝（默认）、danger 异常红、accent 强调色、neutral 次要墨色。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = withDefaults(
  defineProps<{
    /** 一串数值，按先后顺序。少于两个点时什么都不画。 */
    data: readonly number[];
    /** area 面积（默认）、line 折线、bar 柱形。 */
    variant?: SparklineVariant;
    /** info（默认）、danger、accent、neutral。 */
    tone?: SparklineTone;
    /** 纵向范围的下端；默认在最小值下面再留四分之一。 */
    min?: number;
    /** 纵向范围的上端；默认是数据的最大值。 */
    max?: number;
    /** 传了它就是一张有名称的图；不传是纯装饰，对读屏隐藏。 */
    label?: string;
    /** 进入视口时从左画出一次；默认开启。 */
    animate?: boolean;
  }>(),
  { variant: "area", tone: "info", animate: true },
);

const root = ref<SVGSVGElement>();
const inView = ref(false);
let observer: IntersectionObserver | undefined;

const geometry = computed(() =>
  sparklinePath(props.data, { min: props.min, max: props.max }),
);
const pending = computed(() => props.animate && !inView.value);
const playing = computed(() => props.animate && inView.value);

onMounted(() => {
  const node = root.value;
  if (!node) return;
  if (typeof IntersectionObserver === "undefined") {
    inView.value = true;
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        inView.value = true;
        observer?.disconnect();
      }
    },
    { threshold: 0 },
  );
  observer.observe(node);
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <svg
    ref="root"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
    :data-variant="variant"
    :data-tone="tone"
    class="ef-sparkline"
    :class="{
      'ef-sparkline--pending': pending,
      'ef-sparkline--playing': playing,
    }"
  >
    <template v-if="geometry">
      <path
        v-if="variant === 'area'"
        class="ef-sparkline__area"
        :d="geometry.area"
      />
      <path
        v-else-if="variant === 'line'"
        class="ef-sparkline__line"
        :d="geometry.line"
        fill="none"
        :stroke-width="1.5"
        stroke-linejoin="miter"
        vector-effect="non-scaling-stroke"
      />
      <path v-else class="ef-sparkline__bars" :d="geometry.bars" />
    </template>
  </svg>
</template>

<style scoped lang="scss">
.ef-sparkline {
  display: block;
  width: 100%;
  overflow: visible;
}

/* 默认高 32px；用 :where 把优先级降到 0，外面的 h-full / style 都能盖过它 */
:where(.ef-sparkline) {
  height: 2rem;
}

/* 进视口前整张裁掉；进来后从左擦出来，盒子外那一圈留给线宽 */
.ef-sparkline--pending {
  clip-path: inset(0 100% 0 0);
}

.ef-sparkline--playing {
  --wipe-bleed: 4px;
  animation: ef-sparkline-wipe var(--ef-duration-slower) var(--ef-ease-standard);
}

@keyframes ef-sparkline-wipe {
  from {
    clip-path: inset(
      calc(0px - var(--wipe-bleed, 4px)) 100%
        calc(0px - var(--wipe-bleed, 4px))
        calc(0px - var(--wipe-bleed, 4px))
    );
  }
  to {
    clip-path: inset(calc(0px - var(--wipe-bleed, 4px)));
  }
}

/* 面积和柱形是同一块填充；折线是一条不随横向拉伸变粗的线 */
.ef-sparkline__area,
.ef-sparkline__bars {
  fill: var(--ef-data);
  fill-opacity: 0.75;
}

.ef-sparkline__line {
  stroke: var(--ef-data);
}

.ef-sparkline[data-tone="danger"] {
  .ef-sparkline__area,
  .ef-sparkline__bars {
    fill: var(--ef-alert);
  }
  .ef-sparkline__line {
    stroke: var(--ef-alert);
  }
}

.ef-sparkline[data-tone="accent"] {
  .ef-sparkline__area,
  .ef-sparkline__bars {
    fill: var(--ef-accent-ink);
  }
  .ef-sparkline__line {
    stroke: var(--ef-accent-ink);
  }
}

.ef-sparkline[data-tone="neutral"] {
  .ef-sparkline__area,
  .ef-sparkline__bars {
    fill: var(--ef-ink-secondary);
  }
  .ef-sparkline__line {
    stroke: var(--ef-ink-secondary);
  }
}

/* 高对比模式：SVG 的颜色系统不换，四种色调都换成页面的字色 */
@media (forced-colors: active) {
  .ef-sparkline__area,
  .ef-sparkline__bars {
    fill: CanvasText;
  }
  .ef-sparkline__line {
    stroke: CanvasText;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-sparkline--pending {
    clip-path: none;
  }
}
</style>
