<script lang="ts">
/*
 * 月历：选一天；加 `range` 是选一段。日期一律是 `YYYY-MM-DD` 的字符串。
 *
 * 用法：
 *   <Calendar v-model="day" today="2026-10-09" />
 *   <Calendar v-model="range" range today="2026-10-09" :min="min" :max="max" />
 *   <Calendar range :is-date-disabled="isWeekend" @change="onRange" />
 *
 * 要一个带外框和浮层的字段用 DatePicker / DateRangePicker。
 */

/** 一段日期：`[起, 止]`，两头都包含。只有一天时两个一样。 */
export type DateRange = [start: string, end: string];

export type CalendarValue = string | DateRange | null;

export type CalendarBaseProps = {
  /** 现在显示的月份，`YYYY-MM`。不传时跟着选中的那一天（没选就是今天）。 */
  month?: string;
  defaultMonth?: string;
  /** 能选的最早一天。 */
  min?: string;
  /** 能选的最晚一天。 */
  max?: string;
  /** 返回真的日子不可选（比如周末、已经约满的日子）。 */
  isDateDisabled?: (date: string) => boolean;
  /** 一周从哪天开始：1 是星期一（默认），0 是星期日。 */
  weekStartsOn?: 0 | 1;
  /** 月份标题、星期、读屏听到的日期名称按它走。默认 `zh-CN`。 */
  locale?: string;
  /** 哪一天算“今天”。默认取本地时间；要固定预览时自己传。 */
  today?: string;
  previousLabel?: string;
  nextLabel?: string;
};

export type CalendarSingleProps = CalendarBaseProps & {
  range?: false;
  /** 选中的那一天；没选是 `null`。 */
  modelValue?: string | null;
  defaultValue?: string | null;
};

export type CalendarRangeProps = CalendarBaseProps & {
  /** 选一段：点两下，第一下定起始日，第二下定结束日。 */
  range: true;
  /** 选中的那一段；没选是 `null`。 */
  modelValue?: DateRange | null;
  defaultValue?: DateRange | null;
  /** 读屏在两端那天的名称后面听到的词，默认“起始日”“结束日”。 */
  startLabel?: string;
  endLabel?: string;
  /** 起始日定了之后的那句播报，默认“再选结束日”。 */
  pendingLabel?: string;
};

export type CalendarProps = CalendarBaseProps & {
  range?: boolean;
  modelValue?: CalendarValue;
  defaultValue?: CalendarValue;
  startLabel?: string;
  endLabel?: string;
  pendingLabel?: string;
};
</script>

<script setup lang="ts">
import { computed, nextTick, onUpdated, ref, useId, watch } from "vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import {
  addDays,
  addMonths,
  addMonthsToMonth,
  clampDate,
  dateParts,
  monthGrid,
  monthOf,
  orderDates,
  startOfWeek,
  toDateObject,
  today as localToday,
} from "../../lib/date";
import { useControllableState } from "../../composables/useControllableState";

const props = withDefaults(defineProps<CalendarProps>(), {
  range: false,
  defaultValue: null,
  weekStartsOn: 1,
  locale: "zh-CN",
  previousLabel: "上个月",
  nextLabel: "下个月",
  startLabel: "起始日",
  endLabel: "结束日",
  pendingLabel: "再选结束日",
});

const emit = defineEmits<{
  "update:modelValue": [value: CalendarValue];
  "update:month": [month: string];
  /** 选完时才发；清空由外面的 v-model 负责。 */
  change: [value: string | DateRange];
}>();

const UTC = { timeZone: "UTC" } as const;

/* 值有没有变：一段日期每次都是新数组，要按内容比 */
const keyOf = (value: CalendarValue) =>
  value === null ? "" : typeof value === "string" ? value : value.join("/");

const titleId = useId();
const gridRef = ref<HTMLElement | null>(null);

/* “今天”只在初始化时读一次本机时间，避免跨午夜时页面自己跳 */
const fallbackToday = localToday();
const currentDay = computed(() => props.today ?? fallbackToday);

const [value, setValue] = useControllableState<CalendarValue>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => {
    emit("update:modelValue", next); // 交给父组件的 v-model
    if (next !== null) emit("change", next); // 清空没有“一次选择”可言
  },
});

/* 一段的两头；选一天时两头是同一天 */
const committed = computed<DateRange | null>(() => {
  const current = value.value;
  if (current === null) return null;
  return typeof current === "string" ? [current, current] : current;
});

