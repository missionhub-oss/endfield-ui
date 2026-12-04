<script lang="ts">
import type { HTMLAttributes } from "vue";

/* 记号的三档：24 / 32 / 40px，三角占一半。 */
export type PlayMarkSize = "sm" | "md" | "lg";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type PlayMarkOwnProps = {
  size?: PlayMarkSize;
};

/*
 * 公开类型：连同原生 <span> 的属性一起接受，id / title / class / style /
 * data-* 和事件都有补全；aria-hidden 仍可由调用方覆盖，和参考一致。
 */
export type PlayMarkProps = PlayMarkOwnProps & HTMLAttributes;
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

// 手动绑定 attrs：size 写出的 data-size 必须压过调用方手写的同名属性。
defineOptions({ inheritAttrs: false });

withDefaults(defineProps<PlayMarkOwnProps>(), { size: "md" });
</script>

<template>
  <span
    class="ef-play-mark"
    aria-hidden="true"
    v-bind="$attrs"
    :data-size="size"
  >
    <TriangleRight />
  </span>
</template>

<style scoped lang="scss">
/*
 * 默认样式放在 :where 里（零特异性）：使用方要用 class 改尺寸、底色或圆角时，
 * 自己的类总能盖过来，和参考 cn() 合并单个 class 的效果一致。
 * 尺寸走自定义属性，三档规则只改值，不直接占住 width / height。
 * 有意不随主题变：它压在图上。黄色压在浅色图上时，认它靠的是里面的三角。
 */
:where(.ef-play-mark) {
  --ef-play-mark-size: 2rem;

  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--ef-play-mark-size);
  height: var(--ef-play-mark-size);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-action);
  color: var(--ef-on-action);
}

.ef-play-mark[data-size="sm"] {
  --ef-play-mark-size: 1.5rem;

  :deep(svg) { width: 0.75rem; height: 0.75rem; }
}

.ef-play-mark[data-size="md"] {
  --ef-play-mark-size: 2rem;

  :deep(svg) { width: 1rem; height: 1rem; }
}

.ef-play-mark[data-size="lg"] {
  --ef-play-mark-size: 2.5rem;

  :deep(svg) { width: 1.25rem; height: 1.25rem; }
}
</style>
