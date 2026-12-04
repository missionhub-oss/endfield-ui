<script lang="ts">
import type { HTMLAttributes } from "vue";

/* 两档尺寸：sm 20px 高，md 28px 高。 */
export type CountdownSize = "sm" | "md";
/* 充裕、紧迫、已结束。 */
export type CountdownState = "ample" | "urgent" | "expired";

/*
 * 业务 prop 单独成一层，原生 span 属性放在被忽略的基类型里：
 * 编译后只有业务 prop 会生成运行时声明，title、aria-* 等仍走 attrs 透传。
 */
export interface CountdownOwnProps {
  /** 截止时间：Date、时间戳或能被 new Date() 解析的字符串。 */
  to: Date | number | string;
  /** 剩余时间不多于这个毫秒数时进入紧迫态，默认 24 小时。 */
  urgentWithin?: number;
  /** 到期后显示的文字；富内容用 `expired` 插槽。 */
  expiredLabel?: string | null;
  /** 超过一天时“天”的写法，如 `3天 04:12:09`。 */
  dayUnit?: string;
  /** 给读屏的静态截止时间。默认是“截止 + 本地格式的日期时间”；富内容用 `deadline` 插槽。 */
  deadlineLabel?: string | null;
  size?: CountdownSize;
}

export interface CountdownAttrs extends HTMLAttributes {
  /** 原生 data-* 属性透传到根节点。 */
  [key: `data-${string}`]: unknown;
}

export interface CountdownProps
  extends CountdownOwnProps,
    /* @vue-ignore */ CountdownAttrs {}
</script>

<script setup lang="ts">
/*
 * 倒计时：充裕时是绿色胶囊，紧迫时变红并多一个 `!`。
 *
 * 用法：
 *   <Countdown :to="deadline" />                         默认 24 小时内算紧迫
 *   <Countdown :to="deadline" urgent-within="3600000" /> 1 小时内算紧迫
 *   <Countdown :to="deadline" day-unit="d" expired-label="已截止" @expire="..." />
 *   <Countdown :to="deadline" size="sm" />
 *   <Countdown :to="deadline">
 *     <template #expired><strong>已归档</strong></template>
 *     <template #deadline>UTC 交付窗口前有效</template>
 *   </Countdown>
 *
 * 不会每秒播报——读屏拿到的是静态的截止时间，走到这里时才读当前剩余。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = withDefaults(defineProps<CountdownProps>(), {
  urgentWithin: 86_400_000,
  expiredLabel: "已结束",
  dayUnit: "天",
  size: "md",
});

const emit = defineEmits<{
  /** 到期的那一刻调用一次；挂载时就已过期则不调用。 */
  expire: [];
}>();

defineSlots<{
  /** 替换到期文字：可放图标、强调标记或组合节点。 */
  expired?: () => unknown;
  /** 替换读屏的静态截止说明。 */
  deadline?: () => unknown;
}>();

const target = computed(() => new Date(props.to).getTime());
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;

function stopTimer() {
  if (timer !== undefined) {
    clearInterval(timer);
    timer = undefined;
  }
}

/*
 * 每秒走一格；到点就停表。
 * 只在挂载后或截止时间变化时启动：SSR 的 setup 里没有 window，服务端不跑秒表。
 */
function startTimer() {
  if (typeof window === "undefined") return;
  const deadline = target.value;
  now.value = Date.now();
  stopTimer();
  if (!(deadline > Date.now())) return;
  timer = setInterval(() => {
    const current = Date.now();
    now.value = current;
    if (current >= deadline) stopTimer();
  }, 1000);
}

onMounted(startTimer);
watch(target, startTimer);
onBeforeUnmount(stopTimer);

const valid = computed(() => !Number.isNaN(target.value));
const remaining = computed(() =>
  valid.value ? Math.max(0, target.value - now.value) : 0,
);

const state = computed<CountdownState>(() => {
  if (remaining.value === 0) return "expired";
  if (remaining.value <= props.urgentWithin) return "urgent";
  return "ample";
});

/* 到期时通知一次；挂载时就过期的不算 */
let previousState: CountdownState | null = null;
watch(
  state,
  (next) => {
    if (next === "expired" && previousState !== null && previousState !== "expired") {
      emit("expire");
    }
    previousState = next;
  },
  { immediate: true },
);

const pad = (value: number) => String(value).padStart(2, "0");

/* 超过一天时带天数；不到一天只给 时:分:秒 */
const display = computed(() => {
  const seconds = Math.ceil(remaining.value / 1000);
  const days = Math.floor(seconds / 86_400);
  const clock = [
    Math.floor((seconds % 86_400) / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60,
  ]
    .map(pad)
    .join(":");
  return days > 0 ? `${days}${props.dayUnit} ${clock}` : clock;
});

const iso = computed(() => new Date(target.value).toISOString());
const localDeadline = computed(() => new Date(target.value).toLocaleString());
</script>

<template>
  <span
    :data-state="state"
    :class="['ef-countdown', `ef-countdown--${size}`]"
  >
    <span v-if="state === 'urgent'" aria-hidden="true">!</span>

    <!-- 本地时间在服务端和浏览器里可能不同，这两处不做水合校验；Vue 用 data-allow-mismatch 等价于 suppressHydrationWarning -->
    <span
      role="timer"
      aria-live="off"
      data-allow-mismatch="text"
    >
      <slot v-if="state === 'expired'" name="expired">{{ expiredLabel }}</slot>
      <template v-else>{{ display }}</template>
    </span>

    <span
      v-if="valid"
      class="ef-countdown__deadline"
      data-allow-mismatch="text"
    >
      <slot name="deadline">
        <!-- null 也回退到默认截止说明，和参考的 `deadlineLabel ?? ...` 一致 -->
        <template v-if="deadlineLabel != null">{{ deadlineLabel }}</template>
        <template v-else>
          截止
          <time :datetime="iso">{{ localDeadline }}</time>
        </template>
      </slot>
    </span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-countdown {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  /* 胶囊是设计规范的例外：倒计时够小，圆角把它和状态文字绑成一颗 */
  border-radius: 9999px;
  font-family: var(--ef-font-tech);
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  @include tabular;
}

.ef-countdown--sm {
  height: 1.25rem;
  gap: 0.25rem;
  padding-inline: 0.5rem;
  font-size: var(--ef-text-xs);
}

.ef-countdown--md {
  height: 1.75rem;
  gap: 0.375rem;
  padding-inline: 0.75rem;
  font-size: var(--ef-text-sm);
}

/*
 * 状态色用文字档的语义令牌作底、ink-inverse 作字：两个主题下都 ≥ 4.5:1。
 * 角色色里的 alert 红作底时，墨字白字都不够。
 */
.ef-countdown[data-state="ample"] {
  background: var(--ef-success);
  color: var(--ef-ink-inverse);
}

.ef-countdown[data-state="urgent"] {
  background: var(--ef-danger);
  color: var(--ef-ink-inverse);
}

.ef-countdown[data-state="expired"] {
  background: var(--ef-surface-muted);
  color: var(--ef-ink-secondary);
}

.ef-countdown__deadline { @include sr-only; }

@media (forced-colors: active) {
  .ef-countdown {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
  }

  .ef-countdown[data-state="urgent"] {
    border-width: 2px;
    font-weight: 700;
  }
}
</style>
