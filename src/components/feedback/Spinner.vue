<script setup lang="ts">
/*
 * 行内加载指示：一个匀速旋转的小方块，颜色继承文字。
 *
 * 用法：
 *   <Spinner />                       读屏会听到“加载中”
 *   <Spinner label="" />              旁边已有说明文字时，纯装饰
 *   <Spinner size="sm" />             12px；默认 16px
 *
 * 圆环用 ProgressRing；整块内容加载用 Skeleton。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 12px 或 16px。 */
    size?: "sm" | "md";
    /** 读屏文案；传空串表示纯装饰。 */
    label?: string;
  }>(),
  { size: "md", label: "加载中" },
);

const className = computed(() => `ef-spinner ef-spinner--${props.size}`);
</script>

<template>
  <span v-if="label" role="status" :class="className">
    <span class="ef-spinner__box" aria-hidden="true" />
    <span class="ef-spinner__label">{{ label }}</span>
  </span>
  <span v-else :class="className" aria-hidden="true">
    <span class="ef-spinner__box" />
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-spinner {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  vertical-align: middle;
}

.ef-spinner--sm { width: 12px; height: 12px; }
.ef-spinner--md { width: 16px; height: 16px; }

/* 底色画的旋转方块；高对比模式换成 CanvasText，避免被系统换成页面色后消失 */
.ef-spinner__box {
  display: block;
  width: 100%;
  height: 100%;
  background: currentColor;
  animation: ef-spin 1s linear infinite;

  @media (forced-colors: active) {
    background: CanvasText;
  }

  /* 减少动态效果：停成 45° 的菱形，形状仍然表示“正在进行” */
  @media (prefers-reduced-motion: reduce) {
    rotate: 45deg;
    animation: none;
  }
}

.ef-spinner__label { @include sr-only; }
</style>
