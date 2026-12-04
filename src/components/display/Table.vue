<script lang="ts">
/*
 * 表格的公开类型与上下文键。
 * 子组件（TableHead / TableRow / TableHeaderCell / TableCell）靠这两个注入点知道
 * 自己在一张什么样的表里、在表头还是表身里。
 */
import type { ComputedRef, InjectionKey } from "vue";

export type TableHeaderVariant = "band" | "muted";
export type TableSize = "sm" | "md";
export type TableSortDirection = "ascending" | "descending";
export type TableAlign = "start" | "center" | "end";

export type TableContext = {
  headerVariant: TableHeaderVariant;
  size: TableSize;
  sticky: boolean;
  stickyHeader: boolean;
  ruled: boolean;
};

export const TableContextKey: InjectionKey<ComputedRef<TableContext>> =
  Symbol("ef-table");
export const TableSectionKey: InjectionKey<"head" | "body"> =
  Symbol("ef-table-section");
</script>

<script setup lang="ts">
/*
 * 表格：原生 <table> 套样式，里面放 TableHead、TableBody、TableRow、
 * TableHeaderCell、TableCell。整行不可点；进详情把名称写成链接，勾选在第一格放
 * Checkbox，展开明细给 TableRow 传 detail（或 #detail 槽）。
 *
 * 用法：
 *   <Table label="运输批次">
 *     <TableHead>
 *       <TableRow><TableHeaderCell>批次</TableHeaderCell></TableRow>
 *     </TableHead>
 *     <TableBody>
 *       <TableRow><TableCell rowHeader>TR-2041</TableCell></TableRow>
 *     </TableBody>
 *   </Table>
 *
 * 容器放不下时自己在里面横向滚动；给容器一个高度上限（class 加 max-height），
 * 表身也能纵向滚动。真的溢出时，滚动层才是可聚焦区域。
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useAttrs,
} from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 表格名称；横向能滚动时，滚动的那一层也用它。 */
    label: string;
    /** band 反转标题带（默认）；muted 浅灰底墨字。 */
    headerVariant?: TableHeaderVariant;
    /** 行高 36 / 44px，默认 md。 */
    size?: TableSize;
    /** 横向滚动时冻结第一列。 */
    stickyFirstColumn?: boolean;
    /** 表身在容器里纵向滚动时，表头留在容器上沿。 */
    stickyHeader?: boolean;
    /** 每隔五行加重一条线（只数主行，展开的明细不算）。 */
    ruled?: boolean;
  }>(),
  {
    headerVariant: "band",
    size: "md",
    stickyFirstColumn: false,
    stickyHeader: false,
    ruled: false,
  },
);

const attrs = useAttrs();

/* class 给外面的滚动容器；其余原生属性落到 <table>，和设计规范一致 */
const wrapperClass = computed(
  () => attrs.class as string | string[] | Record<string, boolean> | undefined,
);
const tableAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

provide(
  TableContextKey,
  computed(() => ({
    headerVariant: props.headerVariant,
    size: props.size,
    sticky: props.stickyFirstColumn,
    stickyHeader: props.stickyHeader,
    ruled: props.ruled,
  })),
);

const scroller = ref<HTMLDivElement>();
const overflowX = ref(false);
const overflowY = ref(false);
const scrollable = computed(() => overflowX.value || overflowY.value);

/* 只有真的溢出才算“能滚动”：不溢出时不该白占一个 Tab 停靠点 */
function measure() {
  const node = scroller.value;
  if (!node) return;
  overflowX.value = node.scrollWidth > node.clientWidth + 1;
  overflowY.value = node.scrollHeight > node.clientHeight + 1;
}

/* 明细行横向滚动时要钉在容器左缘，宽度取容器看得见的那一段 */
function writeViewport() {
  const node = scroller.value;
  if (!node) return;
  node.style.setProperty("--table-viewport", `${node.clientWidth}px`);
}

let observer: ResizeObserver | undefined;

onMounted(() => {
  measure();
  writeViewport();
  if (typeof ResizeObserver === "undefined") return;

  const node = scroller.value;
  if (!node) return;
  observer = new ResizeObserver(() => {
    measure();
    writeViewport();
  });
  observer.observe(node);
  if (node.firstElementChild) observer.observe(node.firstElementChild);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = undefined;
});
</script>

<template>
  <div
    ref="scroller"
    class="ef-table"
    :class="wrapperClass"
    :data-overflowing="overflowX ? '' : undefined"
    :role="scrollable ? 'region' : undefined"
    :aria-label="scrollable ? label : undefined"
    :tabindex="scrollable ? 0 : undefined"
  >
    <table
      v-bind="tableAttrs"
      class="ef-table__table"
      :aria-label="label"
      :data-size="size"
      :data-header-variant="headerVariant"
    >
      <slot />
    </table>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 滚动容器：冻结列的底要知道表格压在什么颜色上；压在别的底色上时用 class 改 --table-surface */
.ef-table {
  line-height: 1.4;
  --table-surface: var(--ef-surface);
  position: relative;
  isolation: isolate;
  overflow: auto;
  @include focus-ring-inset;
}

/* 不用 border-collapse：合并的边线不跟着冻结的单元格走 */
.ef-table__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
}

/* 横向溢出时，冻结的首列右缘多一条线，看得出它下面压着东西 */
.ef-table[data-overflowing] :deep(.ef-table__cell--sticky:first-child) {
  border-right: 1px solid var(--ef-line);
}
</style>
