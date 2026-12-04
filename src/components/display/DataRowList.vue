<script lang="ts">
import type { ComputedRef, InjectionKey } from "vue";

export type DataRowColumns = {
  /** 名称那一列的列名。 */
  name: string | number;
  /** 走势列的列名。不给就没有这一列。 */
  trend?: string | number;
  /** 当前值那一列的列名。 */
  value: string | number;
  /** 参考值列的列名。不给就没有这一列。 */
  reference?: string | number;
};

export type DataRowLayout = {
  trend: boolean;
  reference: boolean;
};

export const dataRowLayoutKey: InjectionKey<ComputedRef<DataRowLayout>> =
  Symbol("ef-data-row-layout");
</script>

<script setup lang="ts">
/*
 * 数据行带：浅色画布上一条条深色的行，上面一条胶囊形的列头。
 *
 * 用法：
 *   <DataRowList label="本周收支" :columns="{ name: '项目', value: '当前' }">
 *     <DataRow name="钢材" value="+128" tone="info" />
 *   </DataRowList>
 *
 * 列头默认显示 columns 里的文字。要放图标、彩色单位或多段内容，用同名插槽
 * （#name / #trend / #value / #reference），插槽优先；插槽只换内容，
 * 这一列在不在仍由 columns 里有没有这个键决定。
 *
 * 容器变窄时先收起走势列（32rem 以下），再收起参考值列（24rem 以下）。
 * 语义是一张表格；里面只放 DataRow。
 */
import { computed, provide } from "vue";

const props = defineProps<{
  /** 这张表的名称，读屏会读出来。 */
  label?: string;
  /** 各列的列名；有没有走势列、参考值列也由它决定。 */
  columns: DataRowColumns;
}>();

const layout = computed<DataRowLayout>(() => ({
  trend: props.columns.trend !== undefined,
  reference: props.columns.reference !== undefined,
}));

provide(dataRowLayoutKey, layout);
</script>

<template>
  <div class="ef-data-rows">
    <div
      class="ef-data-rows__table"
      :class="{
        'has-trend': layout.trend,
        'has-reference': layout.reference,
      }"
      role="table"
      :aria-label="label"
    >
      <div class="ef-data-rows__header" role="row">
        <span class="ef-data-rows__header-cell" role="columnheader">
          <span><slot name="name">{{ columns.name }}</slot></span>
        </span>
        <span
          v-if="layout.trend"
          class="ef-data-rows__header-cell is-trend"
          role="columnheader"
        >
          <span><slot name="trend">{{ columns.trend }}</slot></span>
        </span>
        <span
          class="ef-data-rows__header-cell is-value"
          role="columnheader"
        >
          <span><slot name="value">{{ columns.value }}</slot></span>
        </span>
        <span
          v-if="layout.reference"
          class="ef-data-rows__header-cell is-reference"
          role="columnheader"
        >
          <span><slot name="reference">{{ columns.reference }}</slot></span>
        </span>
      </div>

      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ef-data-rows {
  line-height: 1.25;
  container-type: inline-size;
  color: var(--ef-ink);
}

/*
 * 画布的内边距和底色写在 :where 里（零特异性）：使用方用 class="p-0 bg-transparent"
 * 定制画布时，自己的类能盖过来，不用提权。
 */
:where(.ef-data-rows) {
  padding: 0.75rem;
  background: var(--ef-surface-sunken);
}

.ef-data-rows__table {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.375rem;
}

/* 透明的边线：数据行有一圈 1px 的线，列头也占上这 1px，两边的文字才对得齐 */
.ef-data-rows__header {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  column-gap: 1rem;
  min-height: 1.5rem;
  padding-left: 1rem;
  padding-right: 0.75rem;
  border: 1px solid transparent;
  border-radius: 9999px;
  background: var(--ef-surface-muted);
  font-size: var(--ef-text-xs);
}

.ef-data-rows__header-cell {
  position: relative;
  min-width: 0;

  /* 列名之间的短竖线画在单元格左边的缝里 */
  &:not(:first-child)::before {
    content: "";
    position: absolute;
    top: 50%;
    left: -0.5rem;
    width: 1px;
    height: 0.75rem;
    translate: 0 -50%;
    background: var(--ef-line-strong);
  }

  /* 截断写在里面一层：写在外面会连竖线一起裁掉 */
  > span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &.is-value,
  &.is-reference { text-align: right; }
}

/* 列头占位：下面没有这一列时，这里的单元格也收起来 */
.ef-data-rows__header-cell.is-trend,
.ef-data-rows__header-cell.is-reference { display: none; }

@container (min-width: 24rem) {
  .ef-data-rows__table.has-reference {
    grid-template-columns: minmax(0, 1fr) auto auto;
  }

  .ef-data-rows__header-cell.is-reference { display: block; }
}

@container (min-width: 32rem) {
  .ef-data-rows__table.has-trend {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) auto;
  }

  .ef-data-rows__table.has-trend.has-reference {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) auto auto;
  }

  .ef-data-rows__header-cell.is-trend { display: block; }
}
</style>

