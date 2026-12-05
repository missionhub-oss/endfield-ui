<script setup lang="ts">
/*
 * ContextMenu 演示：普通面板、固定深色面板，以及带复选/子菜单/危险项的完整菜单；
 * 最后一节按参考把同一组操作同时挂在表格行右键和行尾“更多”上，
 * 勾“置顶”让整行进入选中态，页面读得到同一份状态。
 */
import { h, ref } from "vue";
import { createIcon } from "../../icons/create-icon";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuGroup from "./DropdownMenuGroup.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";
import Table from "../display/Table.vue";
import TableBody from "../display/TableBody.vue";
import TableCell from "../display/TableCell.vue";
import TableHead from "../display/TableHead.vue";
import TableHeaderCell from "../display/TableHeaderCell.vue";
import TableRow from "../display/TableRow.vue";
import IconButton from "../action/IconButton.vue";
import Kbd from "../display/Kbd.vue";
import { Lock } from "../../icons/Lock";
import { Plus } from "../../icons/Plus";

const MoreIcon = createIcon("MoreIcon", () =>
  h("path", {
    d: "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z",
    fill: "currentColor",
    stroke: "none",
  }),
);

type Shipment = { id: string; cargo: string; station: string };

/* 参考取前五行；这里用同一份数据同时驱动行右键与行尾“更多” */
const shipments: Shipment[] = [
  { id: "TR-2041", cargo: "滤芯组件", station: "四号采掘站" },
  { id: "TR-2044", cargo: "密封环", station: "北岸中转站" },
  { id: "TR-2048", cargo: "冷却液", station: "协作枢纽" },
  { id: "TR-2051", cargo: "校准仪", station: "四号采掘站" },
  { id: "TR-2055", cargo: "备用电池", station: "南岸码头" },
];

const pinned = ref(false);
const pinnedRows = ref(new Set<string>());
const last = ref("还没有操作");
const drag = ref(40);
const pointerMoves = ref(0);

function run(message: string) {
  last.value = message;
}

function onPinned(value: boolean) {
  pinned.value = value;
  run(value ? "已置顶" : "已取消置顶");
}

function isPinned(id: string) {
  return pinnedRows.value.has(id);
}

