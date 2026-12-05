<script lang="ts">
/*
 * 公开属性面：根节点是原生 span，id / aria-* / data-* / 事件都在类型里。
 * 原生属性只在类型层出现，不进运行时 props，继续经 $attrs 落到根节点。
 * 公开别名 RollingNumberProps 由 src/types/props.ts 从 $props 导出。
 */
import type { HTMLAttributes } from "vue";

/*
 * 原生属性单独一层：本地别名，不直接把导入类型写进接口的 extends。
 * 这样编译器只需解析本地名字，运行时只保留接口体里的自有字段。
 * 注意：说明注释里不能出现编译器的忽略指令原文，否则整个接口会被当成忽略、props 全丢。
 */
type RollingNumberNativeProps = Omit<HTMLAttributes, "children"> & {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};

interface RollingNumberProps
  extends /* @vue-ignore */ RollingNumberNativeProps {
  /** 终值。 */
  value: number;
  /** 把数值写成字；默认带千分位，小数位数跟着 value。每一帧都会调它。 */
  format?: (value: number) => string;
  /** 进入视口时从 0 滚到终值，一次；默认开启。 */
  animate?: boolean;
}
</script>

<script setup lang="ts">
/*
 * 滚动数字：进入视口时从 0 滚到终值，只滚一次。放进 Stat 的 value 里，
 * 或者任何“一个需要被一眼看到的数字”的地方。等宽数字由所在处给。
 *
 * 用法：
 *   <RollingNumber :value="1280" />
 *   <RollingNumber :value="42.5" />
 *   <RollingNumber :value="0.86" :format="(v) => `${Math.round(v * 100)}%`" />
 *   <RollingNumber :value="96" :animate="false" />
 *
 * 读屏只读终值；终值一直在，滚的时候只是看不见。宽度由终值占着，
 * 服务端、打印、减少动态效果下都直接是终值。
 *
 * 组件上的 ref 拿到的是实例：根节点在 `root`（或 `$el`）上。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = withDefaults(defineProps<RollingNumberProps>(), {
  animate: true,
});

const root = ref<HTMLSpanElement>();
const mounted = ref(false);
const reduced = ref(false);
const inView = ref(false);
const done = ref(false);
const shown = ref(0);
let frame = 0;
let observer: IntersectionObserver | undefined;
let media: MediaQueryList | undefined;

/* 减速：先快后慢，停得住；和 ease-exit 是一类，不带过冲 */
const decelerate = (progress: number) => 1 - (1 - progress) ** 3;

/* 小数位数跟着终值：42.5 一路都是一位小数，不会滚到一半变成整数 */
function fractionDigits(value: number): number {
  const fraction = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 20,
    useGrouping: false,
  })
    .format(value)
    .split(".")[1];
  return fraction ? fraction.length : 0;
}

const digits = computed(() => fractionDigits(props.value));

function write(amount: number): string {
  if (props.format) return props.format(amount);
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: digits.value,
    maximumFractionDigits: digits.value,
  });
}

const rolling = computed(
  () => mounted.value && props.animate && !reduced.value && !done.value,
);

/* 入场时长读 --ef-duration-slower；读不到就用它的默认值 600ms */
function readDuration(): number {
  const node = root.value;
  if (!node || typeof getComputedStyle !== "function") return 600;
  const raw = getComputedStyle(node)
    .getPropertyValue("--ef-duration-slower")
    .trim();
  if (!raw) return 600;
  const amount = Number.parseFloat(raw);
  if (!Number.isFinite(amount) || amount <= 0) return 600;
  return raw.endsWith("ms") ? amount : amount * 1000;
}

watch(
  [rolling, inView, () => props.value],
  ([isRolling, visible], _previous, onCleanup) => {
    if (!isRolling || !visible) return;

    const duration = readDuration();
    let started: number | undefined;
    const tick = (now: number) => {
      started ??= now;
      const progress = Math.min((now - started) / duration, 1);
      if (progress >= 1) {
        done.value = true;
        return;
      }
      shown.value = Number(
        (props.value * decelerate(progress)).toFixed(digits.value),
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(frame));
  },
  { flush: "post" },
);

function syncReduced() {
  reduced.value = media?.matches ?? false;
}

function startObserving() {
  if (observer || inView.value) return;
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
        observer = undefined;
      }
    },
    { threshold: 0 },
  );
  observer.observe(node);
}

function stopObserving() {
  observer?.disconnect();
  observer = undefined;
}

/* 只在要滚的时候观察：animate=false、减少动态效果下不建观察器，和参考一致 */
watch(
  rolling,
  (isRolling) => {
    if (isRolling) startObserving();
    else stopObserving();
  },
  { flush: "post" },
);

onMounted(() => {
  mounted.value = true;

  if (typeof window.matchMedia === "function") {
    media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.value = media.matches;
    media.addEventListener?.("change", syncReduced);
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  stopObserving();
  media?.removeEventListener?.("change", syncReduced);
});

/* Vue 的模板 ref 拿到的是组件实例，把根节点单独露出来 */
defineExpose({ root });
</script>

<template>
  <span
    ref="root"
    class="ef-rolling-number"
    :class="{ 'ef-rolling-number--rolling': rolling }"
    :data-rolling="rolling ? '' : undefined"
  >
    <!-- 终值一直在：占着宽度，读屏读的也是它；打印出来也是它 -->
    <span :class="{ 'is-hidden': rolling }">{{ write(value) }}</span>
    <!-- 滚动的那一份只是画给眼睛看，对读屏隐藏 -->
    <span
      v-if="rolling"
      class="ef-rolling-number__moving"
      aria-hidden="true"
    >{{ write(shown) }}</span>
  </span>
</template>

<style scoped lang="scss">
/*
 * 滚动时的定位用 span:where(...)：编译后是 0,0,1。
 * - scoped 的 .ef-rolling-number--rolling 会带 data-v 抬到 0,2,0，压过使用方 .hidden / .block；
 * - 这里只保留类型选择器，使用方单个 class（0,1,0）无论加载顺序都能覆盖 display/position，
 *   和参考 cn() 后传类替换冲突工具类的语义一致；
 * - 0,0,1 仍高于 reset 的 * 规则（0,0,0），不会被全局重置打断定位。
 * 与 Stat 的 div:where(.ef-stat) 同一做法。
 */
:global(span:where(.ef-rolling-number--rolling)) {
  position: relative;
  display: inline-block;
}

.ef-rolling-number__moving {
  position: absolute;
  inset: 0;
}

/* 滚的时候终值只是看不见，不占位之外也不影响布局 */
.ef-rolling-number .is-hidden {
  opacity: 0;
}

@media print {
  .ef-rolling-number .is-hidden {
    opacity: 1;
  }
  .ef-rolling-number__moving {
    display: none;
  }
}
</style>
