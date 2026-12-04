<script lang="ts">
/** 24 / 28px 高。 */
export type ResourceChipSize = "sm" | "md";

export type ResourceChipProps = {
  /** 给读屏的完整说明，如 “燃料 1,280”。提供后数字本身对辅助技术隐藏。 */
  label?: string;
  size?: ResourceChipSize;
};

export type ResourceChipSlots = {
  /** 数量，等宽数字。 */
  default?: () => unknown;
  /** 左端圆形底托里的资源图标；SVG、图片或文本字符都行。 */
  icon?: () => unknown;
};
</script>

<script setup lang="ts">
/*
 * 资源胶囊：货币、材料的当前数量——会变的状态，所以是胶囊。
 *
 * 用法：
 *   <ResourceChip label="燃料 1,280">1,280</ResourceChip>
 *   <ResourceChip size="sm" label="矿样 64">
 *     <template #icon><OreIcon /></template>
 *     64
 *   </ResourceChip>
 *   <ResourceChip>12,480</ResourceChip>
 *
 * 本库不带资源图标，由使用方通过 #icon 提供；没有图标时左端留白自己缩。
 */
import {
  Comment,
  Fragment,
  Text,
  computed,
  getCurrentInstance,
  useSlots,
  type VNode,
} from "vue";

const props = withDefaults(defineProps<ResourceChipProps>(), { size: "md" });

const slots = useSlots();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

/* 空白文本、注释和空 Fragment 不算图标；非空文本和元素算。参考对文本图标同样渲染底托。 */
function flatten(nodes: VNode[]): VNode[] {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment) continue;
    if (node.type === Text && !String(node.children ?? "").trim()) continue;
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) {
        result.push(...flatten(node.children as VNode[]));
        continue;
      }
      if (typeof node.children === "string" && !node.children.trim()) continue;
    }
    result.push(node);
  }
  return result;
}

const hasIcon = computed(() => flatten(slots.icon?.() ?? []).length > 0);

/* 原生自定义元素读不到 $slots，保留插槽出口，由 CSS :has 按真实子节点收口 */
const renderIcon = computed(() => isCustomElement || hasIcon.value);
</script>

<template>
  <span
    class="ef-resource-chip"
    :class="[
      `ef-resource-chip--${size}`,
      { 'ef-resource-chip--with-icon': hasIcon },
    ]"
    :data-size="size"
  >
    <span
      v-if="renderIcon"
      aria-hidden="true"
      class="ef-resource-chip__icon"
    >
      <slot name="icon" />
    </span>

    <span
      class="ef-resource-chip__value"
      :aria-hidden="label ? 'true' : undefined"
    >
      <slot />
    </span>

    <span v-if="label" class="ef-resource-chip__sr">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 有意不随主题翻转：control 系列在两个主题下取值相同 */
.ef-resource-chip {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  border-radius: 9999px;
  background: var(--ef-control);
  font-family: var(--ef-font-tech);
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  color: var(--ef-on-control);
  font-variant-numeric: tabular-nums;
}

.ef-resource-chip--sm {
  height: 1.5rem;
  gap: 0.25rem;
  padding: 0 0.625rem;
  font-size: var(--ef-text-xs);
}
.ef-resource-chip--md {
  height: 1.75rem;
  gap: 0.375rem;
  padding: 0 0.75rem;
  font-size: var(--ef-text-sm);
}

/*
 * 有图标时左端只留 2 / 4px，让圆形底托自己撑开。
 * 文本图标没有元素子节点，靠 --with-icon；原生自定义元素靠 :has 兜底。
 */
.ef-resource-chip--sm.ef-resource-chip--with-icon,
.ef-resource-chip--sm:has(.ef-resource-chip__icon > *) {
  padding-left: 0.125rem;
}
.ef-resource-chip--md.ef-resource-chip--with-icon,
.ef-resource-chip--md:has(.ef-resource-chip__icon > *) {
  padding-left: 0.25rem;
}

/* 图标底托：比胶囊略深一点的圆 */
.ef-resource-chip__icon {
  display: inline-flex;
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ef-on-control) 15%, transparent);
}
/*
 * 空插槽整块收掉，左右留白回到对称。
 * Vue 侧已按插槽内容决定是否渲染；这条留给原生自定义元素，那边插槽晚到，
 * 读不到 $slots，只能按真实子节点收口。
 */
.ef-resource-chip__icon:not(:has(> *)) {
  display: none;
}
.ef-resource-chip__icon :deep(svg) {
  width: 0.75rem;
  height: 0.75rem;
}

.ef-resource-chip__value {
  display: block;
}

.ef-resource-chip__sr {
  @include sr-only;
}
</style>
