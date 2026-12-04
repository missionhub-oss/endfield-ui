<script lang="ts">
/* 公开类型：臂长档位，名字与设计规范一致。 */
export type CornerBracketsSize = "sm" | "md";
</script>

<script setup lang="ts">
/*
 * 角括号：四角各一个 L 形短线，把里面的东西框出来。
 * 用于矩阵里的单选（物品格、名册卡、图鉴）；列表行用左缘色条，页签用底色，都不用它。
 *
 * 用法：
 *   <CornerBrackets><button type="button">01</button></CornerBrackets>
 *   <CornerBrackets size="md" :visible="selected === 2">…</CornerBrackets>
 *
 * 括号画在盒子之外 4px：所在容器不能贴着盒子裁切。
 * 出现时八段短线从角的顶点伸到满长（200ms），消失是直接消失。
 * 括号只是给眼睛看的，选中态另外要有 aria-selected / aria-pressed。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 要不要画括号，默认画。用作选中态时把选中状态传进来。 */
    visible?: boolean;
    /** 臂长 12px 或 16px。 */
    size?: CornerBracketsSize;
  }>(),
  { visible: true, size: "sm" },
);

const classes = computed(() => [
  "ef-corner-brackets",
  `ef-corner-brackets--${props.size}`,
]);
</script>

<template>
  <div
    :class="classes"
    :data-visible="visible ? '' : undefined"
    :data-size="size"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 宿主自己定位；可见时才生成 ::after，隐藏时连伪元素都不存在。 */
.ef-corner-brackets {
  position: relative;
  --bracket-arm: 0.75rem; /* sm：12px */

  &--md {
    --bracket-arm: 1rem; /* md：16px */
  }

  &[data-visible] {
    @include corner-brackets;

    /* 八段线从角的顶点长到满长；只写起点，终点就是括号本身。 */
    &::after {
      animation: ef-bracket-in var(--ef-duration-fast) var(--ef-ease-exit) both;
    }
  }

  /* 强制色下背景图会被系统抹掉，用系统高亮色画一圈等效的选中框。 */
  @media (forced-colors: active) {
    &[data-visible] {
      outline: 2px solid Highlight;
      outline-offset: 4px;
    }
  }
}
</style>
