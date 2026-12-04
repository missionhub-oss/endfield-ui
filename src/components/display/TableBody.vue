<script setup lang="ts">
/*
 * 表身：`<tbody>`。ruled 打开后每隔五行加重一条线。
 * 只数主行；第五行后面跟着明细时，加重的那条线画在明细下面。
 *
 * 用法：
 *   <TableBody>
 *     <TableRow>…</TableRow>
 *   </TableBody>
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
/*
 * 主行按“第 5n 个非明细行”数，只命中 tbody 的直接子行，不波及嵌套表。
 * 线直接画在格子上（参考的 `>*:border-line-strong`），原生 <td> 也吃得到。
 */
.ef-table__body--ruled
  :deep(> tr:nth-child(5n of :not([data-detail])):not(:has(+ tr[data-detail])) > *) {
  border-color: var(--ef-line-strong);
}

/* 第五行展开着（或正在收起）：它的下边线让给明细，加重线画在明细下面 */
.ef-table__body--ruled
  :deep(> tr:nth-child(5n of :not([data-detail])) + tr[data-detail] > *) {
  border-color: var(--ef-line-strong);
}
</style>
