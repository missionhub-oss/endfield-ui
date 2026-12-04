<script lang="ts">
/*
 * SelectSeparator 没有额外属性；原生属性与 class 直接落到分隔线上。
 */
</script>

<script setup lang="ts">
/*
 * 下拉面板里两组选项之间的分隔线。
 *
 * 用法：
 *   <SelectGroup label="已勘探">…</SelectGroup>
 *   <SelectSeparator />
 *   <SelectGroup label="未开放">…</SelectGroup>
 */
import { SelectSeparator as RekaSelectSeparator } from "reka-ui";
</script>

<template>
  <RekaSelectSeparator class="ef-select__separator" />
</template>

<style scoped lang="scss">
.ef-select__separator {
  height: 1px;
  margin-block: 0.25rem;
  background: var(--ef-line);
}
</style>
