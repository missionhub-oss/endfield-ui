<script setup lang="ts">
/*
 * 面板正文：默认四周 1rem 内边距。
 *
 * 用法：
 *   <PanelBody>面板的底色只比页面差一档，靠 1px 的线分层。</PanelBody>
 *   <PanelBody class="actions">…</PanelBody>
 *
 * class / style / 原生属性直接落到这个 div 上。
 */
</script>

<template>
  <div class="ef-panel-body">
    <slot />
  </div>
</template>

<style scoped lang="scss">
.ef-panel-body {
  padding: 1rem;
}
</style>
