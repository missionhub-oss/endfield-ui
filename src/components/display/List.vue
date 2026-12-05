<script lang="ts">
import type { HTMLAttributes, InjectionKey, Ref } from "vue";

export type ListVariant = "plain" | "band";

/*
 * 根是原生 <ul>：除 variant 外，id、role、aria-*、data-*、事件等原生属性
 * 也要出现在公开的 ListProps 里。@vue-ignore 只影响运行时——这些属性
 * 不注册成 props，继续作为 attrs 落到 <ul>。
 */
/** 组件自己的 props；运行时只声明这些，其余原生 ul 属性继续走 attrs。 */
type ListOwnProps = {
  /**
   * plain 行间一条 1px 的线，默认；
   * band 浅色画布上一条条固定深色的行，行间留缝。
   */
  variant?: ListVariant;
};

export interface ListProps
  extends ListOwnProps,
    /* @vue-ignore */ HTMLAttributes {
  /** 测试与埋点常用的原生 data-* 钩子；Vue 的 HTMLAttributes 不含它们。 */
  [key: `data-${string}`]: unknown;
}

/** 行要知道自己是不是在行带里：选中的表达方式不同。 */
export const listVariantKey: InjectionKey<Readonly<Ref<ListVariant>>> =
  Symbol("ef-list-variant");
</script>

<script setup lang="ts">
/*
 * 列表行的容器，外圈不描边，里面只放 ListRow。
 *
 * 用法：
 *   <List aria-label="采样点">
 *     <ListRow end="42.5 m">管廊北段</ListRow>
 *     <ListRow selected end="118.0 m">第三岩层</ListRow>
 *   </List>
 *
 *   <List variant="band">…</List>   深色行带，选中行整行反转成白底
 */
import { computed, provide } from "vue";

const props = withDefaults(defineProps<ListProps>(), { variant: "plain" });

provide(
  listVariantKey,
  computed(() => props.variant),
);
</script>

<template>
  <ul class="ef-list" :class="`ef-list--${variant}`" :data-variant="variant">
    <slot />
  </ul>
</template>

<style scoped lang="scss">
/*
 * 根盒的清理与 reset 的 `ul { margin: 0; padding: 0; list-style: none }` 一致，
 * 正文颜色沿用参考的 text-ink。整条规则放进 :where 把特异性压到 0：
 * 使用方一个普通 class 就能改外边距、内边距和文字色，不受加载顺序影响；
 * reset 里的 ul 规则给的是同样的 0 值，先后加载都不改变默认外观。
 * 需要与样式顺序无关时，用 --ef-list-ink 变量。
 */
:where(.ef-list) {
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--ef-list-ink, var(--ef-ink));
}

/*
 * 与参考的 divide-y 一致：除最后一行外，直接子元素的下缘画 1px 线。
 * 只把组件类放进 :where：:not(:last-child) 保留 0,1,0 特异性，
 * 压过晚加载的 reset `* { border: 0 solid }`（0,0,0），分隔线不会消失；
 * 使用方的单个行级 class 仍是同一档特异性，后加载即可覆盖。
 * 不能把整条选择器放进 :where，那样是 0 特异性，会输给 reset。
 * 原生入口的直接子元素是 <ef-list-row> 宿主，单独排除，避免宿主和自己
 * 里面的行各描一次边。
 */
:where(.ef-list--plain) > :deep(:not(:last-child):where(:not(ef-list-row))) {
  border-bottom: 1px solid var(--ef-line);
}

/*
 * 原生入口的行宿主是 display: contents（web-host 的结构件策略），宿主不生成盒子，
 * 画在宿主上的边框不会显示；这时把线落到宿主里的行上。只认 ef-list-row，
 * Vue 入口直接渲染的 li 不会被重复描边。宿主的盒模型由 web-host 统一处理，
 * 组件不再把任意非 li 子元素强制成块。
 */
:where(.ef-list--plain) > :deep(:where(ef-list-row:not(:last-child)) > .ef-list-row) {
  border-bottom: 1px solid var(--ef-line);
}

/*
 * 直接 defineCustomElement、没装 web-host 宿主样式时 ef-list-row 是 inline，
 * 撑不开整行。这条兜底是 0 特异性：web-host 的 `ef-list-row { display: contents }`
 * 是 0,0,1，永远压过它；只在没有宿主样式时生效。只认 ef-list-row，
 * 不会动 Vue 入口里使用方自己的非 li 子元素。
 */
:global(:where(.ef-list--plain > ef-list-row)) {
  display: block;
}

/*
 * 行带：凹陷的画布上一条条深色的行，行间留 6px 的缝。
 * 布局、缝和底色是 0 特异性（reset 不碰这三项）：消费方一个普通 class
 * 就能换成自己的排列或透明底，和参考里可被 tailwind-merge 替换的
 * flex-col / gap-1.5 / bg-surface-sunken 等价。
 */
:where(.ef-list--band) {
  display: flex;
  flex-direction: column;
  gap: var(--ef-list-gap, 0.375rem);
  background-color: var(--ef-list-bg, var(--ef-surface-sunken));
}

/*
 * 画布内边距不能进 :where：reset 的 `ul { padding: 0 }` 是 0,0,1 且晚于
 * 组件样式，会把 12px 清零。这里保持单类（0,1,0），消费方后加载的单个
 * class 仍可覆盖；需要与顺序无关时用 --ef-list-band-padding。
 */
:global(.ef-list--band) {
  padding: var(--ef-list-band-padding, 0.75rem);
}

/*
 * 原生入口的宿主 <ef-list> 默认 inline；参考的列表根是块级 <ul>，
 * 块级化后宽高与自动外边距才按块级盒计算。根因在 web.ts 的宿主策略，
 * 这里先守住本组件。
 */
:global(:where(ef-list)) {
  display: block;
}
</style>
