<script lang="ts">
/*
 * PanelRows 的属性类型：根节点是普通 <dl>，接受全部 <dl> 属性
 * （id、aria-*、data-*、class、style、事件监听器）。没有自定义 prop。
 * 类型只在这里给 defineProps 用；公开别名由 src/types/props.ts 导出。
 */
import type { HTMLAttributes } from "vue";

interface PanelRowsProps extends /* @vue-ignore */ HTMLAttributes {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 属性行的容器：一个没有圆角、没有外边距的 <dl>，左右各留 1rem。
 *
 * 用法：
 *   <PanelRows>
 *     <PanelRow label="采样点">128</PanelRow>
 *     <PanelRow label="平均深度">42.5 m</PanelRow>
 *   </PanelRows>
 *
 *   <PanelRows class="tight">…</PanelRows>
 *
 * 里面只放 PanelRow；属性行的 dt / dd 语义由 PanelRow 输出。
 * class / style / 原生属性直接落到这个 <dl> 上。
 */
defineProps<PanelRowsProps>();
</script>

<template>
  <dl class="ef-panel-rows">
    <slot />
  </dl>
</template>

<style scoped lang="scss">
/* 用 :where 把权重压到 0，使用方的 class 才能像参考的 cn() 一样直接覆盖
   默认间距；默认值仍是上下 0、左右 1rem。 */
:where(.ef-panel-rows) {
  margin: 0;
  padding-inline: 1rem;
}
</style>
