<script lang="ts">
/*
 * 菜单里的一组选项，可以带一个小标题。
 *
 * 用法：
 *   <DropdownMenuGroup label="条目">
 *     <DropdownMenuItem>复制一份</DropdownMenuItem>
 *     <DropdownMenuItem>锁定</DropdownMenuItem>
 *   </DropdownMenuGroup>
 */
export type DropdownMenuGroupProps = {
  /** 分组的小标题 */
  label?: string;
};
</script>

<script setup lang="ts">
import {
  DropdownMenuGroup as RekaDropdownMenuGroup,
  DropdownMenuLabel as RekaDropdownMenuLabel,
} from "reka-ui";

defineOptions({ inheritAttrs: false });

defineProps<DropdownMenuGroupProps>();
</script>

<template>
  <RekaDropdownMenuGroup v-bind="$attrs">
    <RekaDropdownMenuLabel v-if="label !== undefined || $slots.label" class="ef-menu-group__label">
      <slot name="label">{{ label }}</slot>
    </RekaDropdownMenuLabel>
    <slot />
  </RekaDropdownMenuGroup>
</template>

<style scoped lang="scss">
.ef-menu-group__label {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
}

@media (forced-colors: active) {
  .ef-menu-group__label {
    color: CanvasText;
  }
}
</style>
