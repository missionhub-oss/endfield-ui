<script lang="ts">
/*
 * 行的公开类型与展开上下文。
 * TableExpander 从注入里拿到这一行开没开、怎么切换、明细的 id。
 */
import type { ComputedRef, HTMLAttributes, InjectionKey } from "vue";

export type TableRowContext = {
  expanded: boolean;
  toggle: () => void;
  detailId: string;
};

export const TableRowContextKey: InjectionKey<
  ComputedRef<TableRowContext | null>
> = Symbol("ef-table-row");

/*
 * 公开 props：组件自己的四项 + 原生 <tr> 属性。
 * 原生属性不注册成运行时 props，继续作为 attrs 落到行上。
 */
interface TableRowOwnProps extends /* @vue-ignore */ HTMLAttributes {
  /** 选中：浅灰底 + 左缘黄条，输出 aria-selected。 */
  selected?: boolean;
  /** 明细文字；要放组件用 #detail 槽。null / false 视作没有明细。 */
  detail?: string | null | false;
  /** 受控的展开状态。 */
  expanded?: boolean;
  /** 非受控时一开始是否展开。 */
  defaultExpanded?: boolean;
  /** 原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 表身的一行：`<tr>`。selected 输出浅灰底 + 左缘黄条；传了 detail（或 #detail 槽）
 * 就能展开，展开时在它后面多出一行通栏的明细。
 *
 * 用法：
 *   <TableRow selected>...</TableRow>
 *   <TableRow detail="装车清单：滤芯 12 件">
 *     <TableCell rowHeader><TableExpander />TR-2041</TableCell>
 *   </TableRow>
 *   <TableRow :expanded="open" @expanded-change="open = $event">…</TableRow>
 */
import {
  Fragment,
  computed,
  defineComponent,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
  type VNode,
} from "vue";
import { useControllableState } from "../../composables/useControllableState";
import TableCell from "./TableCell.vue";
import { TableSectionKey } from "./Table.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TableRowOwnProps>(), {
  selected: undefined,
  defaultExpanded: false,
  expanded: undefined,
});

const emit = defineEmits<{ expandedChange: [expanded: boolean] }>();

const attrs = useAttrs();
const slots = useSlots();
const section = inject(TableSectionKey, "body");
const detailId = useId();
const rowEl = ref<HTMLTableRowElement>();
const gridEl = ref<HTMLDivElement>();

const [expanded, setExpanded] = useControllableState({
  value: () => props.expanded,
  defaultValue: props.defaultExpanded,
  onChange: (next) => emit("expandedChange", next),
});

const hasDetail = computed(() => {
  const detail = props.detail;
  return (
    (detail !== undefined && detail !== null && detail !== false) ||
    !!slots.detail
  );
});
const open = computed(() => hasDetail.value && expanded.value);

/* 收起时明细先留着走完收起，走完才卸载 */
const detailMounted = ref(open.value);
const leaving = ref(false);
const entering = ref(false);
let cancelWait: (() => void) | undefined;

/*
 * 这一行占几列：先按 TableCell 的 colSpan 估，挂上后再按 DOM 校正。
 * SFC 模板的 :col-span 编译成 "col-span"，小写 colspan 是原生 attr，三个键都要读。
 */
type CellSpanProps = {
  colSpan?: number | string;
  "col-span"?: number | string;
  colspan?: number | string;
};

function spanOf(node: VNode): number {
  const props = node.props as CellSpanProps | null;
  const span = Number(
    props?.colSpan ?? props?.["col-span"] ?? props?.colspan ?? 1,
  );
  return Number.isFinite(span) ? span : 1;
}

function countFromNodes(nodes: VNode[]): number {
  let total = 0;
  for (const node of nodes) {
    if (node.type === Fragment && Array.isArray(node.children)) {
      total += countFromNodes(node.children as VNode[]);
      continue;
    }
    if (node.type !== TableCell) continue;
    total += spanOf(node);
  }
  return Math.max(total, 1);
}

const estimatedCols = computed(() => countFromNodes(slots.default?.() ?? []));
const detailCols = ref(estimatedCols.value);

function measureCols() {
  const row = rowEl.value;
  if (!row) return;
  let total = 0;
  for (const cell of Array.from(row.cells)) total += cell.colSpan || 1;
  if (total > 0) detailCols.value = total;
}

