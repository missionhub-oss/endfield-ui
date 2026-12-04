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
 * 里面只放 PanelRow；属性行的 dt / dd 语义由 PanelRow 输出。
 */
</script>

<template>
  <dl class="ef-panel-rows">
    <slot />
  </dl>
</template>

<style scoped lang="scss">
.ef-panel-rows {
  margin: 0;
  padding-inline: 1rem;
}
</style>