/* 选一段时：起始日定了、结束日还没定 */
const anchor = ref<string | null>(null);
/* 指针停在哪一天（预览用）；键盘的位置在 focused 里 */
const hovered = ref<string | null>(null);

/* 键盘停在哪一天：整个网格只有它能被 Tab 停到 */
const focused = ref(clampDate(committed.value?.[0] ?? currentDay.value, props.min, props.max));

const [month, setMonth] = useControllableState<string>({
  value: () => props.month,
  defaultValue: props.defaultMonth ?? monthOf(focused.value),
  onChange: (next) => emit("update:month", next),
});

/* 从外面换了值（受控）：月历跟过去。自己选出来的不算，刚点的那天已经在眼前了 */
const lastKey = ref(keyOf(value.value));

watch(
  () => keyOf(value.value),
  (next) => {
    if (next === lastKey.value) return;
    lastKey.value = next;
    anchor.value = null;
    const start = committed.value?.[0] ?? null;
    if (start === null) return;
    focused.value = start;
    // 还是同一个月就不重复通知：参考的受控钩子对等值直接短路
    const nextMonth = monthOf(start);
    if (nextMonth !== month.value) setMonth(nextMonth);
  },
);

/* 键盘移动之后要把焦点交给新的那一格；鼠标翻月不抢焦点 */
let pendingFocus = false;

watch(
  [focused, month],
  async () => {
    if (!pendingFocus) return;
    pendingFocus = false;
    await nextTick();
    gridRef.value
      ?.querySelector<HTMLElement>(`[data-date="${focused.value}"]`)
      ?.focus();
  },
  { flush: "post" },
);

/*
 * 翻月：新的一个月从翻的那一侧来。行是按日期当 key 的，相邻月份重叠的那几行是
 * 同一批元素（焦点靠这个留得住），所以在日期那一块上标方向，撤了再标就重播。
 */
const turned = { month: month.value, until: 0, length: 0 };

/*
 * 方向属性要在新月份的 DOM 落地后、绘制前写好。参考用 useLayoutEffect。
 * Vue 的 post 队列（flush:"post" 的 watcher、onUpdated）都在补丁之后、同一个
 * 微任务里跑完，两者相位相同；挂在 onUpdated 上是为了让这段跟着组件自己的
 * DOM 更新走，不再依赖一个额外 watcher 在同批后置回调里的先后顺序。
 */
onUpdated(() => {
  const next = month.value;
  if (turned.month === next) return;
  const forward = next > turned.month;
  turned.month = next;
  const grid = gridRef.value;
  if (!grid) return;

  const now = performance.now();
  delete grid.dataset.turn;
  // 上一次的还没播完又翻了（按住 PageDown、连点翻月钮）：这一次不播，直接换
  if (now < turned.until) {
    turned.until = now + turned.length;
    return;
  }
  // 先让上一次的撤干净：同一个方向连着翻，标记没变也要重播
  void grid.offsetWidth;
  grid.dataset.turn = forward ? "next" : "previous";
  // 多久算“还没播完”：问刚起的这一个动画，不另抄一份时长
  const running =
    typeof grid.getAnimations === "function"
      ? grid.getAnimations()[0]
      : undefined;
  turned.length = Number(running?.effect?.getComputedTiming().endTime ?? 0);
  turned.until = now + turned.length;
});

const weeks = computed(() => monthGrid(month.value, props.weekStartsOn));
const weekdayRow = computed(() => weeks.value[0] ?? []);

const formats = computed(() => ({
  title: new Intl.DateTimeFormat(props.locale, {
    ...UTC,
    year: "numeric",
    month: "long",
  }),
  weekdayShort: new Intl.DateTimeFormat(props.locale, {
    ...UTC,
    weekday: "narrow",
  }),
  weekdayLong: new Intl.DateTimeFormat(props.locale, { ...UTC, weekday: "long" }),
  day: new Intl.DateTimeFormat(props.locale, { ...UTC, dateStyle: "full" }),
}));

const monthTitle = computed(() =>
  formats.value.title.format(toDateObject(`${month.value}-01`)),
);

const dayName = (date: string) => formats.value.day.format(toDateObject(date));

const unavailable = (date: string) =>
  (props.min !== undefined && date < props.min) ||
  (props.max !== undefined && date > props.max) ||
  (props.isDateDisabled?.(date) ?? false);

