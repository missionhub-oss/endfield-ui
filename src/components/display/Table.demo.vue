<script setup lang="ts">
/*
 * Table 演示：排序、勾选、展开明细、行内操作、右键菜单、空状态、加载中、
 * 紧凑/舒适两种行高，以及浅表头、斑马线替代方案（每隔五行加重）、
 * 冻结首列、吸顶表头、双轴滚动与明细钉在左缘。数据与文案全部虚构。
 */
import { computed, h, nextTick, ref } from "vue";
import { createIcon } from "../../icons/create-icon";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import EmptyState from "../feedback/EmptyState.vue";
import Checkbox from "../form/Checkbox.vue";
import Sparkline from "./Sparkline.vue";
import Table from "./Table.vue";
import TableBody from "./TableBody.vue";
import TableCell from "./TableCell.vue";
import TableExpander from "./TableExpander.vue";
import TableHead from "./TableHead.vue";
import TableHeaderCell from "./TableHeaderCell.vue";
import TableRow from "./TableRow.vue";
import Tag from "./Tag.vue";
import type { TableSortDirection } from "./Table.vue";

type Status = "运输中" | "已延误" | "已到站" | "待发运";

/* 行内操作用的原创几何图标：复制链接与打印单据 */
const LinkIcon = createIcon("LinkIcon", () =>
  h("path", { d: "M10 8H4v8h6M14 8h6v8h-6M8 12h8" }),
);
const PrintIcon = createIcon("PrintIcon", () =>
  h("path", { d: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z" }),
);

type Shipment = {
  id: string;
  cargo: string;
  station: string;
  count: number;
  weight: number;
  status: Status;
  trend: number[];
};

const rows: Shipment[] = [
  { id: "TR-2041", cargo: "滤芯组件", station: "四号采掘站", count: 12, weight: 4.8, status: "运输中", trend: [42, 58, 51, 77, 69, 88, 80, 96] },
  { id: "TR-2044", cargo: "信标电池", station: "北岸中继站", count: 49, weight: 9.2, status: "已延误", trend: [64, 60, 71, 55, 62, 48, 57, 44] },
  { id: "TR-2048", cargo: "冷却液", station: "协议枢纽", count: 8, weight: 2.4, status: "已到站", trend: [38, 44, 42, 51, 49, 56, 54, 60] },
  { id: "TR-2050", cargo: "合金板材", station: "四号采掘站", count: 21, weight: 12.6, status: "待发运", trend: [52, 48, 55, 50, 58, 61, 57, 64] },
  { id: "TR-2053", cargo: "维修套件", station: "废都观测站", count: 6, weight: 1.8, status: "运输中", trend: [20, 31, 28, 39, 35, 48, 44, 52] },
  { id: "TR-2057", cargo: "光学镜片", station: "北岸中继站", count: 34, weight: 3.1, status: "已到站", trend: [72, 70, 75, 73, 79, 76, 82, 85] },
  { id: "TR-2061", cargo: "源石样本", station: "协议枢纽", count: 3, weight: 0.6, status: "已延误", trend: [88, 72, 80, 64, 69, 58, 61, 47] },
  { id: "TR-2064", cargo: "动力单元", station: "四号采掘站", count: 17, weight: 15.4, status: "待发运", trend: [46, 52, 49, 57, 54, 62, 59, 66] },
  { id: "TR-2068", cargo: "密封圈", station: "废都观测站", count: 120, weight: 2.2, status: "运输中", trend: [30, 34, 32, 41, 38, 46, 43, 51] },
  { id: "TR-2072", cargo: "通讯阵列", station: "北岸中继站", count: 2, weight: 7.7, status: "已到站", trend: [58, 62, 60, 68, 65, 73, 70, 78] },
  { id: "TR-2075", cargo: "隔热衬层", station: "协议枢纽", count: 44, weight: 5.9, status: "待发运", trend: [40, 47, 44, 53, 50, 59, 56, 63] },
  { id: "TR-2079", cargo: "应急口粮", station: "废都观测站", count: 96, weight: 8.3, status: "已到站", trend: [66, 64, 69, 67, 72, 70, 75, 73] },
];

/* --- 排序 ---------------------------------------------------------- */
type SortKey = "id" | "cargo" | "count" | "weight";

const sort = ref<{ key: SortKey; direction: TableSortDirection }>({
  key: "count",
  direction: "descending",
});

const sortedRows = computed(() => {
  const sign = sort.value.direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = a[sort.value.key];
    const right = b[sort.value.key];
    return (
      sign *
      (typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), "zh"))
    );
  });
});

