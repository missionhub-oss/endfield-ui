<script lang="ts">
/* 两种画法：细竖线 + 光点，或折线箭头（窄屏）。 */
export type ScrollHintVariant = "line" | "chevron";
</script>

<script setup lang="ts">
/*
 * 滚动提示：只在确实还能往下滚、并且还没开始滚的时候出现，滚动开始后淡出。
 *
 * 用法：
 *   <ScrollHint />                                    看整个页面
 *   <ScrollHint variant="chevron" label="下滑" />     窄屏
 *   <ScrollHint :target="scroller" />                 看指定的滚动容器
 *
 * 纯装饰，对读屏隐藏；位置由使用方定（首屏底部居中或右下）。
 */
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { ChevronDown } from "../../icons/ChevronDown";

const props = withDefaults(
  defineProps<{
    /** 上方的小字，默认 `SCROLL`。 */
    label?: string;
    /** line 一条细竖线 + 一个下坠的光点，默认；chevron 一个下坠的折线箭头。 */
    variant?: ScrollHintVariant;
    /** 看哪个滚动容器。不传就是整个页面；传了但还没挂上时不显示。 */
    target?: HTMLElement | null;
    /** 滚过多少像素算“已经开始滚动”，默认 8。 */
    threshold?: number;
  }>(),
  { label: "SCROLL", variant: "line", threshold: 8 },
);

const visible = ref(false);

/* 绑在哪个对象上：目标容器，或整个窗口 */
let bound: EventTarget | null = null;
let observer: ResizeObserver | null = null;

/* 量一次：确实还能往下滚，并且还没开始滚 */
function measure() {
  const element = props.target ?? null;
  const box = element ?? document.documentElement;
  const scrolled = element ? element.scrollTop : window.scrollY;
  const room = box.scrollHeight - box.clientHeight;
  visible.value = room > props.threshold && scrolled <= props.threshold;
}

function unbind() {
  if (bound) {
    bound.removeEventListener("scroll", measure);
    bound = null;
  }
  window.removeEventListener("resize", measure);
  observer?.disconnect();
  observer = null;
}

function bind() {
  unbind();

  const element = props.target ?? null;
  // 指定了容器但它还没挂上：先不显示，等它挂上再量
  if (props.target !== undefined && !element) {
    visible.value = false;
    return;
  }

  bound = element ?? window;
  bound.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);
  // 内容晚到（图片、字体）时容器高度会变，同样要重量一次
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(measure);
    observer.observe(element ?? document.body);
  }
  measure();
}

/*
 * 测量与订阅放到 mounted：服务端没有 document / window，首帧保持隐藏，
 * 和参考把逻辑放进 useEffect 一致，也避免 hydration 时首帧对不上。
 * target / threshold 运行时变了要重新绑定并立刻重算，不用等下一次滚动。
 */
onMounted(bind);
watch([() => props.target, () => props.threshold], bind);
onBeforeUnmount(unbind);
</script>

<template>
  <div
    aria-hidden="true"
    :data-visible="visible ? '' : undefined"
    :class="['ef-scroll-hint', { 'is-visible': visible }]"
  >
    <span class="ef-scroll-hint__label"><slot name="label">{{ label }}</slot></span>

    <span v-if="variant === 'line'" class="ef-scroll-hint__line">
      <!-- 光点骑在线上：6px 的点对 1px 的线，向左偏 2.5px -->
      <span class="ef-scroll-hint__dot" />
    </span>
    <ChevronDown v-else :size="16" class="ef-scroll-hint__chevron" />
  </div>
</template>

<style scoped lang="scss">
.ef-scroll-hint {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-ink-secondary);
  opacity: 0;
  transition: opacity var(--ef-duration-base) var(--ef-ease-standard);
}

/*
 * 点击穿透放进 :where，特异性 0：使用方写 pointer-events: auto 的普通 class
 * 或主题 CSS 就能改回可点击，等价参考 tailwind-merge 删掉 pointer-events-none。
 */
:where(.ef-scroll-hint) {
  pointer-events: none;
}

.ef-scroll-hint.is-visible { opacity: 1; }

.ef-scroll-hint__label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  /* 参考 text-micro 行高固定 1：10px 标签行盒不跟正文 1.5 走 */
  line-height: var(--ef-text-micro--line-height, 1);
  font-feature-settings: "tnum" 1;
  letter-spacing: var(--ef-tracking-label, 0.05em);
  text-transform: uppercase;
}

.ef-scroll-hint__line {
  position: relative;
  width: 1px;
  height: 2.5rem;
  background: var(--ef-line-strong);
}

.ef-scroll-hint__dot {
  position: absolute;
  top: 0;
  left: -2.5px;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 9999px;
  background: var(--ef-accent-ink);
  animation: ef-scroll-hint 1.4s ease-in-out infinite;
}

.ef-scroll-hint__chevron {
  color: var(--ef-accent-ink);
  animation: ef-scroll-hint 1.4s ease-in-out infinite;
}

/*
 * 强制色：系统色替代令牌色。
 * 竖线、光点、箭头都是画出来的图形，背景 / 描边统一成 CanvasText；
 * 箭头只改 color（描边走 currentColor），不能再给背景，否则整个 svg 盒
 * 会被 16×16 的实心块盖住。标签是文字，用 CanvasText 而不是 GrayText，
 * 和参考由 UA 强制出的亮度一致。
 */
@media (forced-colors: active) {
  .ef-scroll-hint { color: CanvasText; }
  .ef-scroll-hint__label { color: CanvasText; }
  .ef-scroll-hint__line { background: CanvasText; }
  .ef-scroll-hint__dot { background: CanvasText; }
  .ef-scroll-hint__chevron { color: CanvasText; }
}
</style>
