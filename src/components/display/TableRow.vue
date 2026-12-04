<script lang="ts">
/*
 * 行的公开类型与展开上下文。
 * TableExpander 从注入里拿到这一行开没开、怎么切换、明细的 id。
 */
import type { ComputedRef, InjectionKey } from "vue";

export type TableRowContext = {
  expanded: boolean;
  toggle: () => void;
  detailId: string;
};

export const TableRowContextKey: InjectionKey<
  ComputedRef<TableRowContext | null>
> = Symbol("ef-table-row");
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

const props = withDefaults(
  defineProps<{
    /** 选中：浅灰底 + 左缘黄条，输出 aria-selected。 */
    selected?: boolean;
    /** 明细文字；要放组件用 #detail 槽。 */
    detail?: string;
    /** 受控的展开状态。 */
    expanded?: boolean;
    /** 非受控时一开始是否展开。 */
    defaultExpanded?: boolean;
  }>(),
  { selected: false, defaultExpanded: false, expanded: undefined },
);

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

const hasDetail = computed(
  () => props.detail !== undefined || !!slots.detail,
);
const open = computed(() => hasDetail.value && expanded.value);

/* 收起时明细先留着走完收起，走完才卸载 */
const detailMounted = ref(open.value);
const leaving = ref(false);
const entering = ref(false);
let leaveTimer: number | undefined;
let enterTimer: number | undefined;

/* 这一行占几列：先按 TableCell 的 colSpan 估，挂上后再按 DOM 校正 */
function countFromNodes(nodes: VNode[]): number {
  let total = 0;
  for (const node of nodes) {
    if (node.type === Fragment && Array.isArray(node.children)) {
      total += countFromNodes(node.children as VNode[]);
      continue;
    }
    if (node.type !== TableCell) continue;
    const span = Number(
      (node.props as { colSpan?: number | string } | null)?.colSpan ?? 1,
    );
    total += Number.isFinite(span) ? span : 1;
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

function finishLeave() {
  window.clearTimeout(leaveTimer);
  leaveTimer = undefined;
  if (leaving.value) {
    detailMounted.value = false;
    leaving.value = false;
  }
}

function readLeaveMs(): number {
  const node = gridEl.value;
  if (!node || typeof getComputedStyle !== "function") return 200;
  const raw = getComputedStyle(node).transitionDuration.split(",")[0]?.trim();
  if (!raw) return 200;
  const amount = Number.parseFloat(raw);
  if (!Number.isFinite(amount)) return 200;
  const ms = raw.endsWith("ms") ? amount : amount * 1000;
  return Math.max(ms, 0) || 200;
}

function scheduleLeave() {
  window.clearTimeout(leaveTimer);
  leaveTimer = window.setTimeout(finishLeave, readLeaveMs() + 20);
}

function onTransitionEnd(event: TransitionEvent) {
  if (event.target !== gridEl.value) return;
  if (event.propertyName !== "grid-template-rows") return;
  if (leaving.value) finishLeave();
}

let mounted = false;

watch(open, (next) => {
  if (next) {
    window.clearTimeout(leaveTimer);
    leaveTimer = undefined;
    if (mounted) {
      entering.value = true;
      window.clearTimeout(enterTimer);
      enterTimer = window.setTimeout(() => (entering.value = false), 340);
    }
    detailMounted.value = true;
    leaving.value = false;
    void nextTick(measureCols);
    return;
  }

  if (!detailMounted.value) return;
  entering.value = false;
  window.clearTimeout(enterTimer);
  leaving.value = true;
  scheduleLeave();
});

onMounted(() => (mounted = true));
onBeforeUnmount(() => {
  window.clearTimeout(leaveTimer);
  window.clearTimeout(enterTimer);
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
provide(TableRowContextKey, rowContext);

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
      :aria-selected="selected || undefined"
      :aria-expanded="hasDetail ? open : undefined"
      :data-selected="selected ? '' : undefined"
      :data-expanded="open ? '' : undefined"
    >
      <slot />
    </tr>

    <!-- 正在收起的明细：点不到、Tab 不进去，收完再卸载 -->
    <tr
      v-if="hasDetail && detailMounted"
      :id="detailId"
      data-detail
      :inert="leaving ? true : undefined"
    >
      <td
        :colspan="detailCols"
        class="ef-table__detail-cell"
        @transitionend="onTransitionEnd"
      >
        <div
          ref="gridEl"
          class="ef-table__detail"
          :class="{
            'is-leaving': leaving,
            'is-entering': entering,
          }"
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

  &:hover {
    --row-bg: color-mix(
      in srgb,
      var(--ef-ink) 5%,
      var(--table-surface, var(--ef-surface))
    );
    background-color: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  }

  &:hover,
  &:focus-within {
    --ef-table-reveal: 1;
  }
}

/* 选中行：底色不跟着悬停变，左缘一道 4px 的信号条 */
.ef-table__row--selected {
  --row-bg: var(--ef-surface-muted);
  background: var(--ef-surface-muted);

  &:hover {
    background: var(--ef-surface-muted);
  }

  :deep(> *:first-child) {
    box-shadow: inset 4px 0 0 var(--ef-action);
  }
}

/* 后面跟着明细：主行和明细是一块，中间不画线 */
.ef-table__row--joined {
  --row-border: transparent;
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