function sortBy(key: SortKey, direction: TableSortDirection) {
  sort.value = { key, direction };
}

function sortOf(key: SortKey): TableSortDirection | null {
  return sort.value.key === key ? sort.value.direction : null;
}

/* --- 勾选 ---------------------------------------------------------- */
/* 表里实际展示的前五行；表头全选只作用于看得见的这些行 */
const selectionRows = rows.slice(0, 5);
const picked = ref<Set<string>>(new Set([rows[1]!.id]));
const selectedVisible = computed(
  () => selectionRows.filter((row) => picked.value.has(row.id)).length,
);
const allPicked = computed(
  () => selectionRows.every((row) => picked.value.has(row.id)),
);
const somePicked = computed(
  () => selectedVisible.value > 0 && !allPicked.value,
);

function togglePick(id: string, checked: boolean) {
  const next = new Set(picked.value);
  if (checked) next.add(id);
  else next.delete(id);
  picked.value = next;
}

function toggleAll(checked: boolean) {
  const next = new Set(picked.value);
  for (const row of selectionRows) {
    if (checked) next.add(row.id);
    else next.delete(row.id);
  }
  picked.value = next;
}

/* --- 展开 ---------------------------------------------------------- */
const firstRowId = rows[0]!.id;
const openRows = ref<Set<string>>(new Set([rows[4]!.id]));

function setRowOpen(id: string, expanded: boolean) {
  const next = new Set(openRows.value);
  if (expanded) next.add(id);
  else next.delete(id);
  openRows.value = next;
}

function expandAll() {
  openRows.value = new Set(rows.map((row) => row.id));
}

function collapseAll() {
  openRows.value = new Set();
}

/* --- 右键菜单（轻量定位层，只在本演示里用） ------------------------ */
type MenuState = { x: number; y: number; row: Shipment };

const menu = ref<MenuState | null>(null);
const menuEl = ref<HTMLDivElement>();
const lastAction = ref("右键任意一行打开菜单。");

function openMenu(event: MouseEvent, row: Shipment) {
  menu.value = {
    x: Math.max(8, Math.min(event.clientX, window.innerWidth - 224)),
    y: Math.max(8, Math.min(event.clientY, window.innerHeight - 200)),
    row,
  };
  void nextTick(() => {
    menuEl.value
      ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
      ?.focus();
  });
}

function closeMenu() {
  menu.value = null;
}

function runAction(label: string) {
  lastAction.value = `${label}：${menu.value?.row.id ?? ""}`;
  closeMenu();
}

function copyLink(id: string) {
  lastAction.value = `已复制 ${id} 的链接`;
}

function printReceipt(id: string) {
  lastAction.value = `已打印 ${id} 的单据`;
}

function menuTogglePick() {
  const current = menu.value;
  if (!current) return;
  togglePick(current.row.id, !picked.value.has(current.row.id));
  lastAction.value = `已切换勾选：${current.row.id}`;
  closeMenu();
}

function menuOpenDetail() {
  const current = menu.value;
  if (!current) return;
  setRowOpen(current.row.id, true);
  lastAction.value = `已展开明细：${current.row.id}`;
  closeMenu();
}

function onMenuKeydown(event: KeyboardEvent) {
  const items = Array.from(
    menuEl.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ??
      [],
  );
  if (items.length === 0) return;
  const index = items.indexOf(document.activeElement as HTMLButtonElement);

  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    items[(index + 1) % items.length]?.focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    items[(index - 1 + items.length) % items.length]?.focus();
  } else if (event.key === "Home") {
    event.preventDefault();
    items[0]?.focus();
  } else if (event.key === "End") {
    event.preventDefault();
    items[items.length - 1]?.focus();
  }
}

