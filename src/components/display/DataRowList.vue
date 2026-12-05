<script lang="ts">
import type {
  ComputedRef,
  HTMLAttributes,
  InjectionKey,
  PropType,
  VNodeChild,
} from "vue";

export type DataRowColumns = {
  /** 名称那一列的列名；可以给节点，模板插槽优先。 */
  name: VNodeChild;
  /** 走势列的列名。不给就没有这一列。 */
  trend?: VNodeChild;
  /** 当前值那一列的列名。 */
  value: VNodeChild;
  /** 参考值列的列名。不给就没有这一列。 */
  reference?: VNodeChild;
};

export type DataRowLayout = {
  trend: boolean;
  reference: boolean;
};

export const dataRowLayoutKey: InjectionKey<ComputedRef<DataRowLayout>> =
  Symbol("ef-data-row-layout");

/*
 * 组件自己的 props：label / columns。columns 里的列名和参考的 ReactNode 一样宽，
 * TSX / h() 可以直接传节点；视觉上仍可用同名插槽。
 */
type DataRowListOwnProps = {
  /** 这张表的名称，读屏会读出来。 */
  label?: string;
  /** 各列的列名；有没有走势列、参考值列也由它决定。 */
  columns: DataRowColumns;
};

/*
 * 根是普通 div：id、role、aria-*、data-*、事件都进公开类型，但不注册成运行时
 * props，继续经 $attrs 落到画布根。两层写法和 Input.vue 一致。
 */
type DataRowListNativeProps = Omit<HTMLAttributes, keyof DataRowListOwnProps> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

type DataRowListDefineProps = DataRowListOwnProps &
  /* @vue-ignore */ DataRowListNativeProps;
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
 *
 * 原生 <ef-data-row-list>：columns 是对象，只能用 JS property 设置
 * （el.columns = {...}），不能写成 HTML 属性。升级前还没设好也不会抛错：
 * 缺 columns 时按两列空表头渲染，等 property 到位后自动补上。
 */
import { computed, defineComponent, provide } from "vue";

/*
 * 只声明自有字段；原生 div 属性面被 @vue-ignore 跳过，继续作为 $attrs 落到画布根。
 * 不要写成 interface extends 导入类型再补字段，编译器会丢掉整份运行时 props。
 * columns 在类型上必填，运行时（原生元素升级早于 property 赋值）可能还没到，
 * 渲染时再兜底，别在这里放宽类型。
 */
const props = defineProps<DataRowListDefineProps>();

/*
 * columns 收 VNodeChild：模板里不能直接插值节点，包一层壳把节点原样画出来，
 * 做法和 DataRow 的 RowContent 一致。
 */
const ListContent = defineComponent({
  name: "DataRowListContent",
  props: {
    node: {
      type: null as unknown as PropType<VNodeChild>,
      required: false,
    },
  },
  setup(contentProps) {
    return () => contentProps.node;
  },
});

const layout = computed<DataRowLayout>(() => ({
  trend: props.columns?.trend !== undefined,
  reference: props.columns?.reference !== undefined,
}));

/*
 * 原生元素在 property 设好之前就开始渲染，columns 可能还没到。缺省成两列空表头，
 * 等 el.columns 赋值后自动补；Vue 入口照常必填。
 */
const COLUMNS_FALLBACK: DataRowColumns = { name: "", value: "" };
const shownColumns = computed<DataRowColumns>(() => props.columns ?? COLUMNS_FALLBACK);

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
          <span><slot name="name"><ListContent :node="shownColumns.name" /></slot></span>
        </span>
        <span
          v-if="layout.trend"
          class="ef-data-rows__header-cell is-trend"
          role="columnheader"
        >
          <span><slot name="trend"><ListContent :node="shownColumns.trend" /></slot></span>
        </span>
        <span
          class="ef-data-rows__header-cell is-value"
          role="columnheader"
        >
          <span><slot name="value"><ListContent :node="shownColumns.value" /></slot></span>
        </span>
        <span
          v-if="layout.reference"
          class="ef-data-rows__header-cell is-reference"
          role="columnheader"
        >
          <span><slot name="reference"><ListContent :node="shownColumns.reference" /></slot></span>
        </span>
      </div>

      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
/*
 * 画布是一条容器查询的锚点，也只带默认外观（内边距、底色、正文色）。
 * 全部放进 :where（零特异性）：使用方用 class="p-0 bg-transparent text-red
 * container-type-normal" 都能直接覆盖，和参考里可被 tailwind-merge 替换的
 * 默认值等价。画布不锁行高（参考的根只带 text-ink），列头自己写 text-xs
 * 的行高，数据行和多行插槽都跟随页面默认。
 *
 * 原生在 <ef-data-row-list> 里直接写 <ef-data-row> 没问题：行宿主由 web-host
 * 定为 display: contents，内层行根直接成为表格的网格项。若原生入口没装
 * 宿主样式，DataRow 自己也有一条 0 特异性兜底。
 */
:where(.ef-data-rows) {
  container-type: inline-size;
  padding: 0.75rem;
  background: var(--ef-surface-sunken);
  color: var(--ef-ink);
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
  /*
   * 参考列头是 text-xs，自带 1.25 行高；画布不再固定行高，这里显式补上，
   * 列头仍是 24px 高，数据行则继承页面默认。
   */
  line-height: var(--ef-text-xs--line-height);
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

/*
 * 原生自定义元素直连时（没装 web-host 的宿主样式），宿主默认 inline，
 * 画布宽度会收缩成内容宽。参考的画布是块级 div，这里用 0 特异性兜底；
 * web-host 注入的 `ef-data-row-list { display: block }`（0,0,1）永远压过它。
 */
:global(:where(ef-data-row-list)) {
  display: block;
}
</style>

