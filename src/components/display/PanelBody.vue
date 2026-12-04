<script lang="ts">
/*
 * PanelBody 的属性类型：根节点是普通 div，接受全部 div 属性
 * （id、role、aria-*、data-*、style、事件监听器）。没有自定义 prop。
 * 类型只在这里给 defineProps 用；公开别名由 src/types/props.ts 导出。
 */
import type { HTMLAttributes } from "vue";

interface PanelBodyProps extends /* @vue-ignore */ HTMLAttributes {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 面板正文：默认四周 1rem 内边距。
 *
 * 用法：
 *   <PanelBody>面板的底色只比页面差一档，靠 1px 的线分层。</PanelBody>
 *   <PanelBody class="actions">…</PanelBody>
 *   <PanelBody class="tight">内边距由使用方清零</PanelBody>
 *
 * class / style / 原生属性直接落到这个 div 上。
 */
defineProps<PanelBodyProps>();
</script>

<template>
  <div class="ef-panel-body">
    <slot />
  </div>
</template>

<style scoped lang="scss">
/* 用 :where 把权重压到 0，使用方的 padding 类才能像参考的 tailwind-merge 一样
   直接换成别的间距；默认值仍是 1rem。 */
:where(.ef-panel-body) {
  padding: 1rem;
}
</style>
