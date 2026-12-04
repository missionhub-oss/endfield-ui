<script setup lang="ts">
/*
 * 表头：`<thead>`。band 表头整条换成反转主题，里面的复选框、焦点环、
 * 排序三角都按带子的底色取值。
 */
import { computed, inject, provide } from "vue";
import {
  TableContextKey,
  TableSectionKey,
  type TableContext,
} from "./Table.vue";

provide(TableSectionKey, "head");

/* 不在 Table 里时按 Table 的默认值走：band 表头仍然反转主题 */
const fallbackTable = computed<TableContext>(() => ({
  headerVariant: "band",
  size: "md",
  sticky: false,
  stickyHeader: false,
  ruled: false,
}));

const table = inject(TableContextKey, fallbackTable);
const theme = computed(() =>
  table.value.headerVariant === "band" ? "inverse" : undefined,
);
</script>

<template>
  <thead :data-theme="theme">
    <slot />
  </thead>
</template>