onMounted(measureCols);
onUpdated(() => {
  if (open.value || detailMounted.value) measureCols();
});

/* 循环动画等不到头，不等 */
const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity;

/*
 * 等这一格上正在跑的、有尽头的过渡和动画走完再卸载；一个都没有就当场收掉。
 * 旧浏览器没有 getAnimations：按收起时长兜底，别让明细一直留着。
 */
function afterMotion(node: Element | null, done: () => void): () => void {
  let live = true;
  let timer: number | undefined;
  const finish = () => {
    if (live) done();
  };
  const animations =
    typeof node?.getAnimations === "function" ? node.getAnimations() : null;
  const running = animations ? animations.filter(ends) : [];
  if (running.length > 0) {
    void Promise.allSettled(
      running.map((animation) => animation.finished),
    ).then(finish);
  } else if (animations) {
    finish();
  } else {
    timer = window.setTimeout(finish, 200);
  }
  return () => {
    live = false;
    window.clearTimeout(timer);
  };
}

function finishLeave() {
  cancelWait = undefined;
  if (!leaving.value) return;
  detailMounted.value = false;
  leaving.value = false;
}

let mounted = false;

watch(open, async (next) => {
  if (next) {
    cancelWait?.();
    cancelWait = undefined;
    leaving.value = false;
    // 后来才展开的才有起点；一开始就开着的，载入时静止
    if (mounted) entering.value = true;
    detailMounted.value = true;
    await nextTick();
    measureCols();
    return;
  }

  if (!detailMounted.value) return;
  entering.value = false;
  leaving.value = true;

  // 旧浏览器没有 getAnimations：不用等样式落地，按收起时长兜底
  if (typeof gridEl.value?.getAnimations !== "function") {
    cancelWait = afterMotion(null, finishLeave);
    return;
  }

  // 等 is-leaving 落到 DOM 上，再去看真正在跑的过渡和动画
  await nextTick();
  if (!leaving.value) return; // 等这一拍的时候又打开了
  const node = gridEl.value;
  if (!node || typeof node.getAnimations !== "function") {
    finishLeave();
    return;
  }
  cancelWait = afterMotion(node, finishLeave);
});

onMounted(() => (mounted = true));
onBeforeUnmount(() => {
  cancelWait?.();
  cancelWait = undefined;
});

const rowContext = computed<TableRowContext | null>(() =>
  hasDetail.value
    ? {
        expanded: open.value,
        toggle: () => setExpanded(!open.value),
        detailId,
      }
    : null,
);

/* 只在主行的插槽里提供展开上下文；表头行和明细内容都注入不到 */
const RowContextProvider = defineComponent({
  name: "TableRowContextProvider",
  setup(_, { slots: rowSlots }) {
    provide(TableRowContextKey, rowContext);
    return () => rowSlots.default?.();
  },
});

/* Vue 的模板 ref 拿到的是组件实例，把主行 DOM 单独露出来 */
defineExpose({
  row: rowEl,
  focus: () => rowEl.value?.focus(),
  scrollIntoView: (options?: boolean | ScrollIntoViewOptions) =>
    rowEl.value?.scrollIntoView(options),
});

const ownClass = computed(
  () => attrs.class as string | string[] | Record<string, boolean> | undefined,
);
const rowAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <!-- 表头里的行只是容器：不加悬停、选中、展开这些表身行为 -->
  <tr
    v-if="section === 'head'"
    ref="rowEl"
    v-bind="rowAttrs"
    :class="ownClass"
  >
    <slot />
  </tr>

  <template v-else>
    <tr
      ref="rowEl"
      v-bind="rowAttrs"
      class="ef-table__row"
      :class="[
        ownClass,
        {
          'ef-table__row--selected': selected,
          'ef-table__row--joined': detailMounted,
        },
      ]"
      :aria-selected="selected"
      :data-selected="selected ? '' : undefined"
      :data-expanded="open ? '' : undefined"
    >
      <RowContextProvider>
        <slot />
      </RowContextProvider>
    </tr>

    <!-- 正在收起的明细：点不到、Tab 不进去，收完再卸载 -->
    <tr
      v-if="detailMounted"
      :id="detailId"
      data-detail
      :inert="leaving ? true : undefined"
    >
      <td :colspan="detailCols" class="ef-table__detail-cell">
        <div
          ref="gridEl"
          class="ef-table__detail"
          :class="{
            'is-leaving': leaving,
            'is-entering': entering,
          }"
          :data-leaving="leaving ? '' : undefined"
        >
          <div class="ef-table__detail-clip">
            <div class="ef-table__detail-content">
              <slot name="detail">{{ detail }}</slot>
            </div>
          </div>
        </div>
      </td>
    </tr>
  </template>
