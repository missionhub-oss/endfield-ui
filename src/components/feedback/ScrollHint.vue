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
import { ref, watchEffect } from "vue";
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

function measure() {
  const element = props.target ?? null;
  // 指定了容器但它还没挂上：先不显示，等它挂上再量
  if (props.target !== undefined && !element) {
    visible.value = false;
    return;
  }
  const box = element ?? document.documentElement;
  const scrolled = element ? element.scrollTop : window.scrollY;
  const room = box.scrollHeight - box.clientHeight;
  // 确实还能往下滚，并且还没开始滚
  visible.value = room > props.threshold && scrolled <= props.threshold;
}

watchEffect((onCleanup) => {
  const element = props.target ?? null;
  if (props.target !== undefined && !element) {
    visible.value = false;
    return;
  }

  measure();

  const source: EventTarget = element ?? window;
  source.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(measure);
    observer.observe(element ?? document.body);
  }

  onCleanup(() => {
    source.removeEventListener("scroll", measure);
    window.removeEventListener("resize", measure);
    observer?.disconnect();
  });
});
</script>

<template>
  <div
    aria-hidden="true"
    style="pointer-events: none"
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

.ef-scroll-hint.is-visible { opacity: 1; }

.ef-scroll-hint__label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  line-height: 1;
  font-feature-settings: "tnum" 1;
  letter-spacing: 0.05em;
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

@media (forced-colors: active) {
  .ef-scroll-hint { color: GrayText; }
  .ef-scroll-hint__dot,
  .ef-scroll-hint__chevron {
    background: CanvasText;
    color: CanvasText;
  }
}
</style>
