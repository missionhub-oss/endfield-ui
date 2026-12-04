<script setup lang="ts">
/*
 * 顶栏：窄屏上的主导航。
 *
 * 用法：
 *   <TopBar>
 *     <template #brand><a href="/">第七勘探队</a></template>
 *     <template #tools><IconButton aria-label="切换主题">…</IconButton></template>
 *     <template #action><Button variant="action">控制台</Button></template>
 *     <template #menu><IconButton aria-label="打开菜单">…</IconButton></template>
 *   </TopBar>
 *
 * 从左到右是标志、空白、工具图标钮、主行动、菜单钮；它只管排版。
 * 栏目本身不排在这一条里，收进全屏菜单。
 */
/*
 * 栏目容器始终存在；空的那一格由 CSS 的 :empty 收掉。
 * 这样原生 Web Components 升级时插槽晚到，也不会整块消失。
 */
</script>

<template>
  <header class="ef-top-bar">
    <div class="ef-top-bar__brand"><slot name="brand" /></div>

    <div class="ef-top-bar__main">
      <slot />
    </div>

    <div class="ef-top-bar__tools"><slot name="tools" /></div>
    <div class="ef-top-bar__action"><slot name="action" /></div>
    <div class="ef-top-bar__menu"><slot name="menu" /></div>
  </header>
</template>

<style scoped lang="scss">
/* 设计规范的顶栏是实底 + 环境阴影 + 底边线，不带毛玻璃 */
.ef-top-bar {
  position: sticky;
  top: 0;
  z-index: var(--ef-z-nav);
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
  height: 3.5rem;
  padding-inline: 1rem;
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  box-shadow: var(--ef-shadow-lg);
}

.ef-top-bar__brand {
  display: flex;
  min-width: 0;
  align-items: center;
}

.ef-top-bar__brand:empty,
.ef-top-bar__tools:empty,
.ef-top-bar__action:empty,
.ef-top-bar__menu:empty {
  display: none;
}

.ef-top-bar__main {
  min-width: 0;
  flex: 1;
}

.ef-top-bar__tools {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.25rem;
}

.ef-top-bar__action,
.ef-top-bar__menu {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

@media (forced-colors: active) {
  .ef-top-bar {
    border-bottom-color: CanvasText;
  }
}
</style>
