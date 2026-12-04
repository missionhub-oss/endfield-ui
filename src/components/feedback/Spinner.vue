<script setup lang="ts">
/*
 * 行内加载指示：一个匀速旋转的小方块，颜色继承文字。
 *
 * 用法：
 *   <Spinner />                       读屏会听到“加载中”
 *   <Spinner label="正在同步" />       换一句读屏文案
 *   <Spinner :label="null" />         旁边已有说明文字时，纯装饰；空串同义
 *   <Spinner size="sm" />             12px；默认 16px
 *   <Spinner class="my-spinner" />    纯装饰时可直接用 class / style 改尺寸或方块底色
 *
 * 圆环用 ProgressRing；整块内容加载用 Skeleton。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 12px 或 16px。 */
    size?: "sm" | "md";
    /** 读屏文案；传 null（或空串）表示纯装饰。 */
    label?: string | null;
  }>(),
  { size: "md", label: "加载中" },
);

/* 参考只在 label === null 时退回装饰态；空串是这边原有的装饰写法，一起保留 */
const decorative = computed(() => props.label === null || props.label === "");
/* 纯装饰时根元素就是方块本身，使用方的 class / style 能直接改尺寸和底色；
   模板顶层不能留注释，否则组件变多根 Fragment，role/class 契约和 attrs 继承都会断 */
const className = computed(() => `ef-spinner ef-spinner--${props.size}`);
</script>

<template>
  <span
    v-if="decorative"
    :class="[className, 'ef-spinner--bare', 'ef-spinner__box']"
    aria-hidden="true"
  />
  <span v-else role="status" :class="className">
    <span class="ef-spinner__box" aria-hidden="true" />
    <span class="ef-spinner__label">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 内建样式放在 :where 里（零特异性）：参考把 className 合并在内建类之后，
 * 使用方写 size-2 / bg-action 这类自己的类时，能真的盖过默认尺寸和底色。
 */
:where(.ef-spinner) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  vertical-align: middle;
  width: 1rem;
  height: 1rem;
}

:where(.ef-spinner--sm) { width: 0.75rem; height: 0.75rem; }
:where(.ef-spinner--md) { width: 1rem; height: 1rem; }

@mixin spinner-square {
  background: currentColor;
  animation: ef-spin 1s linear infinite;
}

/* 旋转方块：有读屏文字时是外层里的子元素，纯装饰时外层自己带这个类 */
:where(.ef-spinner__box) {
  display: block;
  @include spinner-square;
}

/* 只有作为子元素时才填满外层；装饰态根元素的尺寸由 size 类给 */
:where(.ef-spinner:not(.ef-spinner--bare) .ef-spinner__box) {
  width: 100%;
  height: 100%;
}

/* 装饰态的外层就是方块：参考这里是 inline-block，不是 inline-flex */
:where(.ef-spinner--bare) {
  display: inline-block;
}

/* 高对比模式用正常优先级：使用方另上了底色时，方块也不能被系统换成页面色后消失 */
@media (forced-colors: active) {
  .ef-spinner__box {
    background: CanvasText;
  }
}

/* 减少动态效果：停成 45° 的菱形，形状仍然表示“正在进行” */
@media (prefers-reduced-motion: reduce) {
  .ef-spinner__box {
    rotate: 45deg;
    animation: none;
  }
}

.ef-spinner__label { @include sr-only; }
</style>
