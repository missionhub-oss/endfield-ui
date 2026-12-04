<script lang="ts">
/*
 * 排期：横向的时间轨图。条目从起始日的位置开始，长度就是持续时间。
 * 最小单位是天；放不下时在自己的容器里横向滚动。
 *
 * 用法：
 *   <Schedule label="十月排期" start="2026-10-01" end="2026-10-31" today="2026-10-09">
 *     <ScheduleTrack label="测绘">
 *       <ScheduleItem start="2026-10-03" end="2026-10-12" title="管廊北段测绘" />
 *     </ScheduleTrack>
 *   </Schedule>
 *
 * ScheduleTrack / ScheduleItem 必须在 Schedule 里面。
 */
import {
  inject,
  type ComputedRef,
  type HTMLAttributes,
  type InjectionKey,
} from "vue";

export type ScheduleContext = {
  start: string;
  /** 一共几天。 */
  days: number;
  /** 读屏听到的起止日期。 */
  describe: (start: string, end: string) => string;
};

export const SCHEDULE_KEY: InjectionKey<ComputedRef<ScheduleContext>> =
  Symbol("ef-schedule");

/** 在 Schedule 里取出列数与日期说法；单独使用子部件时报错。 */
export function useSchedule(part: string): ComputedRef<ScheduleContext> {
  const context = inject(SCHEDULE_KEY, null);
  if (!context) throw new Error(`${part} 要放在 Schedule 里面`);
  return context;
}

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type ScheduleOwnProps = {
  /** 这张排期的名称。横向能滚动时，滚动的那一块用它。 */
  label: string;
  /** 第一天，`YYYY-MM-DD`。 */
  start: string;
  /** 最后一天（包含）。 */
  end: string;
  /** 哪几天是日期锚。默认是第一天和范围内每个月的 1 号。 */
  anchors?: readonly string[];
  /** 今天：画一条竖线。不传就不画。 */
  today?: string;
  /** 一天至少多宽，像素。默认 32。容器够宽时各列平分多出来的宽度。 */
  dayWidth?: number;
  /** 读屏听到的日期按它写。默认 `zh-CN`。 */
  locale?: string;
  /** 读屏听到的起止日期怎么说。换了 locale 一般也要换它。 */
  describeRange?: (start: string, end: string) => string;
};

/*
 * 公开类型：连同原生 <div> 的属性一起接受，id、data-*、aria-*、事件都有补全。
 * aria-label 由组件根据是否横向溢出输出，所以从原生属性里去掉。
 */
type ScheduleNativeProps = Omit<HTMLAttributes, "aria-label"> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

export interface ScheduleProps
  extends ScheduleOwnProps,
    /* @vue-ignore */ ScheduleNativeProps {}
</script>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
} from "vue";
import Tag from "./Tag.vue";
import {
  dateParts,
  daysBetween,
  eachDay,
  toDateObject,
} from "../../lib/date";

const props = withDefaults(defineProps<ScheduleProps>(), {
  dayWidth: 32,
  locale: "zh-CN",
});

const scrollerRef = ref<HTMLElement | null>(null);
const overflowing = ref(false);

/* 横向是否真的能滚：只有这时候 scroll 容器才是一个能聚焦、有名称的区域 */
function measure() {
  const node = scrollerRef.value;
  if (!node) return;
  overflowing.value = node.scrollWidth > node.clientWidth + 1;
}

let observer: ResizeObserver | null = null;

onMounted(() => {
  measure();
  if (typeof ResizeObserver === "undefined") return;
  observer = new ResizeObserver(measure);
  const node = scrollerRef.value;
  if (!node) return;
  observer.observe(node);
  if (node.firstElementChild) observer.observe(node.firstElementChild);
});

onBeforeUnmount(() => observer?.disconnect());

/* 宽度变量先落到 DOM 上再量；post 让回调排在这次渲染之后 */
watch(
  () => [props.start, props.end, props.dayWidth],
  () => measure(),
  { flush: "post" },
);

const dates = computed(() => eachDay(props.start, props.end));
const days = computed(() => dates.value.length);

/* 默认锚点：第一天和每个月的 1 号 */
const anchors = computed(
  () =>
    new Set(
      props.anchors ??
        dates.value.filter(
          (date, position) => position === 0 || dateParts(date).day === 1,
        ),
    ),
);
const anchorList = computed(() => [...anchors.value]);

const context = computed<ScheduleContext>(() => {
  const day = new Intl.DateTimeFormat(props.locale, {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
  });
  const say = (date: string) => day.format(toDateObject(date));
  return {
    start: props.start,
    days: days.value,
    describe:
      props.describeRange ??
      ((from: string, to: string) =>
        from === to ? say(from) : `${say(from)}至${say(to)}`),
  };
});

provide(SCHEDULE_KEY, context);

/* 第几列：第一天是 1 */
const column = (date: string) => daysBetween(props.start, date) + 1;
const todayColumn = computed(() =>
  props.today !== undefined && props.today >= props.start && props.today <= props.end
    ? column(props.today)
    : null,
);

