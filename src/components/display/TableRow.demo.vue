<script setup lang="ts">
/*
 * TableRow 演示：选中行与冻结首列同色、明细为 null / false 时的不可展开、
 * 表头行的组件 ref。
 * 明细收放与键盘交互在 Table 演示里；这里只补 TableRow 自己的分支。
 */
import { computed, ref } from "vue";
import Button from "../action/Button.vue";
import Table from "./Table.vue";
import TableBody from "./TableBody.vue";
import TableCell from "./TableCell.vue";
import TableExpander from "./TableExpander.vue";
import TableHead from "./TableHead.vue";
import TableHeaderCell from "./TableHeaderCell.vue";
import TableRow from "./TableRow.vue";

type Shipment = { id: string; cargo: string; station: string; count: number };

const rows: Shipment[] = [
  { id: "TR-2041", cargo: "滤芯组件", station: "四号采掘站", count: 12 },
  { id: "TR-2044", cargo: "信标电池", station: "北岸中继站", count: 49 },
  { id: "TR-2048", cargo: "冷却液", station: "协议枢纽", count: 8 },
];

/* 明细为 null 时 row 不可展开：展开钮不渲染，点不到 */
const detailText = "装车清单：滤芯 12 件，分两箱";
const maybeDetail = ref<string | null>(detailText);
const canExpand = computed(() => maybeDetail.value !== null);

function toggleDetail() {
  maybeDetail.value = canExpand.value ? null : detailText;
}

/* 表头行也绑 ref：量得到真实 <tr>，不只是表身行 */
const headerRow = ref<InstanceType<typeof TableRow>>();
const headerInfo = ref("等待挂载…");

function readHeaderRow() {
  const row = headerRow.value?.row as HTMLTableRowElement | undefined;
  headerInfo.value = row
    ? `${row.tagName.toLowerCase()} · ${row.cells.length} 列`
    : "没有拿到行";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>选中行 + 冻结首列</h3>
      <p class="demo-note">
        窄容器里横向滚动，悬停选中行：行身与冻结首格同为浅灰底，不会脱开。
      </p>
      <div class="demo-narrow">
        <Table label="选中与冻结首列" size="sm" sticky-first-column>
          <TableHead>
            <TableRow>
              <TableHeaderCell>批次</TableHeaderCell>
              <TableHeaderCell>物资</TableHeaderCell>
              <TableHeaderCell>目的站</TableHeaderCell>
              <TableHeaderCell numeric>件数</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow
              v-for="(row, index) in rows"
              :key="row.id"
              :selected="index === 1"
            >
              <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
              <TableCell>{{ row.cargo }}</TableCell>
              <TableCell>{{ row.station }}</TableCell>
              <TableCell numeric>{{ row.count }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>

    <section>
      <h3>明细为 null / false：这一行不可展开</h3>
      <div class="row">
        <Button size="sm" @click="toggleDetail">
          {{ canExpand ? "把明细设为 null" : "给回明细文字" }}
        </Button>
        <span class="demo-note">
          当前：{{ canExpand ? "有明细，展开钮可用" : "没有明细，展开钮不渲染" }}
        </span>
      </div>
      <Table label="明细可空">
        <TableHead>
          <TableRow>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow :detail="maybeDetail">
            <TableCell row-header>
              <span class="demo-name">
                <TableExpander aria-label="TR-2041 的明细" />
                TR-2041
              </span>
            </TableCell>
            <TableCell>滤芯组件</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>

    <section>
      <h3>表头行的 ref</h3>
      <p class="demo-note">
        TableRow 在 TableHead 里也把真实 &lt;tr&gt; 暴露到 row，能量 DOM。
      </p>
      <div class="row">
        <Button size="sm" @click="readHeaderRow">读取表头行</Button>
        <span class="demo-note">{{ headerInfo }}</span>
      </div>
      <Table label="表头行的 ref">
        <TableHead>
          <TableRow ref="headerRow">
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
            <TableHeaderCell>目的站</TableHeaderCell>
            <TableHeaderCell numeric>件数</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow v-for="row in rows" :key="row.id">
            <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
            <TableCell>{{ row.cargo }}</TableCell>
            <TableCell>{{ row.station }}</TableCell>
            <TableCell numeric>{{ row.count }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>
  </div>
</template>

<style scoped lang="scss">
.demo {
  display: grid;
  gap: 2rem;
}

section {
  display: grid;
  gap: 0.75rem;
}

h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.demo-note {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.demo-narrow {
  max-width: 20rem;
}

.demo-id {
  font-family: var(--ef-font-tech);
}

.demo-name {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
</style>
