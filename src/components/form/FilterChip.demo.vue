<script setup lang="ts">
/*
 * FilterChip 演示：单颗试玩、多选筛选、尺寸、四种状态。
 */
import { ref } from "vue";
import FilterChip from "./FilterChip.vue";
import type { FilterChipSize } from "./FilterChip.vue";

const categories = ["新闻", "公告", "维护", "活动", "影像"];
const selected = ref<string[]>(["新闻", "维护"]);
const label = ref("新闻");
const size = ref<FilterChipSize>("md");

function toggle(category: string, on: boolean) {
  selected.value = on
    ? [...selected.value, category]
    : selected.value.filter((item) => item !== category);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>Playground</h3>
      <div class="row">
        <FilterChip :size="size">{{ label }}</FilterChip>
      </div>
      <div class="controls">
        <label class="control">
          文字
          <input v-model="label" type="text" />
        </label>
        <div class="control" role="radiogroup" aria-label="尺寸">
          尺寸
          <span class="choices">
            <label><input v-model="size" name="filter-chip-size" type="radio" value="md" /> md</label>
            <label><input v-model="size" name="filter-chip-size" type="radio" value="sm" /> sm</label>
          </span>
        </div>
      </div>
    </section>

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

    <section class="states">
      <h3>尺寸与状态</h3>
      <div
        v-for="chipSize in (['md', 'sm'] as const)"
        :key="chipSize"
        class="row"
      >
        <FilterChip :size="chipSize">未选</FilterChip>
        <FilterChip :size="chipSize" default-selected>已选</FilterChip>
        <FilterChip :size="chipSize" disabled>禁用</FilterChip>
        <FilterChip :size="chipSize" disabled default-selected>已选且禁用</FilterChip>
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
/* 参考 States 的外层是 gap-4（16px）：两档尺寸之间比默认节距宽 4px */
.states { gap: 1rem; }
.controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 1rem; }
.control {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.35rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.control input[type="text"] {
  height: 1.75rem;
  padding-inline: 0.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
}
.choices { display: flex; gap: 0.75rem; }
.choices label { display: inline-flex; align-items: center; gap: 0.25rem; cursor: pointer; }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
