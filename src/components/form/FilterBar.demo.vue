<script setup lang="ts">
/*
 * FilterBar 演示：带已选条件的完整工具条、没有条件时的高度、滚动时吸顶。
 * 窗口窄于 900px 时控件收进“筛选”抽屉。
 */
import { computed, ref } from "vue";
import FilterBar, { type FilterBarItem } from "./FilterBar.vue";
import Input from "./Input.vue";
import Select from "./Select.vue";
import Switch from "./Switch.vue";

const regions = [
  { value: "all", label: "全部" },
  { value: "valley", label: "四号谷地" },
  { value: "ridge", label: "北岭" },
];
const kinds = [
  { value: "all", label: "全部" },
  { value: "ore", label: "矿物" },
  { value: "fuel", label: "燃料" },
];
const sorts = [
  { value: "newest", label: "最近入库" },
  { value: "count", label: "数量" },
];

const query = ref("");
const region = ref("valley");
const kind = ref("ore");
const sort = ref("newest");
const ready = ref(false);

const labelOf = (options: typeof regions, value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

const active = computed<FilterBarItem[]>(() => [
  ...(region.value !== "all"
    ? [{ key: "region", group: "地区", label: labelOf(regions, region.value) }]
    : []),
  ...(kind.value !== "all"
    ? [{ key: "kind", group: "类别", label: labelOf(kinds, kind.value) }]
    : []),
]);

function remove(key: string) {
  if (key === "region") region.value = "all";
  if (key === "kind") kind.value = "all";
}

function clear() {
  region.value = "all";
  kind.value = "all";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>带已选条件</h3>
      <FilterBar :items="active" more-label="更多" aria-label="筛选物资" @remove="remove" @clear="clear">
        <template #search>
          <Input v-model="query" type="search" variant="outline" placeholder="搜索编号、名称" aria-label="搜索" />
        </template>
        <Select v-model="region" inline-label="地区" variant="outline" :items="regions" />
        <Select v-model="kind" inline-label="类别" variant="outline" :items="kinds" />
        <template #more>
          <Switch v-model="ready">只看可领取</Switch>
        </template>
        <template #end>
          <Select v-model="sort"inline-label="排序" variant="outline" :items="sorts" />
        </template>
        <template #summary>共 128 条</template>
      </FilterBar>
    </section>

    <section>
      <h3>没有条件，也没有结果说明</h3>
      <FilterBar aria-label="筛选档案">
        <template #search>
          <Input type="search" variant="outline" placeholder="搜索档案" aria-label="搜索档案" />
        </template>
        <Select default-value="all" inline-label="地区" variant="outline" :items="regions" />
      </FilterBar>
    </section>

    <section>
      <h3>吸顶</h3>
      <div class="scroller" tabindex="0" aria-label="吸顶示例">
        <FilterBar sticky aria-label="筛选记录">
          <template #search>
            <Input type="search" variant="outline" placeholder="搜索记录" aria-label="搜索记录" />
          </template>
          <template #summary>共 12 条</template>
        </FilterBar>
        <p v-for="index in 12" :key="index">记录 {{ String(index).padStart(2, "0") }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; min-width: 0; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.scroller {
  height: 14rem;
  overflow-y: auto;
  border: 1px solid var(--ef-line);
  padding-inline: 1rem;
}
.scroller p { margin: 0; border-bottom: 1px solid var(--ef-line); padding-block: 0.75rem; }
</style>
