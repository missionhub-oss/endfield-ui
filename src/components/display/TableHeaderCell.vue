<script setup lang="ts">
/*
 * 列头：`<th scope="col">`。传了 @sort 这一列就能排序：列名变成一个铺满整格的
 * 按钮，右侧一个 8px 的三角；aria-sort 只写在当前排序的那一列上。
 *
 * 用法：
 *   <TableHeaderCell>批次</TableHeaderCell>
 *   <TableHeaderCell numeric :sort="sort === 'count' ? direction : null"
 *     @sort="setSort('count', $event)">件数</TableHeaderCell>
 */
import { computed, getCurrentInstance, inject } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";
import {
  TableContextKey,
  type TableAlign,
  type TableSortDirection,
} from "./Table.vue";

const props = withDefaults(
  defineProps<{
    /** 数字列：右对齐。 */
    numeric?: boolean;
    /** 对齐，默认靠左；numeric 时默认靠右。 */
    align?: TableAlign;
    /** 这一列现在的排序方向。没按它排就不传。 */
    sort?: TableSortDirection | null;
  }>(),
  { numeric: false, align: undefined, sort: null },
);

const emit = defineEmits<{ sort: [next: TableSortDirection] }>();

const table = inject(TableContextKey);
const variant = computed(() => table?.value.headerVariant ?? "band");
const sticky = computed(() => table?.value.sticky ?? false);
const stickyHeader = computed(() => table?.value.stickyHeader ?? false);
const resolvedAlign = computed(
  () => props.align ?? (props.numeric ? "end" : "start"),
);

/*
 * @sort 的监听器在 emits 里声明，仍然留在 vnode.props 上；有它才渲染按钮。
 * 每次渲染现读，不等同于 setup 时定死：增删监听器时 vnode.props 的键数会变，
 * 表头跟着重新渲染，按钮也就跟着出现或消失。
 */
const instance = getCurrentInstance();
function isSortable(): boolean {
  return !!instance?.vnode.props?.onSort;
}
const sorted = computed(() => props.sort === "ascending" || props.sort === "descending");

function nextDirection(): TableSortDirection {
  return props.sort === "ascending" ? "descending" : "ascending";
}
</script>

<template>
  <th
    scope="col"
    class="ef-table__header-cell"
    :class="[
      `ef-table__header-cell--${variant}`,
      `ef-table__header-cell--${resolvedAlign}`,
      {
        'ef-table__header-cell--sortable': isSortable(),
        'ef-table__header-cell--sticky': sticky,
        'ef-table__header-cell--sticky-head': stickyHeader,
      },
    ]"
    :aria-sort="sort ?? undefined"
  >
    <button
      v-if="isSortable()"
      type="button"
      class="ef-table__sort"
      :class="[
        `ef-table__sort--${resolvedAlign}`,
        { 'is-sorted': sorted },
      ]"
      @click="emit('sort', nextDirection())"
    >
      <slot />
      <TriangleRight
        class="ef-table__sort-icon"
        :size="8"
        :class="{ 'is-descending': sort === 'descending' }"
      />
    </button>
    <slot v-else />
  </th>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 表头 32px 高；不折行，放不下就让表格横向滚动 */
@media (forced-colors: active) {
  .ef-table__header-cell {
    border-bottom: 1px solid CanvasText;
  }
}

.ef-table__header-cell {
  height: 2rem;
  padding-block: 0;
  padding-inline: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  text-align: start;

  /* 可排序时这 16px 由里面的按钮自己加，格子上再加一次会叠成 32px */
  &:first-child:not(.ef-table__header-cell--sortable) {
    padding-left: 1rem;
  }
  &:last-child:not(.ef-table__header-cell--sortable) {
    padding-right: 1rem;
  }

  &--center {
    text-align: center;
  }
  &--end {
    text-align: end;
  }

  /* band 的 surface 是反转主题里的 surface，也就是页面的反转色 */
  &--band {
    background: var(--ef-surface);
    color: var(--ef-ink);
  }
  &--muted {
    background: var(--ef-surface-muted);
    color: var(--ef-ink);
  }

  /* 能排序的列，内边距让给里面的按钮：整格都能点 */
  &--sortable {
    padding: 0;
  }

  /* 冻结的首列；吸顶的表头；左上角那一格同时属于两者，要压在两者之上 */
  &--sticky:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
  }
  &--sticky-head {
    position: sticky;
    top: 0;
    z-index: 1;
  }
  &--sticky-head.ef-table__header-cell--sticky:first-child {
    z-index: 2;
  }
}

.ef-table__sort {
  display: flex;
  width: 100%;
  height: 2rem;
  align-items: center;
  gap: 0.375rem;
  padding-inline: 0.75rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 500;
  text-align: inherit;
  @include focus-ring-inset;

  /* th 的 first: / last: 落不到按钮上，这里照着单元格的内边距再写一遍 */
  .ef-table__header-cell:first-child & {
    padding-left: 1rem;
  }
  .ef-table__header-cell:last-child & {
    padding-right: 1rem;
  }

  /* 数字列的三角放在左边：列名的右缘才能和下面的数字对齐 */
  &--end {
    flex-direction: row-reverse;
  }
  &--center {
    justify-content: center;
  }
}

.ef-table__sort-icon {
  flex-shrink: 0;
  rotate: 90deg;
  opacity: 0.4;
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    rotate var(--ef-duration-fast) var(--ef-ease-standard);

  .ef-table__sort:hover & {
    opacity: 1;
  }

  .ef-table__sort.is-sorted & {
    color: var(--ef-accent-ink);
    opacity: 1;
  }

  /* 降序朝下，升序朝上 */
  &.is-descending {
    rotate: 90deg;
  }
}

.ef-table__sort.is-sorted .ef-table__sort-icon:not(.is-descending) {
  rotate: -90deg;
}
</style>
