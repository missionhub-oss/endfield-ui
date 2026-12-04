<script lang="ts">
/*
 * SelectGroup 的公开类型。
 */
export type SelectGroupProps = {
  /** 分组的小标题。 */
  label: string;
};
</script>

<script setup lang="ts">
/*
 * 下拉面板里的一组选项。
 *
 * 用法：
 *   <SelectGroup label="已勘探">
 *     <SelectItem value="valley">四号谷地</SelectItem>
 *     <SelectItem value="ridge">北岭</SelectItem>
 *   </SelectGroup>
 *
 * 读屏会把这组选项读成“已勘探”组；小标题本身不可聚焦。
 */
import { SelectGroup as RekaSelectGroup, SelectLabel } from "reka-ui";

defineProps<SelectGroupProps>();
</script>

<template>
  <RekaSelectGroup class="ef-select__group">
    <SelectLabel class="ef-select__group-label">{{ label }}</SelectLabel>
    <slot />
  </RekaSelectGroup>
</template>

<style scoped lang="scss">
.ef-select__group {
  display: block;
}

/* 小标题：12px、三级墨色；上 8px 下 4px */
.ef-select__group-label {
  display: block;
  padding: 0.5rem 0.75rem 0.25rem;
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  color: var(--ef-ink-tertiary);
}
</style>
