<script setup lang="ts">
/*
 * 表头：`<thead>`。band 表头整条换成反转主题，里面的复选框、焦点环、
 * 排序三角都按带子的底色取值。
 */
import { computed, inject, provide } from "vue";
import { TableContextKey, TableSectionKey } from "./Table.vue";

provide(TableSectionKey, "head");

const table = inject(TableContextKey);
const theme = computed(() =>
  table?.value.headerVariant === "band" ? "inverse" : undefined,
);
</script>

<template>
  <thead :data-theme="theme">
    <slot />
  </thead>
</template>
