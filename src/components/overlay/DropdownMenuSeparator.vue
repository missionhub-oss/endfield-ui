<script lang="ts">
/*
 * 菜单里的分隔线。危险项前放一条，和普通操作隔开。
 *
 * 用法：
 *   <DropdownMenuSeparator />
 *
 * 方向固定为 horizontal：Reka 只输出 role/aria-orientation，参考的 Base UI
 * Separator 还会输出 data-orientation，模板里补上同一约定。
 */
</script>

<script setup lang="ts">
import { DropdownMenuSeparator as RekaDropdownMenuSeparator } from "reka-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <RekaDropdownMenuSeparator
    v-bind="$attrs"
    class="ef-menu-separator"
    data-orientation="horizontal"
  />
</template>

<style scoped lang="scss">
/*
 * 默认值用 :global(:where(...)) 落地，特异性为 0：使用方传一个 .my-2 / .bg-danger
 * 就能改间距和颜色，和参考 cn() 合并单个 class 的效果一致。
 */
:global(:where(.ef-menu-separator)) {
  height: 1px;
  margin-block: 0.25rem;
  background: var(--ef-line);
}

@media (forced-colors: active) {
  :global(:where(.ef-menu-separator)) {
    background: CanvasText;
  }
}
</style>
