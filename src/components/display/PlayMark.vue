<script lang="ts">
/* 记号的三档：24 / 32 / 40px，三角占一半。 */
export type PlayMarkSize = "sm" | "md" | "lg";
</script>

<script setup lang="ts">
/*
 * 播放记号：黄色小方块 + 墨色三角，只是一个记号，不能点，对读屏隐藏。
 *
 * 用法：
 *   <PlayMark />
 *   <PlayMark size="lg" />
 *
 * 整张卡已经是一个链接时用它（媒体卡的 video）；要它自己能点用 PlayButton。
 */
import { TriangleRight } from "../../icons/TriangleRight";

withDefaults(defineProps<{ size?: PlayMarkSize }>(), { size: "md" });
</script>

<template>
  <span class="ef-play-mark" :data-size="size" aria-hidden="true">
    <TriangleRight />
  </span>
</template>

<style scoped lang="scss">
/* 有意不随主题变：它压在图上。黄色压在浅色图上时，认它靠的是里面的三角 */
.ef-play-mark {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--ef-radius-xs);
  background: var(--ef-action);
  color: var(--ef-on-action);
}

.ef-play-mark[data-size="sm"] {
  width: 1.5rem;
  height: 1.5rem;

  :deep(svg) { width: 0.75rem; height: 0.75rem; }
}

.ef-play-mark[data-size="md"] {
  width: 2rem;
  height: 2rem;

  :deep(svg) { width: 1rem; height: 1rem; }
}

.ef-play-mark[data-size="lg"] {
  width: 2.5rem;
  height: 2.5rem;

  :deep(svg) { width: 1.25rem; height: 1.25rem; }
}

@media (forced-colors: active) {
  .ef-play-mark { border: 1px solid ButtonText; }
}
</style>
