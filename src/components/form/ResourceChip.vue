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
  /** 左端圆形底托里的资源图标。 */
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
const props = withDefaults(defineProps<ResourceChipProps>(), { size: "md" });
</script>

<template>
  <span
    class="ef-resource-chip"
    :class="`ef-resource-chip--${size}`"
    :data-size="size"
  >
    <span aria-hidden="true" class="ef-resource-chip__icon">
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

/* 有图标时左端只留 2 / 4px，让圆形底托自己撑开 */
.ef-resource-chip--sm:has(.ef-resource-chip__icon:not(:empty)) {
  padding-left: 0.125rem;
}
.ef-resource-chip--md:has(.ef-resource-chip__icon:not(:empty)) {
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
/* 空插槽整块收掉，左右留白回到对称 */
.ef-resource-chip__icon:empty {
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