/* --- 加载 ---------------------------------------------------------- */
const loading = ref(true);
function finishLoading() {
  loading.value = false;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>排序 / 数字列</h3>
      <Table label="运输批次">
        <TableHead>
          <TableRow>
            <TableHeaderCell
              :sort="sortOf('id')"
              @sort="sortBy('id', $event)"
            >
              批次
            </TableHeaderCell>
            <TableHeaderCell
              :sort="sortOf('cargo')"
              @sort="sortBy('cargo', $event)"
            >
              物资
            </TableHeaderCell>
            <TableHeaderCell>目的站</TableHeaderCell>
            <TableHeaderCell
              numeric
              :sort="sortOf('count')"
              @sort="sortBy('count', $event)"
            >
              件数
            </TableHeaderCell>
            <TableHeaderCell
              numeric
              :sort="sortOf('weight')"
              @sort="sortBy('weight', $event)"
            >
              载重（吨）
            </TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow v-for="row in sortedRows.slice(0, 6)" :key="row.id">
            <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
            <TableCell>{{ row.cargo }}</TableCell>
            <TableCell>{{ row.station }}</TableCell>
            <TableCell numeric>{{ row.count }}</TableCell>
            <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>

    <section>
      <h3>勾选 / 表头全选与半选</h3>
      <Table label="运输批次（可勾选）">
        <TableHead>
          <TableRow>
            <TableHeaderCell class="demo-col-check">
              <Checkbox
                aria-label="全选所有批次"
                :model-value="allPicked"
                :indeterminate="somePicked"
                @checked-change="toggleAll"
              />
            </TableHeaderCell>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
            <TableHeaderCell numeric>件数</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow
            v-for="row in rows.slice(0, 5)"
            :key="row.id"
            :selected="picked.has(row.id)"
          >
            <TableCell>
              <Checkbox
                :aria-label="`选中 ${row.id}`"
                :model-value="picked.has(row.id)"
                @checked-change="togglePick(row.id, $event)"
              />
            </TableCell>
            <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
            <TableCell>{{ row.cargo }}</TableCell>
            <TableCell numeric>{{ row.count }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p role="status" class="demo-note">
        已选 {{ selectedVisible }} / {{ selectionRows.length }}
      </p>
    </section>

    <section>
      <h3>展开明细 / 每五行加重 / 行内操作 / 右键菜单</h3>
      <div class="row">
        <Button size="sm" variant="light" @click="expandAll">全部展开</Button>
        <Button size="sm" variant="light" @click="collapseAll">全部收起</Button>
        <p role="status" class="demo-note">
          展开了 {{ openRows.size }} 行 · 悬停行查看操作 · 右键打开菜单
        </p>
      </div>

      <Table label="运输批次（含明细）" ruled size="sm">
        <TableHead>
          <TableRow>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
            <TableHeaderCell>状态</TableHeaderCell>
            <TableHeaderCell class="demo-col-chart">近八次载重</TableHeaderCell>
            <TableHeaderCell numeric>载重（吨）</TableHeaderCell>
            <TableHeaderCell align="end" class="demo-col-actions">操作</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow
            v-for="row in rows"
            :key="row.id"
            :expanded="openRows.has(row.id)"
            @expanded-change="setRowOpen(row.id, $event)"
            @contextmenu.prevent="openMenu($event, row)"
          >
            <TableCell row-header class="demo-id">
              <span class="demo-name">
                <TableExpander :aria-label="`${row.id} 的明细`" />
                <a class="demo-link" href="#shipment" @click.prevent>{{ row.id }}</a>
              </span>
            </TableCell>
            <TableCell>{{ row.cargo }}</TableCell>
            <TableCell>
              <Tag
                size="sm"
                :variant="
                  row.status === '已延误'
                    ? 'inverse'
                    : row.status === '运输中'
                      ? 'solid'
                      : 'outline'
                "
                :marked="row.status === '已延误'"
              >
                {{ row.status }}
              </Tag>
            </TableCell>
            <TableCell class="demo-col-chart">
              <Sparkline
                :data="row.trend"
                :tone="row.status === '已延误' ? 'danger' : 'info'"
                class="demo-chart"
              />
            </TableCell>
            <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
            <TableCell reveal align="end">
              <!-- 参考的紧凑图标按钮：32px 视觉、40px 点击区，悬停或键盘聚焦这一行才出现 -->
              <IconButton
                size="sm"
                :aria-label="`复制 ${row.id} 的链接`"
                @click="copyLink(row.id)"
              >
                <LinkIcon />
              </IconButton>
              <IconButton
                size="sm"
                :aria-label="`打印 ${row.id} 的单据`"
                @click="printReceipt(row.id)"
              >
                <PrintIcon />
              </IconButton>
            </TableCell>

            <template #detail>
              <div class="demo-detail">
                <dl>
                  <div>
                    <dt>目的站</dt>
                    <dd>{{ row.station }}</dd>
                  </div>
                  <div>
                    <dt>件数 / 载重</dt>
                    <dd>{{ row.count }} 件 · {{ row.weight.toFixed(1) }} 吨</dd>
                  </div>
                  <div>
                    <dt>批次状态</dt>
                    <dd>{{ row.status }}</dd>
                  </div>
                </dl>
                <Sparkline
                  :data="row.trend"
                  variant="line"
                  :tone="row.status === '已延误' ? 'danger' : 'neutral'"
                  :label="`${row.id} 近八次载重走势`"
                  class="demo-detail__chart"
                />
              </div>
            </template>
          </TableRow>
        </TableBody>
      </Table>
      <p role="status" class="demo-note">{{ lastAction }}</p>
    </section>

    <section>
      <h3>空状态</h3>
      <Table label="运输批次（没有结果）">
        <TableHead>
          <TableRow>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
            <TableHeaderCell>目的站</TableHeaderCell>
            <TableHeaderCell numeric>件数</TableHeaderCell>
            <TableHeaderCell numeric>载重（吨）</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell colspan="5" class="demo-cell-wrap">
              <EmptyState
                :bordered="false"
                title="没有符合条件的批次"
                description="换一个站点，或者清掉筛选条件再试。"
              >
                <template #action>
                  <Button variant="light" size="sm">清除筛选</Button>
                </template>
              </EmptyState>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>

    <section>
      <h3>加载中</h3>
      <Table
        label="运输批次（载入中）"
        size="sm"
        :aria-busy="loading ? 'true' : undefined"
      >
        <caption v-if="loading" class="demo-sr-only">
          正在载入运输批次…
        </caption>
        <TableHead>
          <TableRow>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
            <TableHeaderCell>目的站</TableHeaderCell>
            <TableHeaderCell numeric>件数</TableHeaderCell>
            <TableHeaderCell numeric>载重（吨）</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <template v-if="loading">
            <TableRow v-for="n in 4" :key="`skeleton-${n}`">
              <TableCell v-for="col in 5" :key="col">
                <span class="demo-skeleton" :class="`demo-skeleton--${col}`" />
              </TableCell>
            </TableRow>
          </template>
          <template v-else>
            <TableRow v-for="row in rows.slice(0, 4)" :key="row.id">
              <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
              <TableCell>{{ row.cargo }}</TableCell>
              <TableCell>{{ row.station }}</TableCell>
              <TableCell numeric>{{ row.count }}</TableCell>
              <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
            </TableRow>
          </template>
        </TableBody>
      </Table>
      <div class="row">
        <Button v-if="loading" size="sm" @click="finishLoading">载入完成</Button>
        <Button v-else size="sm" variant="light" @click="loading = true">
          重新载入
        </Button>
        <p class="demo-note">
          {{ loading ? "骨架行 + aria-busy" : "载入完成后的同一条表" }}
        </p>
      </div>
    </section>

    <section>
      <h3>紧凑 / 舒适</h3>
      <div class="demo-grid">
        <div>
          <p class="demo-note">size="sm" · 36px</p>
          <Table label="紧凑运输批次" size="sm">
            <TableHead>
              <TableRow>
                <TableHeaderCell>批次</TableHeaderCell>
                <TableHeaderCell numeric>件数</TableHeaderCell>
                <TableHeaderCell numeric>载重</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow v-for="row in rows.slice(0, 4)" :key="row.id">
                <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
                <TableCell numeric>{{ row.count }}</TableCell>
                <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <div>
          <p class="demo-note">size="md" · 44px</p>
          <Table label="舒适运输批次">
            <TableHead>
              <TableRow>
                <TableHeaderCell>批次</TableHeaderCell>
                <TableHeaderCell numeric>件数</TableHeaderCell>
                <TableHeaderCell numeric>载重</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow v-for="row in rows.slice(0, 4)" :key="row.id">
                <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
                <TableCell numeric>{{ row.count }}</TableCell>
                <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>
    </section>

    <section>
      <h3>浅表头 / 每五行加重 / 吸顶表头</h3>
      <Table
        label="运输批次（长表）"
        header-variant="muted"
        size="sm"
        ruled
        sticky-header
        class="demo-scroll"
      >
        <TableHead>
          <TableRow>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>物资</TableHeaderCell>
            <TableHeaderCell>目的站</TableHeaderCell>
            <TableHeaderCell numeric>件数</TableHeaderCell>
            <TableHeaderCell numeric>载重（吨）</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow v-for="row in rows" :key="row.id">
            <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
            <TableCell>{{ row.cargo }}</TableCell>
            <TableCell>{{ row.station }}</TableCell>
            <TableCell numeric>{{ row.count }}</TableCell>
            <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>

    <section>
      <h3>窄容器：横向滚动并冻结首列</h3>
      <div class="demo-narrow">
        <Table label="窄容器运输批次" size="sm" sticky-first-column>
          <TableHead>
            <TableRow>
              <TableHeaderCell>批次</TableHeaderCell>
              <TableHeaderCell>物资</TableHeaderCell>
              <TableHeaderCell>目的站</TableHeaderCell>
              <TableHeaderCell numeric>件数</TableHeaderCell>
              <TableHeaderCell numeric>载重</TableHeaderCell>
              <TableHeaderCell>状态</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow v-for="row in rows.slice(0, 5)" :key="row.id">
              <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
              <TableCell>{{ row.cargo }}</TableCell>
              <TableCell>{{ row.station }}</TableCell>
              <TableCell numeric>{{ row.count }}</TableCell>
              <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
              <TableCell>{{ row.status }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>

    <section>
      <h3>表头吸顶并冻结首列</h3>
      <p class="demo-note">两个方向都滚：左上角那一格压在冻结列和吸顶行之上。</p>
      <div class="demo-narrow">
        <Table
          label="运输批次（双轴滚动）"
          header-variant="muted"
          size="sm"
          sticky-header
          sticky-first-column
          class="demo-scroll"
        >
          <TableHead>
            <TableRow>
              <TableHeaderCell>批次</TableHeaderCell>
              <TableHeaderCell>物资</TableHeaderCell>
              <TableHeaderCell>目的站</TableHeaderCell>
              <TableHeaderCell numeric>件数</TableHeaderCell>
              <TableHeaderCell numeric>载重（吨）</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow v-for="row in rows" :key="row.id">
              <TableCell row-header class="demo-id">{{ row.id }}</TableCell>
              <TableCell>{{ row.cargo }}</TableCell>
              <TableCell>{{ row.station }}</TableCell>
              <TableCell numeric>{{ row.count }}</TableCell>
              <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>

    <section>
      <h3>行展开：横向滚动时明细留在原地</h3>
      <p class="demo-note">
        滚动窄容器，明细钉在容器的左缘，宽度是容器看得见的那一段。
      </p>
      <div class="demo-narrow">
        <Table label="运输批次（明细钉在左缘）" size="sm" sticky-first-column>
          <TableHead>
            <TableRow>
              <TableHeaderCell>批次</TableHeaderCell>
              <TableHeaderCell>物资</TableHeaderCell>
              <TableHeaderCell>目的站</TableHeaderCell>
              <TableHeaderCell numeric>件数</TableHeaderCell>
              <TableHeaderCell numeric>载重（吨）</TableHeaderCell>
              <TableHeaderCell>状态</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow
              v-for="row in rows.slice(0, 5)"
              :key="row.id"
              :default-expanded="row.id === firstRowId"
            >
              <TableCell row-header class="demo-id">
                <span class="demo-name">
                  <TableExpander :aria-label="`${row.id} 的明细`" />
                  {{ row.id }}
                </span>
              </TableCell>
              <TableCell>{{ row.cargo }}</TableCell>
              <TableCell>{{ row.station }}</TableCell>
              <TableCell numeric>{{ row.count }}</TableCell>
              <TableCell numeric>{{ row.weight.toFixed(1) }}</TableCell>
              <TableCell>{{ row.status }}</TableCell>

              <template #detail>
                <div class="demo-detail demo-detail--plain">
                  <dl>
                    <div>
                      <dt>目的站</dt>
                      <dd>{{ row.station }}</dd>
                    </div>
                    <div>
                      <dt>件数 / 载重</dt>
                      <dd>{{ row.count }} 件 · {{ row.weight.toFixed(1) }} 吨</dd>
                    </div>
                  </dl>
                </div>
              </template>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>

    <!-- 右键菜单：轻量定位层，不依赖别的浮层组件 -->
    <Teleport to="body">
      <div
        v-if="menu"
        class="demo-menu-layer"
        @click.self="closeMenu"
        @contextmenu.prevent
      >
        <div
          ref="menuEl"
          class="demo-menu"
          role="menu"
          aria-label="批次操作"
          :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
          @keydown="onMenuKeydown"
        >
          <p class="demo-menu__title">{{ menu.row.id }}</p>
          <button type="button" role="menuitem" @click="menuOpenDetail">
            展开明细
          </button>
          <button type="button" role="menuitem" @click="menuTogglePick">
            {{ picked.has(menu.row.id) ? "取消勾选" : "勾选这一行" }}
          </button>
          <button type="button" role="menuitem" @click="runAction('复制批次号')">
            复制批次号
          </button>
          <button type="button" role="menuitem" @click="runAction('查看运输记录')">
            查看运输记录
          </button>
          <div class="demo-menu__sep" role="separator" />
          <button type="button" role="menuitem" @click="runAction('归档批次')">
            归档批次
          </button>
        </div>
      </div>
    </Teleport>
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

.demo-col-check {
  width: 2.5rem;
}

.demo-col-chart {
  width: 9rem;
}

.demo-col-actions {
  /* 两个 32px 图标 + 4px 间距 + 单元格左右 28px 内边距 = 96px */
  width: 6rem;
}

.demo-name {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* 批次号是技术字，和参考的 font-tech 一致 */
.demo-id {
  font-family: var(--ef-font-tech);
}

/* 整行不可点：要进详情，把名称写成链接 */
.demo-link {
  color: inherit;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.25rem;
}

.demo-link:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.demo-chart {
  width: 7rem;
  height: 1.5rem;
}

/* 空状态是一段会折行的内容：清掉 nowrap，并给行上下留白 */
.demo-cell-wrap {
  padding-block: 1.5rem;
  white-space: normal;
}

.demo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  gap: 1.5rem;
}

.demo-scroll {
  max-height: 15rem;
}

.demo-narrow {
  max-width: 20rem;
}

/* --- 加载骨架 ------------------------------------------------------ */
.demo-skeleton {
  display: block;
  width: 72%;
  height: 0.75rem;
  background: color-mix(in srgb, var(--ef-ink) 12%, transparent);
  animation: demo-skeleton-pulse calc(var(--ef-duration-slower) * 2.4)
    ease-in-out infinite;
}

.demo-skeleton--1 { width: 4.5rem; }
.demo-skeleton--2 { width: 6rem; }
.demo-skeleton--3 { width: 7rem; }
.demo-skeleton--4 { width: 2.5rem; }
.demo-skeleton--5 { width: 3.5rem; }

@keyframes demo-skeleton-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

.demo-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* --- 明细 ---------------------------------------------------------- */
.demo-detail {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 1rem;
}

.demo-detail dl {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 2rem;
  margin: 0;
}

.demo-detail dl > div {
  display: grid;
  gap: 0.125rem;
}

.demo-detail dt {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.demo-detail dd {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
}

.demo-detail--plain {
  grid-template-columns: minmax(0, 1fr);
}

.demo-detail__chart {
  width: 9rem;
  height: 2rem;
}

/* --- 右键菜单 ------------------------------------------------------ */
.demo-menu-layer {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
}

.demo-menu {
  position: fixed;
  display: grid;
  min-width: 13rem;
  padding: 0.25rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface-raised);
  box-shadow: var(--ef-shadow-md);
}

.demo-menu__title {
  margin: 0;
  padding: 0.375rem 0.625rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  color: var(--ef-ink-secondary);
}

.demo-menu button {
  padding: 0.4375rem 0.625rem;
  border: 0;
  background: transparent;
  color: var(--ef-ink);
  font: inherit;
  font-size: var(--ef-text-sm);
  text-align: left;
  cursor: pointer;
}

.demo-menu button:hover,
.demo-menu button:focus-visible {
  background: var(--ef-surface-muted);
  outline: none;
}

.demo-menu button:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: -2px;
}

.demo-menu__sep {
  height: 1px;
  margin: 0.25rem 0;
  background: var(--ef-line);
}
</style>
