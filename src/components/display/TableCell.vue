<script lang="ts">
/*
 * 公开 props = 组件自己的四项 + 原生 <td>/<th> 属性。
 * 原生属性不生成运行时 props，继续按 attrs 落到 DOM；scope 和 colSpan 要读值，
 * 所以在下面单独声明成 prop。
 */
import type { TdHTMLAttributes } from "vue";
import type { TableAlign } from "./Table.vue";

type TableCellNativeProps = Omit<TdHTMLAttributes, "align">;

interface TableCellOwnProps extends /* @vue-ignore */ TableCellNativeProps {
  /** 数字：右对齐、等宽。 */
  numeric?: boolean;
  /** 对齐，默认靠左；numeric 时默认靠右。 */
  align?: TableAlign;
  /** 这一格是这一行的名称：渲染成 <th scope="row">。 */
  rowHeader?: boolean;
  /** 行内操作：有鼠标的设备上悬停/聚焦这一行时才显示。 */
  reveal?: boolean;
  /** 覆盖默认的 scope：默认 rowHeader 为 row，否则不输出。 */
  scope?: string;
  /** 跨列；TableRow 用它估算展开明细要占几列。 */
  colSpan?: number | string;
}
</script>

<script setup lang="ts">
/*
 * 单元格：`<td>`；rowHeader 时是 `<th scope="row">`。
 * numeric 右对齐、等宽；reveal 的行内操作只在悬停/键盘焦点进入这一行时显示。
 *
 * 用法：
 *   <TableCell rowHeader>TR-2041</TableCell>
 *   <TableCell numeric>12</TableCell>
 *   <TableCell reveal align="end"><Button size="sm">查看</Button></TableCell>
 */
import { computed, inject } from "vue";
import { TableContextKey } from "./Table.vue";

const props = withDefaults(defineProps<TableCellOwnProps>(), {
  numeric: false,
  align: undefined,
  rowHeader: false,
  reveal: false,
  scope: undefined,
  colSpan: undefined,
});

const table = inject(TableContextKey);
const size = computed(() => table?.value.size ?? "md");
const sticky = computed(() => table?.value.sticky ?? false);
const resolvedAlign = computed(
  () => props.align ?? (props.numeric ? "end" : "start"),
);
const resolvedScope = computed(
  () => props.scope ?? (props.rowHeader ? "row" : undefined),
);
</script>

<template>
  <component
    :is="rowHeader ? 'th' : 'td'"
    :scope="resolvedScope"
    :colspan="colSpan"
    class="ef-table__cell"
    :class="[
      `ef-table__cell--${size}`,
      `ef-table__cell--${resolvedAlign}`,
      {
        'ef-table__cell--numeric': numeric,
        'ef-table__cell--row-header': rowHeader,
        'ef-table__cell--sticky': sticky,
      },
    ]"
  >
    <div v-if="reveal" class="ef-table__reveal">
      <slot />
    </div>
    <slot v-else />
  </component>
</template>

<style scoped lang="scss">
/* 默认不折行：放不下就横向滚动。要折行的长文字列自己加 class。 */
.ef-table__cell {
  height: 2.75rem;
  padding-block: 0.25rem;
  padding-inline: 0.75rem;
  border-bottom: 1px solid var(--row-border, var(--ef-line));
  white-space: nowrap;
  text-align: start;

  &:first-child {
    padding-left: 1rem;
  }
  &:last-child {
    padding-right: 1rem;
  }

  /* 最后一行的下面不画线 */
  tr:last-child > & {
    border-bottom: 0;
  }

  &--sm {
    height: 2.25rem;
  }
  &--md {
    height: 2.75rem;
  }

  &--start {
    text-align: left;
  }
  &--center {
    text-align: center;
  }
  &--end {
    text-align: right;
  }

  &--numeric {
    font-family: var(--ef-font-tech);
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum" 1;
  }

  &--row-header {
    font-weight: 500;
  }

  /*
   * 冻结的首列必须不透明，否则滚过去的内容会透出来。
   * 它的底取行上写好的 --row-bg（悬停时是算好的实色）。
   */
  &--sticky:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--row-bg, var(--table-surface, var(--ef-surface)));
  }
}

/* 行内操作：有鼠标的设备上平时藏着；悬停或焦点进了这一行就显示 */
.ef-table__reveal {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  vertical-align: middle;
  opacity: var(--ef-table-reveal, 1);
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
</style>
