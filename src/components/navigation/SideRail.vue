<script lang="ts">
import type { HTMLAttributes } from "vue";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type SideRailOwnProps = {
  /** 这块导航的名称，比如“主导航”。必填：每个导航地标都要能被读屏叫出名字。 */
  "aria-label": string;
  /** 收起成只有图标的窄轨（64px）。默认展开（224px，图标 + 文字）。 */
  collapsed?: boolean;
};

/*
 * 公开类型：侧轨根节点就是一个 <nav>，id、data-*、事件等原生属性都能传；
 * aria-label 从原生属性里去掉，再以必填的形式加回来。
 */
export type SideRailProps = SideRailOwnProps &
  Omit<HTMLAttributes, "aria-label">;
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
import {
  computed,
  defineComponent,
  provide,
  type PropType,
} from "vue";
import { navActionLayoutKey, type NavActionLayout } from "./NavAction.vue";
import { sideRailKey } from "./context";

const props = withDefaults(defineProps<SideRailOwnProps>(), {
  collapsed: false,
});

defineOptions({ inheritAttrs: false });

const collapsed = computed(() => props.collapsed);

/* 每个栏目、分组和二级项都从这里读收起状态 */
provide(sideRailKey, { collapsed });

/*
 * 行动块的布局跟着侧轨走：展开时通栏，收起时竖排。
 * 只在 #action 子树里提供；再包一层 computed，收起/展开时
 * 里面的 NavAction 原地换摆法，不会被重建。
 */
const actionLayout = computed<NavActionLayout>(() =>
  collapsed.value ? "stacked" : "block",
);

const SideRailActionLayout = defineComponent({
  name: "SideRailActionLayout",
  props: {
    layout: {
      type: String as PropType<NavActionLayout>,
      required: true,
    },
  },
  setup(actionProps, { slots }) {
    provide(navActionLayoutKey, computed(() => actionProps.layout));
    return () => slots.default?.();
  },
});

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);

const classes = computed(() => [
  "ef-side-rail",
  { "ef-side-rail--collapsed": props.collapsed },
]);
</script>

<template>
  <nav
    v-bind="$attrs"
    :aria-label="ariaLabel"
    :class="classes"
    :data-collapsed="collapsed ? '' : undefined"
  >
    <!-- 栏目容器始终存在；原生 Web Components 的插槽晚到时也不会丢内容 -->
    <div class="ef-side-rail__brand"><slot name="brand" /></div>

    <ul class="ef-side-rail__items">
      <slot />
    </ul>

    <div class="ef-side-rail__tools"><slot name="tools" /></div>
    <div class="ef-side-rail__action">
      <SideRailActionLayout :layout="actionLayout">
        <slot name="action" />
      </SideRailActionLayout>
    </div>
    <div class="ef-side-rail__footer"><slot name="footer" /></div>
  </nav>
</template>

<style scoped lang="scss">
/*
 * 根节点的默认尺寸与定位用 :where 落地，特异性为 0：
 * 使用方传 class="h-full" / "relative" 时能像参考的 cn() 一样覆盖，
 * 不用改成内联 style。
 */
:where(.ef-side-rail) {
  position: sticky;
  top: 0;
  z-index: var(--ef-z-nav);
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  width: 14rem;
  height: 100dvh;
  background: var(--ef-surface);
  color: var(--ef-ink);
  box-shadow: var(--ef-shadow-rail);
  transition: width var(--ef-duration-base) var(--ef-ease-standard);
}

/*
 * 边线不能放进 :where：构建产物里全局 reset 的 * { border: 0 solid }
 * 排在组件样式之后，会把 0 特异性的边线一起清掉。
 */
.ef-side-rail {
  border-right: 1px solid var(--ef-line);
}

/* 收起时图标的中线正好落在 32px，展开收起的过程里它不跑位 */
:where(.ef-side-rail--collapsed) {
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