/** 键盘把焦点挪到哪一天；`null` 是这个键不归月历管。 */
function moveFocus(key: string, from: string, shift: boolean): string | null {
  switch (key) {
    case "ArrowLeft": return addDays(from, -1);
    case "ArrowRight": return addDays(from, 1);
    case "ArrowUp": return addDays(from, -7);
    case "ArrowDown": return addDays(from, 7);
    case "Home": return startOfWeek(from, props.weekStartsOn);
    case "End": return addDays(startOfWeek(from, props.weekStartsOn), 6);
    case "PageUp": return addMonths(from, shift ? -12 : -1);
    case "PageDown": return addMonths(from, shift ? 12 : 1);
    default: return null;
  }
}

function focusDate(date: string) {
  const next = clampDate(date, props.min, props.max);
  pendingFocus = true;
  focused.value = next;
  if (monthOf(next) !== month.value) setMonth(monthOf(next));
}

function commit(next: string | DateRange) {
  lastKey.value = keyOf(next); // 自己选的不算“外面换值”
  // 参考的受控钩子用 Object.is 短路：单日再点同一天不算新选择；
  // 范围每次都是 orderDates 生成的新数组，即使内容相同也要通知（DateRangePicker 靠 change 关面板）
  if (typeof next === "string" && next === value.value) return;
  setValue(next);
}

function select(date: string) {
  if (unavailable(date)) return;
  focused.value = date;
  if (monthOf(date) !== month.value) setMonth(monthOf(date));
  if (!props.range) {
    commit(date);
  } else if (anchor.value === null) {
    anchor.value = date;
  } else {
    const pair = orderDates(anchor.value, date);
    anchor.value = null;
    commit(pair);
  }
}

function turn(months: number) {
  setMonth(addMonthsToMonth(month.value, months));
  // 停靠点跟到新的月份里同一天（没有那一天就落在月末），否则 Tab 进不来
  focused.value = clampDate(addMonths(focused.value, months), props.min, props.max);
}

function onGridKeydown(event: KeyboardEvent) {
  // 起始日定了之后按 Esc：取消这一次，回到原来的那一段
  if (event.key === "Escape" && anchor.value !== null) {
    anchor.value = null;
    return;
  }
  const next = moveFocus(event.key, focused.value, event.shiftKey);
  if (next === null) return;
  event.preventDefault();
  hovered.value = null;
  focusDate(next);
}

const firstOfMonth = computed(() => `${month.value}-01`);
const previousDisabled = computed(
  () => props.min !== undefined && addDays(firstOfMonth.value, -1) < props.min,
);
const nextDisabled = computed(
  () => props.max !== undefined && addMonths(firstOfMonth.value, 1) > props.max,
);

/* 停靠点不在眼前这个月（鼠标翻了月）时，借给这个月的第一天 */
const tabStop = computed(() =>
  weeks.value.flat().includes(focused.value) ? focused.value : firstOfMonth.value,
);

/* 现在画的是哪一段：起始日定了就只画它（原来那一段先让开），预览到指针或键盘所在的那天 */
const shown = computed<DateRange | null>(() =>
  anchor.value !== null ? [anchor.value, anchor.value] : committed.value,
);
const preview = computed<DateRange | null>(() =>
  anchor.value !== null ? orderDates(anchor.value, hovered.value ?? focused.value) : null,
);

function isStart(date: string) {
  return shown.value !== null && date === shown.value[0];
}
function isEnd(date: string) {
  return shown.value !== null && date === shown.value[1];
}
function isBetween(date: string) {
  return shown.value !== null && date > shown.value[0] && date < shown.value[1];
}
function isPreviewing(date: string) {
  const band = preview.value;
  return band !== null && !isStart(date) && !isEnd(date) && date >= band[0] && date <= band[1];
}

const dayAriaLabel = (date: string) => {
  const range = props.range;
  return [
    dayName(date),
    range && isStart(date) && props.startLabel,
    range && isEnd(date) && props.endLabel,
  ]
    .filter(Boolean)
    .join("，");
};

const anchorNote = computed(() => {
  if (anchor.value === null) return "";
  // 读屏下一步做什么；看得见的人有实心起始日和跟着走的浅带
  return `${dayName(anchor.value)}，${props.startLabel}。${props.pendingLabel}`;
});
</script>

