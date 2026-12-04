<script lang="ts">
/*
 * 菜单里的分隔线。危险项前放一条，和普通操作隔开。
 *
 * 用法：
 *   <DropdownMenuSeparator />
 */
</script>

<script setup lang="ts">
import { DropdownMenuSeparator as RekaDropdownMenuSeparator } from "reka-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <RekaDropdownMenuSeparator v-bind="$attrs" class="ef-menu-separator" />
</template>

<style scoped lang="scss">
.ef-menu-separator {
  height: 1px;
  margin-block: 0.25rem;
  background: var(--ef-line);
}

@media (forced-colors: active) {
  .ef-menu-separator {
    background: CanvasText;
  }
}
</style>
