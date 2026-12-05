<script lang="ts">
/*
 * 公开类型：组件自己的 props + 原生 <span> 的属性面。
 *
 * 运行时只用 TagOwnProps 注册 props；原生属性留在类型里，继续经
 * $attrs 落到唯一的根 span，不会变成需要显式声明的 prop。
 */
import type { HTMLAttributes } from "vue";

export type TagVariant = "solid" | "outline" | "inverse" | "muted" | "accent" | "gain";
export type TagSize = "sm" | "md";

/** 组件自己的 props；运行时只声明这些。 */
export interface TagOwnProps {
  /** 直角标签的配色角色。 */
  variant?: TagVariant;
  /** 20 / 28px 高。 */
  size?: TagSize;
  /** 等宽数字，用于日期、编号。 */
  numeric?: boolean;
  /** 左上角加一个小红三角，标出一组里需要留意的那一个。 */
  marked?: boolean;
}

/*
 * defineProps 的类型：自有字段放在 TagOwnProps 里，原生属性用 Vue 的忽略
 * 注释排除在运行时声明之外。不能把自有字段直接写进 extends 导入类型的
 * 接口体——@vue/compiler-sfc 会整段丢掉运行时 props。
 * 共享的 TagProps 别名取自这里的 $props，因此 TSX / h() 也能补全 aria-*、
 * data-*、id 和事件。
 */
interface TagRuntimeProps extends TagOwnProps, /* @vue-ignore */ HTMLAttributes {
  /** 原生 data-* 属性透传到根节点。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 直角标签：归档性的、不变的信息。
 *
 * 用法：
 *   <Tag>PV</Tag>
 *   <Tag variant="accent">NEW</Tag>
 *   <Tag variant="outline" numeric>2026.12.04</Tag>
 *   <Tag variant="solid" marked>需要留意</Tag>
 *
 * 变体：solid 深灰、outline 白底细边、inverse 墨底、muted 浅灰、
 *       accent 黄底、gain 荧光黄绿（增益）。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<TagRuntimeProps>(), {
  variant: "solid",
  size: "md",
  numeric: false,
  marked: false,
});

const classes = computed(() => [
  "ef-tag",
  `ef-tag--${props.variant}`,
  `ef-tag--${props.size}`,
  { "ef-tag--numeric": props.numeric, "ef-tag--marked": props.marked },
]);
</script>

<template>
  <span :class="classes" :data-variant="variant" :data-marked="marked ? '' : undefined">
    <slot />
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* :where 把内建样式压到 0 优先级：参考把 className 合并在内建类之后，
   使用方按 Story 写 font-tech / font-bold / text-* / bg-* 时能真的盖过它。 */
:where(.ef-tag) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}

:where(.ef-tag--sm) { height: 1.25rem; padding-inline: 0.375rem; font-size: var(--ef-text-xs); }
:where(.ef-tag--md) { height: 1.75rem; padding-inline: 0.625rem; font-size: var(--ef-text-sm); }

:where(.ef-tag--solid) {
  border-radius: var(--ef-radius-xs);
  background: var(--ef-control);
  color: var(--ef-on-control);
}
/*
 * 细边用 :global 保持 0,1,0 单类特异性：与参考的 border 工具类同级，
 * 使用方写一个 `.border-0` 就能按加载顺序覆盖；同时仍压过 reset 的
 * `* { border: 0 solid }`（0,0,0），不会被抹掉。需要与顺序无关时用
 * --ef-tag-outline-border 变量。
 */
:global(.ef-tag--outline) { border: var(--ef-tag-outline-border, 1px solid var(--ef-line-strong)); }
:where(.ef-tag--outline) {
  background: var(--ef-surface);
  color: var(--ef-ink);
}
:where(.ef-tag--inverse) {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}
:where(.ef-tag--muted) {
  background: var(--ef-surface-sunken);
  color: var(--ef-ink);
}
:where(.ef-tag--accent) {
  background: var(--ef-action);
  color: var(--ef-on-action);
}
:where(.ef-tag--gain) {
  background: var(--ef-gain);
  color: var(--ef-neutral-900);
}

/* 数字体：写在基础规则之后，同为零优先级时靠顺序盖过 500 字重 */
:where(.ef-tag--numeric) {
  font-family: var(--ef-font-tech);
  font-weight: 700;
  @include tabular;
}

/*
 * 左上角的小红三角：用背景裁出来，不占位。
 * 定位和伪元素都保持单类特异性（0,1,0 / 0,1,1），和参考的 relative /
 * before:bg-* 工具类同级，使用方一个类就能改位置或颜色；背景色另给
 * --ef-tag-marked-color 变量，样式加载顺序不确定时也能覆盖。
 */
:global(.ef-tag--marked) { position: relative; }

:global(.ef-tag--marked::before) {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 0.375rem;
  height: 0.375rem;
  background: var(--ef-tag-marked-color, var(--ef-alert));
  clip-path: polygon(0 0, 100% 0, 0 100%);
}

/*
 * 原生入口的宿主 <ef-tag> 默认是 inline；内层是 28/20px 的 inline-flex，
 * 宿主 24px 行盒会让标签上下各溢 1px。根因在 web.ts 的统一宿主策略，
 * 这里先守住本组件：宿主改成同样的 inline-flex，并作为 flex item 时不收缩。
 * :where 让整条规则保持 0 特异性，使用方任意 class / 元素规则都能覆盖。
 */
:global(:where(ef-tag)) {
  display: inline-flex;
  flex-shrink: 0;
}
</style>
