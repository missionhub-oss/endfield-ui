<script lang="ts">
import type { PlayMarkSize } from "./PlayMark.vue";

export type PlayButtonSize = PlayMarkSize;
</script>

<script setup lang="ts">
/*
 * 播放钮：和播放记号同一个画法的按钮，给“点了就在原地播放”的封面用。
 *
 * 用法：
 *   <PlayButton />
 *   <PlayButton size="lg" aria-label="播放：秋季勘探计划 · 预告" />
 *   <PlayButton disabled aria-label="播放（不可用）" />
 *
 * 悬停时三角让一步；小号的点击区用伪元素向外补到 40px。
 */
import { computed } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";

const props = withDefaults(
  defineProps<{
    /** 默认“播放”。一页有好几个时写明播的是什么。 */
    "aria-label"?: string;
    size?: PlayMarkSize;
    disabled?: boolean;
    type?: "button" | "submit" | "reset";
  }>(),
  { size: "md", disabled: false, type: "button" },
);

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed<string | undefined>(() => {
  const label = (props as unknown as { ariaLabel?: string | null }).ariaLabel;
  // 只有未传时才回退“播放”；显式 null 表示不要可访问名称
  if (label === undefined) return "播放";
  return label ?? undefined;
});
</script>

<template>
  <button
    class="ef-play-button"
    :type="type"
    :disabled="disabled"
    :aria-label="ariaLabel"
    :data-size="size"
  >
    <TriangleRight class="ef-play-button__triangle" />
  </button>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-play-button {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--ef-radius-xs);
  background: var(--ef-action);
  color: var(--ef-on-action);
  /* 和参考的 transition-colors 一致：底色与三角的 currentColor 一起过渡 */
  transition-property:
    color,
    background-color,
    border-color,
    fill,
    stroke,
    text-decoration-color;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);
  @include focus-ring;

  &:not(:disabled):active { background: var(--ef-action-pressed); }

  &:disabled {
    cursor: not-allowed;
    background: var(--ef-disabled);
    color: var(--ef-on-disabled);
  }
}

.ef-play-button[data-size="sm"] {
  width: 1.5rem;
  height: 1.5rem;

  :deep(svg) { width: 0.75rem; height: 0.75rem; }
}

/* 24px 小于触屏的最小点击区，用伪元素向外补到 40px */
.ef-play-button[data-size="sm"]::after {
  content: "";
  position: absolute;
  inset: -0.5rem;
}

.ef-play-button[data-size="md"] {
  width: 2rem;
  height: 2rem;

  :deep(svg) { width: 1rem; height: 1rem; }
}

.ef-play-button[data-size="lg"] {
  width: 2.5rem;
  height: 2.5rem;

  :deep(svg) { width: 1.25rem; height: 1.25rem; }
}

/* 悬停：记号让一步，和 text 按钮的斜箭头悬停时挪一下是同一种做法 */
.ef-play-button__triangle {
  transition: translate var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-play-button:not(:disabled):hover .ef-play-button__triangle,
.ef-play-button:not(:disabled):active .ef-play-button__triangle {
  translate: 2px 0;
}

@media (forced-colors: active) {
  .ef-play-button { border: 1px solid ButtonText; }
  .ef-play-button:disabled { border-color: GrayText; color: GrayText; }
}
</style>
