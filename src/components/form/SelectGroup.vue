<script lang="ts">
/*
 * SelectGroup 的公开类型。
 *
 * 组根节点接受普通 div 属性（id、class、data-*、aria-*、事件）；
 * style 不开放，位置由组件自己管理。
 */
import type { HTMLAttributes } from "vue";

type SelectGroupOwnProps = {
  /** 分组的小标题；图标、徽标等复杂内容改用 #label 插槽。 */
  label?: string;
};

export type SelectGroupProps = SelectGroupOwnProps &
  Omit<HTMLAttributes, "style">;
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
 *   <SelectGroup>
 *     <template #label>已勘探 <Badge>3</Badge></template>
 *     ...
 *   </SelectGroup>
 *
 * 读屏会把这组选项读成“已勘探”组；小标题本身不可聚焦。
 */
import { SelectGroup as RekaSelectGroup, SelectLabel } from "reka-ui";

defineOptions({ inheritAttrs: false });

defineProps<SelectGroupOwnProps>();
</script>

<template>
  <RekaSelectGroup v-bind="$attrs" class="ef-select__group">
    <SelectLabel class="ef-select__group-label">
      <slot name="label">{{ label }}</slot>
    </SelectLabel>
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
