<script lang="ts">
/* 公开类型：侧轨只有收起状态和名称。 */
export type SideRailProps = {
  /** 收起成只有图标的窄轨（64px）。默认展开（224px，图标 + 文字）。 */
  collapsed?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 侧轨：桌面端贴在左边的主导航。
 *
 * 用法：
 *   <SideRail aria-label="主导航" collapsed>
 *     <template #brand><a href="/">标志</a></template>
 *     <SideRailItem href="/overview">总览</SideRailItem>
 *     <SideRailGroup label="作业">
 *       <SideRailItem href="/dispatch">调度</SideRailItem>
 *     </SideRailGroup>
 *     <template #tools><IconButton aria-label="切换主题">…</IconButton></template>
 *     <template #action><NavAction href="/console">控制台</NavAction></template>
 *     <template #footer><span>v0.1</span></template>
 *   </SideRail>
 *
 * 自上而下是标志、导航项、工具组、主行动块、次要入口；导航项放不下时
 * 在中间那一段里滚动。窄屏不要把它缩小，换成 TopBar + 全屏菜单。
 */
import { computed, provide, useAttrs } from "vue";
import { sideRailKey } from "./context";

const props = withDefaults(defineProps<SideRailProps>(), {
  collapsed: false,
});

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();
const collapsed = computed(() => props.collapsed);

/* 原生 aria-label 照常透传；文档要求每条侧轨都给一个名称 */
const label = computed(() => attrs["aria-label"] as string | undefined);

/* 每个栏目、分组和二级项都从这里读收起状态 */
provide(sideRailKey, { collapsed });

const classes = computed(() => [
  "ef-side-rail",
  { "ef-side-rail--collapsed": props.collapsed },
]);
</script>

<template>
  <nav
    v-bind="$attrs"
    :aria-label="label"
    :class="classes"
    :data-collapsed="collapsed ? '' : undefined"
  >
    <!-- 栏目容器始终存在；原生 Web Components 的插槽晚到时也不会丢内容 -->
    <div class="ef-side-rail__brand"><slot name="brand" /></div>

    <ul class="ef-side-rail__items">
      <slot />
    </ul>

    <div class="ef-side-rail__tools"><slot name="tools" /></div>
    <div class="ef-side-rail__action"><slot name="action" /></div>
    <div class="ef-side-rail__footer"><slot name="footer" /></div>
  </nav>
</template>

<style scoped lang="scss">
.ef-side-rail {
  position: sticky;
  top: 0;
  z-index: var(--ef-z-nav);
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  width: 14rem;
  height: 100dvh;
  border-right: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  box-shadow: var(--ef-shadow-rail);
  transition: width var(--ef-duration-base) var(--ef-ease-standard);
}

/* 收起时图标的中线正好落在 32px，展开收起的过程里它不跑位 */
.ef-side-rail--collapsed {
  width: 4rem;
}

.ef-side-rail__brand {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: 4rem;
  padding-inline: 1.25rem;
  overflow: hidden;
}

/* 空栏目不占高度、不留间距 */
.ef-side-rail__brand:empty,
.ef-side-rail__tools:empty,
.ef-side-rail__action:empty,
.ef-side-rail__footer:empty {
  display: none;
}

.ef-side-rail--collapsed .ef-side-rail__brand {
  justify-content: center;
  padding-inline: 0;
}

.ef-side-rail__items {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding-block: 0.5rem;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ef-side-rail__tools {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.75rem;
}

.ef-side-rail--collapsed .ef-side-rail__tools {
  flex-direction: column;
  align-items: center;
}

.ef-side-rail__action {
  display: flex;
  flex-shrink: 0;
  padding: 0.75rem;
}

.ef-side-rail--collapsed .ef-side-rail__action {
  justify-content: center;
}

.ef-side-rail__footer {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  border-top: 1px solid var(--ef-line);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);
}

.ef-side-rail--collapsed .ef-side-rail__footer {
  align-items: center;
}

@media (forced-colors: active) {
  .ef-side-rail,
  .ef-side-rail__footer {
    border-color: CanvasText;
  }
}
</style>