<template>
  <div
    class="ef-calendar"
    :data-month="month"
    :data-range="range ? '' : undefined"
    :data-pending="anchor !== null ? '' : undefined"
  >
    <div class="ef-calendar__head">
      <button
        type="button"
        :aria-label="previousLabel"
        :disabled="previousDisabled"
        class="ef-calendar__nav"
        data-variant="plain"
        data-size="sm"
        @click="turn(-1)"
      >
        <ChevronLeft />
      </button>
      <div :id="titleId" aria-live="polite" class="ef-calendar__title">
        {{ monthTitle }}
      </div>
      <button
        type="button"
        :aria-label="nextLabel"
        :disabled="nextDisabled"
        class="ef-calendar__nav"
        data-variant="plain"
        data-size="sm"
        @click="turn(1)"
      >
        <ChevronRight />
      </button>
    </div>

    <table
      role="grid"
      :aria-labelledby="titleId"
      :aria-multiselectable="range || undefined"
      class="ef-calendar__table"
    >
      <thead>
        <tr>
          <th
            v-for="date in weekdayRow"
            :key="date"
            scope="col"
            :abbr="formats.weekdayLong.format(toDateObject(date))"
            class="ef-calendar__weekday"
          >
            {{ formats.weekdayShort.format(toDateObject(date)) }}
          </th>
        </tr>
      </thead>
      <tbody
        ref="gridRef"
        class="ef-calendar__body"
        @pointerleave="hovered = null"
        @keydown="onGridKeydown"
      >
        <tr v-for="week in weeks" :key="week[0]">
          <td
            v-for="date in week"
            :key="date"
            role="gridcell"
            :aria-selected="isStart(date) || isEnd(date) || isBetween(date)"
            class="ef-calendar__cell"
          >
            <button
              type="button"
              :data-date="date"
              :data-today="date === currentDay ? '' : undefined"
              :data-outside="monthOf(date) !== month ? '' : undefined"
              :data-range-start="range && isStart(date) ? '' : undefined"
              :data-range-end="range && isEnd(date) ? '' : undefined"
              :data-in-range="isBetween(date) ? '' : undefined"
              :data-preview="isPreviewing(date) ? '' : undefined"
              :tabindex="date === tabStop ? 0 : -1"
              :aria-label="dayAriaLabel(date)"
              :aria-current="date === currentDay ? 'date' : undefined"
              :aria-disabled="unavailable(date) || undefined"
              class="ef-calendar__day"
              :class="{
                'is-endpoint': isStart(date) || isEnd(date),
                'is-between': isBetween(date),
                'is-preview': isPreviewing(date),
                'is-outside': monthOf(date) !== month,
                'is-disabled': unavailable(date),
                'is-today': date === currentDay,
              }"
              @click="select(date)"
              @focus="focused = date"
              @pointerenter="range ? (hovered = date) : undefined"
            >
              {{ dateParts(date).day }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 起始日定了之后告诉读屏下一步做什么；看得见的人有实心起始日和跟着走的浅带 -->
    <div v-if="range" aria-live="polite" class="ef-calendar__status">
      {{ anchorNote }}
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-calendar {
  display: inline-flex;
  flex-direction: column;
  gap: 0.25rem;
  color: var(--ef-ink);
}

.ef-calendar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.ef-calendar__title {
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* 翻月钮：和 IconButton 的 plain / sm 同一套画法；这里直接画，
   因为按钮必须有 aria-label，不能靠外层包一个没有名字的图标钮。
   data-variant / data-size 是参考 IconButton 的公开钩子，宿主按它们做覆盖时要能选中 */
.ef-calendar__nav {
  position: relative;
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: var(--ef-radius-sm);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /* 32px 小于触屏最小点击区，用伪元素向外补到 40px */
  &::after {
    content: "";
    position: absolute;
    inset: -0.25rem;
  }

  :deep(svg) {
    width: 1rem;
    height: 1rem;
  }

  &:hover:not(:disabled) {
    background: var(--ef-surface-muted);
    color: var(--ef-ink);
  }
  &:active:not(:disabled) {
    background: var(--ef-line);
  }
  &:disabled {
    color: var(--ef-ink-disabled);
    cursor: not-allowed;
  }

  @media (forced-colors: active) {
    border: 1px solid ButtonText;

    /* 禁用的翻月钮跟可用态区分开：和 IconButton 的禁用态一样用系统灰字色 */
    &:disabled {
      border-color: GrayText;
    }
    /* 32px 的点击区加上 1px 的线后从里沿起算，多补 1px 才还是 40px */
    &::after {
      inset: -5px;
    }
  }
}

.ef-calendar__table {
  border-collapse: separate;
  border-spacing: 0;
}

.ef-calendar__weekday {
  width: 2.5rem;
  height: 2rem;
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  font-weight: 400;
  color: var(--ef-ink-tertiary);
  /* 重置把 th 的 UA 居中改成了继承；这里恢复表头居中，和日期列对齐 */
  text-align: center;
}

.ef-calendar__cell {
  padding: 0;
}

/* 每一格都是 40px 的正方形；焦点环画在格子里面，滚到边缘也不会被裁 */
.ef-calendar__day {
  position: relative;
  display: flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ef-ink);
  font-family: var(--ef-font-tech);
  line-height: 1.4;
  font-size: var(--ef-text-sm);
  font-variant-numeric: tabular-nums;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: -2px;
  }

  &:not(.is-disabled):hover {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  }
}