const anchorText = (date: string) => {
  const { month, day } = dateParts(date);
  return `${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
};

const isCovered = (position: number) =>
  position > 0 && anchors.value.has(dates.value[position - 1]!);

const rootStyle = computed<Record<string, string>>(() => ({
  "--schedule-days": String(days.value),
  "--schedule-day": `${props.dayWidth}px`,
}));
</script>

<template>
  <div
    ref="scrollerRef"
    class="ef-schedule"
    :data-overflowing="overflowing ? '' : undefined"
    :role="overflowing ? 'region' : undefined"
    :aria-label="overflowing ? label : undefined"
    :tabindex="overflowing ? 0 : undefined"
    :style="rootStyle"
  >
    <!-- 宽度写死成“竖轨 + 天数 × 每天的宽度”，比容器窄时撑满；不能跟着内容走 -->
    <div
      class="ef-schedule__inner"
      :role="overflowing ? undefined : 'group'"
      :aria-label="overflowing ? undefined : label"
    >
      <!-- 空档：没有条目的时段露出这层淡斜纹 -->
      <div class="ef-schedule__gap" aria-hidden="true" />

      <!-- 引线：从每个日期锚往下，画在条目后面 -->
      <div class="ef-schedule__guides" aria-hidden="true">
        <span
          v-for="date in anchorList"
          :key="date"
          class="ef-schedule__guide"
          :style="{ gridColumn: column(date) }"
        />
      </div>

      <!-- 时间轴 -->
      <div class="ef-schedule__axis" aria-hidden="true">
        <!-- 左上角：盖住滚过去的日号 -->
        <div class="ef-schedule__axis-rail" />
        <div class="ef-schedule__axis-days">
          <template v-for="(date, position) in dates" :key="date">
            <Tag
              v-if="anchors.has(date)"
              variant="inverse"
              size="sm"
              numeric
              marked
              :data-anchor="date"
              class="ef-schedule__anchor"
            >
              {{ anchorText(date) }}
            </Tag>
            <!-- 被前一个日期块压住的那一格不写日号 -->
            <span v-else class="ef-schedule__daynum">
              {{ isCovered(position) ? "" : dateParts(date).day }}
            </span>
          </template>
        </div>
      </div>

      <div class="ef-schedule__tracks">
        <slot />
      </div>

      <!-- 今天：一条竖线，画在条目上面。不用装饰层，因为“今天在哪”是信息 -->
      <div v-if="todayColumn !== null" class="ef-schedule__today" aria-hidden="true">
        <span
          data-today=""
          class="ef-schedule__today-line"
          :style="{ gridColumn: todayColumn }"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-schedule {
  --schedule-surface: var(--ef-surface);
  position: relative;
  isolation: isolate;
  overflow-x: auto;
  color: var(--ef-ink);
  @include focus-ring-inset;
}

.ef-schedule__inner {
  position: relative;
  width: calc(3rem + var(--schedule-days) * var(--schedule-day));
  min-width: 100%;
}

/* 一天一列：轴、引线、各条轨共用这一份列宽 */
.ef-schedule__guides,
.ef-schedule__axis-days,
.ef-schedule__today {
  display: grid;
  grid-template-columns: repeat(
    var(--schedule-days),
    minmax(var(--schedule-day), 1fr)
  );
}

.ef-schedule__gap {
  position: absolute;
  inset-block: 0;
  right: 0;
  left: 3rem;
  background: var(--ef-surface-sunken);
  pointer-events: none;
  user-select: none;
  @include hatch;
}

.ef-schedule__guides {
  position: absolute;
  inset-block: 0;
  right: 0;
  left: 3rem;
  pointer-events: none;
  user-select: none;
}

.ef-schedule__guide {
  grid-row: 1;
  border-left: 1px dashed var(--ef-line-strong);
}

.ef-schedule__axis {
  position: relative;
  display: flex;
}

.ef-schedule__axis-rail {
  position: sticky;
  left: 0;
  z-index: 3;
  width: 3rem;
  flex-shrink: 0;
  background: var(--schedule-surface);
}

.ef-schedule__axis-days {
  height: 2rem;
  flex: 1;
  align-items: center;
  background: var(--ef-surface-muted);
}

.ef-schedule__anchor {
  z-index: 1;
  justify-self: start;
}

.ef-schedule__daynum {
  text-align: center;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-tertiary);
}

.ef-schedule__tracks {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding-top: 0.25rem;
}

.ef-schedule__today {
  position: absolute;
  inset-block: 0;
  right: 0;
  left: 3rem;
  z-index: 2;
  pointer-events: none;
  user-select: none;
}

.ef-schedule__today-line {
  grid-row: 1;
  border-left: 2px solid var(--ef-accent-ink);
}

/* 引线和空档的斜纹是装饰，高对比模式下整个去掉；“今天”的线留着 */
@media (forced-colors: active) {
  .ef-schedule__gap,
  .ef-schedule__guides {
    display: none;
  }
  .ef-schedule__today-line {
    border-left-color: Highlight;
  }
}

@media print {
  .ef-schedule__gap,
  .ef-schedule__guides,
  .ef-schedule__today {
    display: none;
  }
}
</style>
