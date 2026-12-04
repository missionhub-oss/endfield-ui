<script lang="ts">
/* 公开类型：条高两档。 */
export type HazardStripeSize = "sm" | "md";
</script>

<script setup lang="ts">
/*
 * 警示条纹：黄黑相间的窄条，和红色一样带“危险 / 施工”的含义。
 * 放在删除确认、不可逆操作这类区域的边缘；一个视口最多一处，普通内容不要用。
 * 它只是装饰：危险的含义必须另外用文字写出来。
 *
 * 用法：
 *   <HazardStripe />
 *   <HazardStripe size="sm" />
 *
 * 有意不随主题变：警示条纹在哪种底色上都是黄黑两色。
 */
import { computed } from "vue";

// 装饰层必须始终对读屏隐藏，调用方传入的 aria-hidden 不能覆盖。
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 条高 6px 或 12px。 */
    size?: HazardStripeSize;
  }>(),
  { size: "md" },
);

const classes = computed(() => [
  "ef-hazard-stripe",
  `ef-hazard-stripe--${props.size}`,
]);
</script>

<template>
  <div v-bind="$attrs" :class="classes" :data-size="size" aria-hidden="true" />
</template>

<style scoped lang="scss">
/* 条宽固定 12px：细条只是被裁得更矮，斜纹不会跟着变密。 */
.ef-hazard-stripe {
  width: 100%;
  background-image: repeating-linear-gradient(
    -45deg,
    var(--ef-signal) 0 var(--hazard-size, 12px),
    var(--ef-neutral-900) var(--hazard-size, 12px)
      calc(var(--hazard-size, 12px) * 2)
  );
  /* 纯装饰：不挡点击，也不参与文本选择。 */
  pointer-events: none;
  user-select: none;

  &--sm {
    height: 0.375rem;
  }

  &--md {
    height: 0.75rem;
  }

  /* 装饰层在高对比与打印下整个去掉；危险含义仍由文字承担。 */
  @media (forced-colors: active), print {
    display: none;
  }
}
</style>
