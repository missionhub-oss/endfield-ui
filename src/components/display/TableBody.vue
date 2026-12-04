<script setup lang="ts">
/*
 * 表身：`<tbody>`。ruled 打开后每隔五行加重一条线。
 * 只数主行；第五行后面跟着明细时，加重的那条线画在明细下面。
 */
import { computed, inject, provide } from "vue";
import { TableContextKey, TableSectionKey } from "./Table.vue";

provide(TableSectionKey, "body");

const table = inject(TableContextKey);
const ruled = computed(() => table?.value.ruled ?? false);
</script>

<template>
  <tbody class="ef-table__body" :class="{ 'ef-table__body--ruled': ruled }">
    <slot />
  </tbody>
</template>

<style scoped lang="scss">
/* 主行按“第 5n 个非明细行”数；--row-border 由格子继承 */
.ef-table__body--ruled
  :deep(tr:nth-child(5n of :not([data-detail]))) {
  --row-border: var(--ef-line-strong);
}

/* 第五行展开着：它自己的下边线让给明细，加重线画在明细下 */
.ef-table__body--ruled
  :deep(tr:nth-child(5n of :not([data-detail])):has(+ tr[data-detail])) {
  --row-border: transparent;
}
.ef-table__body--ruled
  :deep(tr:nth-child(5n of :not([data-detail])) + tr[data-detail]) {
  --row-border: var(--ef-line-strong);
}
</style>
