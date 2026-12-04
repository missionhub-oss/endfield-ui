<script setup lang="ts">
/*
 * FilterChip 演示：多选筛选、尺寸、四种状态。
 */
import { ref } from "vue";
import FilterChip from "./FilterChip.vue";

const categories = ["新闻", "公告", "维护", "活动", "影像"];
const selected = ref<string[]>(["新闻", "维护"]);

function toggle(category: string, on: boolean) {
  selected.value = on
    ? [...selected.value, category]
    : selected.value.filter((item) => item !== category);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>多选筛选</h3>
      <div class="row" role="group" aria-label="情报类目">
        <FilterChip
          v-for="category in categories"
          :key="category"
          :selected="selected.includes(category)"
          @selected-change="toggle(category, $event)"
        >
          {{ category }}
        </FilterChip>
      </div>
      <p class="readout">// 已选 {{ selected.length }} 项</p>
    </section>

    <section>
      <h3>尺寸与状态</h3>
      <div v-for="size in (['md', 'sm'] as const)" :key="size" class="row">
        <FilterChip :size="size">未选</FilterChip>
        <FilterChip :size="size" default-selected>已选</FilterChip>
        <FilterChip :size="size" disabled>禁用</FilterChip>
        <FilterChip :size="size" disabled default-selected>已选且禁用</FilterChip>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 40rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