</template>

<style scoped lang="scss">
/* 行的底色同时写进 --row-bg：冻结的那一格不能透明，它拿这个变量当底 */
.ef-table__row {
  --row-bg: var(--table-surface, var(--ef-surface));
  --row-border: var(--ef-line);
  --ef-table-reveal: 1;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);

  /* 有鼠标的设备上，行内操作平时藏着；悬停或焦点进了这一行才显示 */
  @media (hover: hover) {
    --ef-table-reveal: 0;
  }

  &:hover,
  &:focus-within {
    --ef-table-reveal: 1;
  }

  /* 触屏没有真悬停：点一下行会留下灰色底，扫不掉 */
  @media (hover: hover) {
    &:hover {
      --row-bg: color-mix(
        in srgb,
        var(--ef-ink) 5%,
        var(--table-surface, var(--ef-surface))
      );
      background-color: color-mix(in srgb, var(--ef-ink) 5%, transparent);
    }
  }
}

/* 选中行：底色不跟着悬停变，左缘一道 4px 的信号条 */
.ef-table__row--selected {
  --row-bg: var(--ef-surface-muted);
  background: var(--ef-surface-muted);

  /* 悬停时冻结的首格也拿同一个底，不能跟行身脱开；触屏不响应悬停 */
  @media (hover: hover) {
    &:hover {
      --row-bg: var(--ef-surface-muted);
      background: var(--ef-surface-muted);
    }
  }

  :deep(> *:first-child) {
    box-shadow: inset 4px 0 0 var(--ef-action);
  }
}

/* 后面跟着明细：主行和明细是一块，中间不画线 */
.ef-table__row--joined {
  --row-border: transparent;
}

/*
 * 直接作用在所有直接子格上：混用原生 <td> 或自带边框、不读 --row-border
 * 的自定义格子时，也能消掉这条线（参考的 &:has(+tr[data-detail])>* 规则）。
 * 用 :has 而不是只靠内部的 --joined 类：条件就是“后面真的跟着明细行”。
 */
.ef-table__row:has(+ tr[data-detail]) :deep(> *) {
  border-bottom-color: transparent;
}

/* 明细区：凹陷的底，通栏；横向滚动时钉在容器左缘 */
.ef-table__detail-cell {
  padding: 0;
  border-bottom: 1px solid var(--row-border, var(--ef-line));
  background: var(--ef-surface-sunken);
}

tr:last-child > .ef-table__detail-cell {
  border-bottom: 0;
}

/*
 * 按高度收放，不量高度：只有一行的网格，行高在 0fr 和 1fr 之间过渡；
 * 内层裁掉放不下的那一截。展开 300ms、收起 200ms，只动高度，不淡。
 */
.ef-table__detail {
  position: sticky;
  left: 0;
  display: grid;
  grid-template-rows: 1fr;
  width: var(--table-viewport, 100%);
  min-width: 0;
  transition: grid-template-rows var(--ef-duration-base) var(--ef-ease-standard);

  &.is-leaving {
    grid-template-rows: 0fr;
    transition-duration: var(--ef-duration-fast);
  }

  /* 后来才展开的才有起点；一开始就开着的，载入时静止 */
  &.is-entering {
    @starting-style {
      grid-template-rows: 0fr;
    }
  }
}

.ef-table__detail-clip {
  min-width: 0;
  min-height: 0;
  overflow-y: clip;
}

.ef-table__detail-content {
  padding: 0.75rem 1rem;
  font-size: var(--ef-text-sm);
  white-space: normal;
}

/* 高对比模式下底色和色条都不画，用一圈线标出选中行 */
@media (forced-colors: active) {
  .ef-table__row--selected {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }
}
</style>