/* 一段的中间是连着的浅带；还没定结束日时是更浅的预览 */
.ef-calendar__day.is-between {
  background: color-mix(in srgb, var(--ef-ink) 10%, transparent);
}
.ef-calendar__day.is-between:not(.is-disabled):hover {
  background: color-mix(in srgb, var(--ef-ink) 15%, transparent);
}
.ef-calendar__day.is-preview {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-calendar__day.is-outside {
  color: var(--ef-ink-tertiary);
}

.ef-calendar__day.is-disabled {
  color: var(--ef-ink-disabled);
  text-decoration: line-through;
  cursor: not-allowed;
}

/*
 * 端点优先于 disabled：参考的端点分支不挂删除线和禁止光标，只保留实心选中块。
 * 受控值本来落在不可选日、或选完后 min/max 收紧时，数字不该被划掉。
 * 字色和底色继续由后面的 .is-endpoint 给（包括强制色的 HighlightText），
 * 这里只关掉 disabled 的文字装饰。读屏仍按 aria-disabled 播报不可选。
 */
.ef-calendar__day.is-endpoint.is-disabled {
  text-decoration: none;
  cursor: default;
}

/* 两端是实心的块：焦点环换成反转块上的强调色，普通的焦点色在亮色下和块撞色 */
.ef-calendar__day.is-endpoint {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font-weight: 700;

  &:focus-visible {
    outline-color: var(--ef-accent-ink-inverse);
  }
  &:not(.is-disabled):hover {
    background: var(--ef-surface-inverse);
  }
}

/* 今天：数字下面一条短线，不只是换个字色 */
.ef-calendar__day.is-today::after {
  content: "";
  position: absolute;
  bottom: 0.375rem;
  left: 50%;
  width: 0.75rem;
  height: 2px;
  translate: -50% 0;
  background: var(--ef-accent-ink);
}
.ef-calendar__day.is-today.is-endpoint::after {
  background: var(--ef-accent-ink-inverse);
}

.ef-calendar__status {
  @include sr-only;
}

/* 翻月：从翻的那一侧来 8px 并淡入。方向标在 data-turn 上，见脚本 */
@keyframes ef-calendar-shift-in {
  from {
    opacity: 0;
    translate: var(--shift-x, 0) 0;
  }
}

.ef-calendar__body[data-turn] {
  animation: ef-calendar-shift-in var(--ef-duration-base) var(--ef-ease-exit) both;
}
.ef-calendar__body[data-turn="next"] {
  --shift-x: 0.5rem;
}
.ef-calendar__body[data-turn="previous"] {
  --shift-x: -0.5rem;
}

/*
 * 高对比模式：底色被系统换掉，实心块改用系统的“选中”色，并且不让系统再改这一格；
 * 中间那一段没有浅带了，换成上下两条“选中”色的线。
 */
@media (forced-colors: active) {
  .ef-calendar__day.is-endpoint {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;

    &:focus-visible {
      outline-color: HighlightText;
      outline-offset: -4px;
    }
  }
  .ef-calendar__day.is-between {
    border-block: 2px solid Highlight;
  }
  .ef-calendar__day.is-today::after {
    background: CanvasText;
  }
  .ef-calendar__day.is-today.is-endpoint::after {
    background: HighlightText;
  }
}
</style>
