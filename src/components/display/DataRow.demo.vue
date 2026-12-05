<script setup lang="ts">
/*
 * DataRow 演示：一周收支、四种数字含义、静态收藏、窄容器收起列。
 */
import { ref } from "vue";
import DataRow from "./DataRow.vue";
import DataRowList from "./DataRowList.vue";

const STRUCTURE = "var(--ef-special)";
const CONSUMABLE = "var(--ef-region)";

const columns = {
  name: "项目",
  trend: "走势",
  value: "当前",
  reference: "理论",
};

const ledger = [
  { id: "steel", name: "钢材", category: STRUCTURE, series: [42, 58, 51, 77, 69, 88, 80, 96], value: "+128", tone: "info" as const, reference: "+140" },
  { id: "cable", name: "线缆", category: STRUCTURE, series: [64, 60, 71, 55, 62, 48, 57, 44], value: "−64", tone: "accent" as const, reference: "−60" },
  { id: "filter", name: "滤芯", category: CONSUMABLE, series: [30, 52, 41, 66, 58, 83, 79, 97], value: "−212", tone: "danger" as const, reference: "−180" },
];

const favorites = ref<string[]>(["steel", "filter"]);

function toggle(id: string, next: boolean) {
  favorites.value = next
    ? [...favorites.value, id]
    : favorites.value.filter((item) => item !== id);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>一周收支</h3>
      <DataRowList label="本周收支" :columns="columns" class="wide">
        <DataRow
          v-for="row in ledger"
          :key="row.id"
          :name="row.name"
          :category-color="row.category"
          :series="row.series"
          :value="row.value"
          :tone="row.tone"
          :reference="row.reference"
          :favorite="favorites.includes(row.id)"
          :favorite-label="`收藏${row.name}`"
          @favorite-change="toggle(row.id, $event)"
        />
      </DataRowList>
    </section>

    <section>
      <h3>数字的四种含义</h3>
      <DataRowList label="含义" :columns="{ name: '含义', value: '当前' }" class="wide">
        <DataRow name="产出、正向" value="+128" tone="info" />
        <DataRow name="消耗、关注" value="−64" tone="accent" />
        <DataRow name="超支、异常" value="−212" tone="danger" />
        <DataRow name="不表态" value="0" />
      </DataRowList>
    </section>

    <section>
      <h3>收藏只是标记、没有走势列</h3>
      <DataRowList
        label="库存"
        :columns="{ name: '物资', value: '库存', reference: '上限' }"
        class="wide"
      >
        <DataRow
          name="钢材"
          :category-color="STRUCTURE"
          favorite
          value="1,280"
          reference="2,000"
        />
        <DataRow
          name="线缆"
          :category-color="STRUCTURE"
          :favorite="false"
          value="342"
          reference="500"
        />
        <DataRow
          name="滤芯"
          :category-color="CONSUMABLE"
          :favorite="false"
          value="18"
          tone="danger"
          reference="400"
        />
      </DataRowList>
    </section>

    <section>
      <h3>容器变窄：先收走势，再收参考值</h3>
      <div class="stacks">
        <DataRowList label="窄一点的收支" :columns="columns" class="narrow">
          <DataRow
            v-for="row in ledger"
            :key="row.id"
            :name="row.name"
            :category-color="row.category"
            :series="row.series"
            :value="row.value"
            :tone="row.tone"
            :reference="row.reference"
            :favorite="favorites.includes(row.id)"
            :favorite-label="`收藏${row.name}`"
            @favorite-change="toggle(row.id, $event)"
          />
        </DataRowList>
        <DataRowList label="更窄的收支" :columns="columns" class="small">
          <DataRow
            v-for="row in ledger"
            :key="row.id"
            :name="row.name"
            :category-color="row.category"
            :series="row.series"
            :value="row.value"
            :tone="row.tone"
            :reference="row.reference"
            :favorite="favorites.includes(row.id)"
            :favorite-label="`收藏${row.name}`"
            @favorite-change="toggle(row.id, $event)"
          />
        </DataRowList>
        <DataRowList
          label="长名称"
          :columns="{ name: '项目', value: '当前', reference: '理论' }"
          class="tiny"
        >
          <DataRow
            name="第三岩层备用冷却回路的滤芯"
            :category-color="CONSUMABLE"
            favorite
            value="−1,212"
            tone="danger"
            reference="−180"
          />
        </DataRowList>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.wide { max-width: 36rem; }
/* 参考的中间态：走势还在、参考值还收着，宽 28rem */
.narrow { max-width: 28rem; }
.small { max-width: 20rem; }
.tiny { max-width: 16rem; }
.stacks { display: grid; gap: 1.5rem; }
</style>

