<script lang="ts">
/* 公开类型：三种底纹。 */
export type TextureVariant = "dots" | "grid" | "contour";
</script>

<script setup lang="ts">
/*
 * 铺在内容之下的一层底纹，纯装饰。默认铺满最近的定位祖先：
 * 父容器要自己写 position: relative，需要裁切时再加 overflow: clip。
 * 一个视口选一种；文字下面垫一层实色，别让底纹穿过正文。
 *
 * 用法：
 *   <div class="frame"><Texture /></div>
 *   <Texture variant="grid" />
 *   <Texture variant="contour" style="--contour-size: 11rem" />
 *   <Texture class="relative inset-4" />
 *
 * 三种底纹：dots 印刷网点；grid 工程网格；contour 等高线（贴在右下角）。
 * 图案本身复用全局工具类 dot-grid / blueprint-grid / contour，
 * 组件不复制一份，尺寸始终和工具类保持一致。
 *
 * 默认定位是兜底，不是锁死：使用方传 relative / fixed / inset-* 或任意
 * 自定义单类都能覆盖，不需要强制提升权重。
 */
import { computed, useAttrs } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** dots 点阵；grid 工程网格；contour 等高线。 */
    variant?: TextureVariant;
  }>(),
  { variant: "dots" },
);

/* 参考实现的 variant 直接映射到三个全局工具类。 */
const VARIANT_CLASS: Record<TextureVariant, string> = {
  dots: "dot-grid",
  grid: "blueprint-grid",
  contour: "contour",
};

const attrs = useAttrs();

/* aria-hidden 与 data-variant 固定由组件写，class / style 单独合并。 */
const rootAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    "aria-hidden": _ariaHidden,
    "data-variant": _dataVariant,
    ...rest
  } = attrs;
  return rest;
});

const classes = computed(() => [
  "ef-texture",
  `ef-texture--${props.variant}`,
  VARIANT_CLASS[props.variant],
  attrs.class,
]);
</script>

<template>
  <div
    v-bind="rootAttrs"
    aria-hidden="true"
    :data-variant="variant"
    :class="classes"
    :style="$attrs.style"
  />
</template>

<style scoped lang="scss">
/* 底纹图案由全局工具类提供；这一层只负责装饰语义和默认定位。 */
/*
 * 默认定位与 inset 放进 :where，特异性 0：使用方的 relative / fixed /
 * inset-* 或任意自定义单类（0,1,0）无论样式表顺序都压得过默认值，
 * 等价参考里 tailwind-merge 删除默认定位类的效果。scoped 只把 [data-v]
 * 写进 :where 参数，特异性仍是 0。
 * 代价是宿主用元素选择器写 position 也能压过默认值；要整站统一定位时
 * 直接覆盖即可，这也正是“任意单类可覆盖”的另一面。
 */
:where(.ef-texture) {
  position: absolute;
  inset: 0;
}

/* pointer-events / user-select 是装饰层语义，不随使用方 class 放开。 */
.ef-texture {
  pointer-events: none;
  user-select: none;

  /* 装饰层在高对比与打印下整个去掉。 */
  @media (forced-colors: active), print {
    display: none;
  }
}
</style>
