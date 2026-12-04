<script lang="ts">
import type { HTMLAttributes } from "vue";

/* 公开类型：三种画法。 */
export type GhostTextVariant = "hatch" | "outline" | "solid";

/*
 * 公开类型：连同原生 <span> 的属性一起接受。
 * 原生属性只参与类型，不生成运行时 prop，继续走 attrs 透传。
 */
export interface GhostTextProps extends /* @vue-ignore */ HTMLAttributes {
  /**
   * hatch 字形透明、细斜纹填充，版块分隔与背景；
   * outline 字形透明、只有浅色描边，章节编号与完成态；
   * solid 纯墨色，越过容器边界被截断。
   */
  variant?: GhostTextVariant;
}
</script>

<script setup lang="ts">
/*
 * 镂空巨字：版面背景层里的一个词或一个编号，不是标题。
 * 它只管长相与隐藏：放在哪、被谁裁切由使用方定——通常是绝对定位在一个
 * relative + overflow-clip 的版块里。字号默认是巨字档，用 class 换。
 *
 * 用法：
 *   <GhostText>//Archive</GhostText>
 *   <GhostText variant="outline">Section 03</GhostText>
 *   <GhostText variant="solid" style="font-size: 4rem">//Record</GhostText>
 *
 * 内容要短，写与版块相关的真实词语；一个版块一个；窄屏上往往直接去掉更好。
 * 颜色用 --ghost-ink 改；字号也可以用 --ef-text-ghost 统一覆盖。
 */
import { computed, useAttrs } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<GhostTextProps>(), {
  variant: "hatch",
});

const attrs = useAttrs();

/* aria-hidden 固定为 true，data-variant 跟 prop 走，两者都不允许透传覆盖。 */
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
  "ef-ghost-text",
  `ef-ghost-text--${props.variant}`,
  attrs.class,
]);
</script>

<template>
  <span
    v-bind="rootAttrs"
    aria-hidden="true"
    :data-variant="variant"
    :class="classes"
    :style="$attrs.style"
  ><slot /></span>
</template>

<style scoped lang="scss">
/*
 * 基础排版放进 :where，特异性 0：使用方的字号、display、大小写、换行、
 * 选择与指针 class（0,1,0）无论样式表顺序都压得过默认值，等价参考的
 * tailwind-merge 删除默认类。scoped 只会把 [data-v] 写进 :where 参数，
 * 特异性仍是 0。
 * 代价是宿主直接写 span { … }（0,0,1）也会覆盖这些默认值；要主题级统一
 * 改字号仍可用 --ef-text-ghost / --ef-text-ghost-line-height / --ef-tracking-ghost。
 */
:where(.ef-ghost-text) {
  display: block;
  font-family: var(--ef-font-display);
  /* 字号、行高、字距、宽度轴都能从主题令牌改；令牌没定义时用参考默认值。 */
  font-size: var(--ef-text-ghost, clamp(5rem, 10.4vw, 12.5rem));
  font-variation-settings: var(
    --ef-font-display--font-variation-settings,
    "wdth" 125
  );
  font-weight: 800;
  letter-spacing: var(--ef-tracking-ghost, -0.04em);
  line-height: var(--ef-text-ghost-line-height, 1);
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}

:global(.ef-ghost-text--hatch) {
  /* 斜纹镂空：文字颜色透明，斜纹只从字形里透出来。 */
  color: transparent;
  background-image: repeating-linear-gradient(
    -45deg,
    var(--ghost-ink, var(--ef-ink)) 0 0.75px,
    transparent 0 calc(var(--hatch-size, var(--ef-hatch-size, 6px)) * 0.7071)
  );
  -webkit-background-clip: text;
  background-clip: text;
  opacity: 0.6;
}

:global(.ef-ghost-text--outline) {
  /* 描边镂空：只有一圈 1.5px 的浅色线，不填色。 */
  color: transparent;
  -webkit-text-stroke: 1.5px
    var(--ghost-ink, color-mix(in srgb, var(--ef-ink) 22%, transparent));
}

:global(.ef-ghost-text--solid) {
  /* 实心：纯墨色，靠容器截断。 */
  color: var(--ef-ink);
}

/* 装饰层在高对比与打印下整个去掉。 */
@media (forced-colors: active), print {
  :global(.ef-ghost-text) {
    display: none;
  }
}
</style>