/* 勾选即选中整行：参考里行选中和“置顶”是同一份状态 */
function toggleRowPinned(id: string, value: boolean) {
  const next = new Set(pinnedRows.value);
  if (value) next.add(id);
  else next.delete(id);
  pinnedRows.value = next;
  run(value ? `已置顶 ${id}` : `已取消置顶 ${id}`);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>在这块区域上点右键</h3>
      <ContextMenu>
        <template #trigger>
          <div
            class="area"
            data-test="area"
            tabindex="0"
            aria-haspopup="menu"
            aria-label="物资详情，按 Shift+F10 打开菜单"
            @pointermove="pointerMoves += 1"
          >
            在这块区域上点右键
            <span class="area__hint">菜单只是捷径，页面上的操作另有入口</span>
            <span class="area__hint" data-test="moves">
              指针移动收到 {{ pointerMoves }} 次
            </span>
            <label class="area__drag">
              <span class="area__hint">触屏长按 500ms；拖动滑块、轻微抖动都照常走</span>
              <input
                v-model.number="drag"
                class="area__range"
                type="range"
                min="0"
                max="100"
                aria-label="拖动检查：长按抖动不会抢走指针"
              />
            </label>
          </div>
        </template>
        <DropdownMenuGroup label="条目">
          <DropdownMenuItem @click="run('复制了一份')">
            <template #icon-start><Plus /></template>
            复制一份
          </DropdownMenuItem>
          <DropdownMenuItem @click="run('已锁定')">
            <template #icon-start><Lock /></template>
            锁定
            <template #end><Kbd size="sm">L</Kbd></template>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>移动到…</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          :model-value="pinned"
          @update:model-value="onPinned"
        >
          置顶
        </DropdownMenuCheckboxItem>
        <DropdownMenuSub label="改派到">
          <DropdownMenuItem @click="run('改派到北区')">北区</DropdownMenuItem>
          <DropdownMenuItem @click="run('改派到南岸')">南岸</DropdownMenuItem>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger" @click="run('已撤回')">撤回</DropdownMenuItem>
      </ContextMenu>
    </section>

    <section>
      <h3>固定深色的面板</h3>
      <ContextMenu variant="strong">
        <template #trigger>
          <div class="area area--dark">在这块区域上点右键</div>
        </template>
        <DropdownMenuItem>复制链接</DropdownMenuItem>
        <DropdownMenuCheckboxItem default-checked>显示缩略图</DropdownMenuCheckboxItem>
        <DropdownMenuSub label="导出为">
          <DropdownMenuItem>CSV</DropdownMenuItem>
          <DropdownMenuItem>纯文本</DropdownMenuItem>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger">删除</DropdownMenuItem>
      </ContextMenu>
    </section>

    <section>
      <h3>行右键与行尾的更多，是同一组操作</h3>
      <Table label="运输批次" size="sm">
        <TableHead>
          <TableRow>
            <TableHeaderCell>批次</TableHeaderCell>
            <TableHeaderCell>货物</TableHeaderCell>
            <TableHeaderCell>目标站</TableHeaderCell>
            <TableHeaderCell>操作</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <ContextMenu
            v-for="row in shipments"
            :key="row.id"
          >
            <template #trigger>
              <TableRow
                :selected="isPinned(row.id)"
                :data-choice="isPinned(row.id) ? 'diamond' : undefined"
              >
                <TableCell row-header class="row__id">{{ row.id }}</TableCell>
                <TableCell>{{ row.cargo }}</TableCell>
                <TableCell>{{ row.station }}</TableCell>
                <TableCell reveal align="end">
                  <!-- 行尾的“更多”也在右键区里：右击它和右击行是同一份菜单 -->
                  <DropdownMenu align="end">
                    <template #trigger>
                      <IconButton size="sm" :aria-label="`${row.id} 的更多操作`">
                        <MoreIcon />
                      </IconButton>
                    </template>
                    <DropdownMenuItem @click="run(`复制了 ${row.id} 的链接`)">
                      复制链接
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="run(`打印了 ${row.id} 的单据`)">
                      打印单据
                    </DropdownMenuItem>
                    <DropdownMenuCheckboxItem
                      :model-value="isPinned(row.id)"
                      @update:model-value="(value) => toggleRowPinned(row.id, value)"
                    >
                      置顶
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuSub label="改派到">
                      <DropdownMenuItem @click="run(`${row.id} 改派到北区`)">北区</DropdownMenuItem>
                      <DropdownMenuItem @click="run(`${row.id} 改派到南岸`)">南岸</DropdownMenuItem>
                    </DropdownMenuSub>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      tone="danger"
                      @click="run(`撤回了 ${row.id}`)"
                    >
                      撤回
                    </DropdownMenuItem>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </template>
            <DropdownMenuItem @click="run(`复制了 ${row.id} 的链接`)">
              复制链接
            </DropdownMenuItem>
            <DropdownMenuItem @click="run(`打印了 ${row.id} 的单据`)">
              打印单据
            </DropdownMenuItem>
            <DropdownMenuCheckboxItem
              :model-value="isPinned(row.id)"
              @update:model-value="(value) => toggleRowPinned(row.id, value)"
            >
              置顶
            </DropdownMenuCheckboxItem>
            <DropdownMenuSub label="改派到">
              <DropdownMenuItem @click="run(`${row.id} 改派到北区`)">北区</DropdownMenuItem>
              <DropdownMenuItem @click="run(`${row.id} 改派到南岸`)">南岸</DropdownMenuItem>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger" @click="run(`撤回了 ${row.id}`)">
              撤回
            </DropdownMenuItem>
          </ContextMenu>
        </TableBody>
      </Table>
    </section>

    <p class="status" role="status">{{ last }}</p>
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
.area {
  display: flex;
  max-width: 28rem;
  min-height: 10rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1rem;
  border: 1px dashed var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  user-select: none;
}
.area--dark {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}
.area__hint { color: var(--ef-ink-tertiary); font-size: var(--ef-text-xs); }
.area__drag {
  display: grid;
  width: 16rem;
  gap: 0.25rem;
  place-items: center;
}
.area__range { width: 100%; accent-color: var(--ef-action); }
.row__id {
  font-family: var(--ef-font-tech);
  color: var(--ef-ink-secondary);
}
.status { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
