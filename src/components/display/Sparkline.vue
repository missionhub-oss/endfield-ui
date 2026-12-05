<script lang="ts">
/*
 * 迷你图的几何：都画在 100 × 100 的格子里，再由 SVG 拉伸到实际的盒子。
 * 导出的 sparklinePath 也方便使用方自己做图例或测试。
 */
import type { SVGAttributes } from "vue";

export type SparklineVariant = "area" | "line";
export type SparklineTone = "info" | "danger" | "accent" | "neutral";

export type SparklineGeometry = {
  line: string;
  area: string;
};

const SIZE = 100;

/** 保留两位小数：路径短一点，快照也稳定 */
const round = (value: number) => Math.round(value * 100) / 100;

/**
 * 把一串数值换算成折线与面积的路径。少于两个点时返回 null。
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

  return { line, area };
}

/*
 * 公开属性面：根是 <svg>，id、aria-*、事件等原生属性也在类型里。
 * 编译器的指令注释只影响运行时：原生属性不注册成 props，继续作为 attrs 落到根节点。
 * min / max 与 SVG 同名属性类型不同，先摘掉再声明成数字范围。
 */
interface SparklineProps
  extends /* @vue-ignore */ Omit<SVGAttributes, "min" | "max"> {
  /** 一串数值，按先后顺序。少于两个点时什么都不画。 */
  data: readonly number[];
  /** area 面积（默认）、line 折线。 */
  variant?: SparklineVariant;
  /** info（默认）、danger、accent、neutral。 */
  tone?: SparklineTone;
  /** 纵向范围的下端；默认在最小值下面再留四分之一。 */
  min?: number;
  /** 纵向范围的上端；默认是数据的最大值。 */
  max?: number;
  /** 传了它就是一张有名称的图；不传是纯装饰，对读屏隐藏。 */
  label?: string;
  /**
   * 进入视口时从左画出一次，默认开启。
   * 原生 HTML 的布尔属性只能表达“有/无”，写 animate="false" 仍会被当成有值；
   * 所以这里同时接受字符串形式，把 "false" 当作关闭。
   */
  animate?: boolean | "" | "true" | "false";
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 行内的小型图表：没有坐标轴、网格和图例，只有一块面积或一条折线。
 * 撑满给它的盒子（默认高 32px、通宽）。旁边应该有数字——图只是帮着看趋势。
 *
 * 用法：
 *   <Sparkline :data="[42, 58, 51, 77]" />
 *   <Sparkline :data="series" variant="line" tone="danger" />
 *   <Sparkline :data="series" label="近八天产出，总体上升" />
 *
 * 颜色：info 量值蓝（默认）、danger 异常红、accent 强调色、neutral 次要墨色。
 * 父级 ref 仍是组件实例，根 <svg> 用 $el 或实例暴露的 root 读取。
 */
import { computed, ref, type ComponentPublicInstance } from "vue";
import { useInView } from "../../composables/useInView";

const props = withDefaults(defineProps<SparklineProps>(), {
  variant: "area",
  tone: "info",
  animate: true,
});

/* 原生入口把 animate="false" 原样传成字符串，这里归一化成布尔 */
const shouldAnimate = computed(
  () => props.animate !== false && props.animate !== "false",
);

const geometry = computed(() =>
  sparklinePath(props.data, { min: props.min, max: props.max }),
);

const root = ref<SVGSVGElement | null>(null);
const { target, inView } = useInView();
function bindTarget(node: Element | ComponentPublicInstance | null) {
  const element = (node as Element | null) ?? null;
  root.value = element as SVGSVGElement | null;
  /* 只观察一次；animate=false 的静态图不挂目标，少一个观察器 */
  target.value = shouldAnimate.value ? element : null;
}

const pending = computed(() => shouldAnimate.value && !inView.value);
const playing = computed(() => shouldAnimate.value && inView.value);

/* Vue 的父级 ref 拿到组件实例；把根 SVG 暴露出去，量尺寸、取动画不用再猜 $el */
defineExpose({ root });
</script>

<template>
  <svg
    :ref="bindTarget"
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
    <path
      v-if="geometry && variant === 'area'"
      class="ef-sparkline__area"
      :d="geometry.area"
    />
    <path
      v-else-if="geometry"
      class="ef-sparkline__line"
      :d="geometry.line"
      fill="none"
      :stroke-width="1.5"
      stroke-linejoin="miter"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>

<style scoped lang="scss">
/* 默认通宽、高 32px；display / overflow 也放进 :where，
 * 使用方的 hidden / overflow-hidden 和 w-32 才能压过默认值。 */
:where(.ef-sparkline) {
  display: block;
  overflow: visible;
  width: 100%;
  height: 2rem;
  /* 四种色调只换这两个变量；面积和折线始终读变量，
   * 强制色里覆盖变量即可，不用和每档 tone 的选择器比特异性。 */
  --ef-spark-fill: var(--ef-data);
  --ef-spark-stroke: var(--ef-data);
}

/* 进视口前整张裁掉；进来后从左擦出来，盒子外那一圈留给线宽 */
.ef-sparkline--pending {
  clip-path: inset(0 100% 0 0);
}

/* 与项目其余擦入共用 ef-wipe-in：600ms、ease-out、终态停在四边 -4px */
.ef-sparkline--playing {
  --wipe-bleed: 4px;
  animation: ef-wipe-in var(--ef-duration-slower) var(--ef-ease-exit) both;
}

/* 面积是一块填充；折线是一条不随横向拉伸变粗的线 */
.ef-sparkline__area {
  fill: var(--ef-spark-fill);
  fill-opacity: 0.75;
}

.ef-sparkline__line {
  stroke: var(--ef-spark-stroke);
}

/* 色调在根上换变量；:where 让这些规则保持 0 特异性，
 * 使用方自定义 --ef-spark-* 或强制色覆盖时不会被挡住 */
:where(.ef-sparkline[data-tone="danger"]) {
  --ef-spark-fill: var(--ef-alert);
  --ef-spark-stroke: var(--ef-alert);
}

:where(.ef-sparkline[data-tone="accent"]) {
  --ef-spark-fill: var(--ef-accent-ink);
  --ef-spark-stroke: var(--ef-accent-ink);
}

:where(.ef-sparkline[data-tone="neutral"]) {
  --ef-spark-fill: var(--ef-ink-secondary);
  --ef-spark-stroke: var(--ef-ink-secondary);
}

/* 高对比模式：SVG 的颜色系统不换，四种色调都换成页面的字色。
 * 和上面的色调规则同为 0 特异性，靠源码顺序覆盖；
 * 面积同时恢复实色：75% 的 CanvasText 会被混成灰。 */
@media (forced-colors: active) {
  :where(.ef-sparkline) {
    --ef-spark-fill: CanvasText;
    --ef-spark-stroke: CanvasText;
  }

  .ef-sparkline__area {
    fill-opacity: 1;
  }
}
</style>