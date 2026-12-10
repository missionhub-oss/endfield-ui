<script lang="ts">
/* 公开类型：顶栏表面风格。 */
export type TopBarSurface = "solid" | "frosted";
</script>

<script setup lang="ts">
/*
 * 顶栏：窄屏上的主导航。
 *
 * 用法：
 *   <TopBar>
 *     <template #brand><a href="/">第七勘探队</a></template>
 *     <template #tools><IconButton aria-label="切换主题">…</IconButton></template>
 *     <template #action><NavAction href="/console">控制台</NavAction></template>
 *     <template #menu><NavMenu title="菜单">…</NavMenu></template>
 *   </TopBar>
 *   <TopBar surface="frosted">…</TopBar>
 *
 * 从左到右是标志、空白、工具图标钮、主行动、菜单钮；它只管排版。
 * 栏目本身不排在这一条里，收进全屏菜单。
 */
import { defineComponent, provide } from "vue";
import { navActionLayoutKey } from "./NavAction.vue";

withDefaults(
  defineProps<{
    /** solid 实底 + 环境阴影；frosted 半透明毛玻璃 + 1px 底线、无阴影。 */
    surface?: TopBarSurface;
  }>(),
  { surface: "solid" },
);

/*
 * 主行动在顶栏里是 40px 的横块；即使顶栏被放进菜单、侧轨这类
 * 提供了 block / stacked 的祖先里，也要按 inline 排。
 * 只在 #action 子树里提供：标志、标题、工具、菜单槽继续听外层的，
 * 或者按 NavAction 自己写的 layout 排。
 */
const TopBarActionLayout = defineComponent({
  name: "TopBarActionLayout",
  setup(_, { slots }) {
    provide(navActionLayoutKey, "inline");
    return () => slots.default?.();
  },
});
/*
 * 栏目容器始终存在；空的那一格由 CSS 的 :empty 收掉。
 * 这样原生 Web Components 升级时插槽晚到，也不会整块消失。
 * 菜单槽例外：参考里菜单钮直接是 header 的子项，不再包一层。
 */
</script>

<template>
  <header class="ef-top-bar" :class="`ef-top-bar--${surface}`" :data-surface="surface">
    <div class="ef-top-bar__brand"><slot name="brand" /></div>

    <div class="ef-top-bar__main">
      <slot />
    </div>

    <div class="ef-top-bar__tools"><slot name="tools" /></div>
    <div class="ef-top-bar__action"><TopBarActionLayout><slot name="action" /></TopBarActionLayout></div>
    <slot name="menu" />
  </header>
</template>

<style scoped lang="scss">
/*
 * 位置、尺寸和排版写在 :where 里（零特异性）：使用方传 class="static" /
 * "hidden" 或改高度、内边距时，自己的类总能盖过来，不用强制提升权重。
 * 底色、边线和阴影留在下面的类上，避免使用方的全局重置清掉顶栏的边界。
 */
:where(.ef-top-bar) {
  position: sticky;
  top: 0;
  z-index: var(--ef-z-nav);
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
  height: 3.5rem;
  padding-inline: 1rem;
}

/* 默认顶栏是实底 + 环境阴影 + 底边线；frosted 为毛玻璃无阴影变体 */
.ef-top-bar {
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  box-shadow: var(--ef-shadow-lg);
}

.ef-top-bar--frosted {
  background: color-mix(in srgb, var(--ef-surface) 92%, transparent);
  backdrop-filter: blur(12px);
  box-shadow: none;
}

.ef-top-bar__brand {
  display: flex;
  min-width: 0;
  align-items: center;
}

.ef-top-bar__brand:empty,
.ef-top-bar__tools:empty,
.ef-top-bar__action:empty {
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

/* action 槽里有多个元素时按 header 的 8px 间距排开 */
.ef-top-bar__action {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
}

@media (forced-colors: active) {
  .ef-top-bar {
    border-bottom-color: CanvasText;
  }
}
</style>
