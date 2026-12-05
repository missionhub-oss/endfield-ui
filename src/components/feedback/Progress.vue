<script lang="ts">
/* 公开类型：尺寸只有细条与标准条两档。 */
export type ProgressSize = "sm" | "md";
</script>

<script setup lang="ts">
/*
 * 进度：灰轨 + 黄填充。表示“完成了多少”，不表示“数量有多少”。
 *
 * 用法：
 *   <Progress :value="64" show-value aria-label="同步进度" />
 *   <Progress :segments="6" :value="3" show-value aria-label="步骤" />
 *   <Progress aria-label="正在连接" />              不传 value 就是不确定进度
 *   <Progress :value="96" :max="128" show-value :format-value="(v, m) => `${v} / ${m}`" />
 *   <Progress :value="96" :max="128" show-value>
 *     <template #value="{ value, max }"><b>{{ value }}</b> / {{ max }}</template>
 *   </Progress>
 *
 * class / style 给最外层；其余属性（aria-label 等）落到带 role="progressbar" 的轨道上。
 * 不确定进度不伪造百分比：色块往返，读屏没有 aria-valuenow。
 */
import { computed, useAttrs } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 当前值。不传就是不确定进度：一段色块在轨道上往返。 */
    value?: number;
    /** 最大值，默认 100；分段进度下默认等于段数。 */
    max?: number;
    /** 步骤数明确时把轨道切成等长的小段，value 是已完成的段数。 */
    segments?: number;
    /** 4px 细条或 8px 标准条。 */
    size?: ProgressSize;
    /** 在右侧显示数值：百分比，分段时是 `3 / 6`。 */
    showValue?: boolean;
    /** 自定义数值的写法；返回 null 表示不显示数值列。要带颜色、图标时用 #value 插槽。 */
    formatValue?: (value: number, max: number) => string | null;
    /** 入场时从左侧充填一次。 */
    animate?: boolean;
  }>(),
  { size: "md", showValue: false, animate: false },
);

defineSlots<{
  /** 替换右侧数值：单位、分数、图标可以各自排版。参数是当前值和最大值。 */
  value?: (props: { value: number; max: number }) => unknown;
}>();

const attrs = useAttrs();

/*
 * 原生自定义元素的生产构建会丢掉 props 的 Number 类型，max="128" 到组件里
 * 是字符串：formatValue 拿到字符串会没法调用数字方法，aria-valuemax 也会
 * 变成 "128"。统一经这里收成数字；空串/非数字按“没传”处理。
 */
function toNumber(input: unknown): number | undefined {
  if (typeof input === "number") return Number.isFinite(input) ? input : undefined;
  if (typeof input === "string" && input.trim() !== "") {
    const parsed = Number(input);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/*
 * Vue CE 的 _setAttr 会先 camelize 再透传，原生页面里的 data-testid /
 * aria-describedby 到这里变成 dataTestid / ariaDescribedby，直接 v-bind
 * 会落成错误的属性名。这两族键还原成 kebab：camelize 可逆，HTML 属性名
 * 本来就不区分大小写，Vue 入口传来的已经是 kebab，正则不会命中。
 */
function kebabDataAria(key: string): string {
  if (!/^(?:data|aria)[A-Z]/.test(key)) return key;
  return key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/* 轨道只接 aria-*、role 这类语义属性；class / style 留给外层 */
const trackAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    normalized[kebabDataAria(key)] = value;
  }
  return normalized;
});

/* 段数先收成整数：原生属性可能是 "6"，Array.from 的长度也要数字 */
const segmentCount = computed(() => {
  const count = Math.floor(toNumber(props.segments) ?? 0);
  return count > 0 ? count : 0; // 段数大于 0 才切段
});
const segmented = computed(() => segmentCount.value > 0);
const total = computed(() => toNumber(props.max) ?? (segmented.value ? segmentCount.value : 100)); // 分段时总数就是段数
/* 没传 value 才是不确定；传了但转不成数字（如空串）按 0 处理，和参考的夹值一致 */
const indeterminate = computed(() => props.value === undefined);
const current = computed(() =>
  indeterminate.value ? 0 : Math.min(Math.max(toNumber(props.value) ?? 0, 0), total.value),
); // 夹在 0 与 max 之间
const ratio = computed(() => (total.value > 0 ? current.value / total.value : 0)); // 分母为 0 时按空处理
const doneEdges = computed(() => Math.round(ratio.value * segmentCount.value)); // 已完成的段数，四舍五入
const segmentList = computed(() => Array.from({ length: segmentCount.value }, (_, index) => index));

/* 数值文字：自定义写法优先，其次分段计数，最后百分比 */
const text = computed(() => {
  if (props.formatValue) return props.formatValue(current.value, total.value);
  if (segmented.value) return `${current.value} / ${total.value}`;
  return `${Math.round(ratio.value * 100)}%`;
});
</script>

<template>
  <div
    :class="[$attrs.class, 'ef-progress', `ef-progress--${size}`]"
    :style="$attrs.style"
    :data-size="size"
  >
    <div
      role="progressbar"
      :aria-valuemin="0"
      :aria-valuemax="total"
      :aria-valuenow="indeterminate ? undefined : current"
      :aria-valuetext="segmented && !indeterminate ? `${current} / ${total}` : undefined"
      v-bind="trackAttrs"
      :class="['ef-progress__track', { 'ef-progress__track--segmented': segmented }]"
    >
      <!-- 分段：已完成的段实心，其余各段留灰底 -->
      <span v-if="segmented" class="ef-progress__segments">
        <span
          v-for="index in segmentList"
          :key="index"
          :data-done="index < doneEdges ? '' : undefined"
          :class="['ef-progress__segment', index < doneEdges ? 'is-done' : 'is-pending']"
        />
      </span>

      <!--
        不确定与确定共用同一个节点：从不确定的 40% 色块切到确定值时，
        节点不重建，宽度才能按 300ms 过渡（参考实现同样复用同一个 span）。
        值为 0 时仍不渲染填充。
      -->
      <span
        v-else-if="indeterminate || ratio > 0"
        class="ef-progress__fill"
        :class="{
          'ef-progress__fill--indeterminate': indeterminate,
          'ef-progress__fill--determinate': !indeterminate,
          'is-animated': animate && !indeterminate,
        }"
        :style="indeterminate ? undefined : { width: `${ratio * 100}%` }"
      />
    </div>

    <!--
      留出 100% 的宽度：几条并排时数值位数不同，轨道也能对齐。
      formatValue 返回 null 表示这次不要数值：参考不渲染数值列，
      所以连 4ch 的列和 12px 的 gap 一起收掉；#value 插槽存在时仍以插槽为准。
    -->
    <span
      v-if="showValue && !indeterminate && (text !== null || $slots.value)"
      class="ef-progress__value"
    >
      <slot name="value" :value="current" :max="total">{{ text }}</slot>
    </span>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--ef-ink);
}

.ef-progress__track {
  position: relative;
  min-width: 0;
  flex: 1;
  background: var(--ef-line);
}

.ef-progress--sm .ef-progress__track { height: 0.25rem; }
.ef-progress--md .ef-progress__track { height: 0.5rem; }

/* 分段时轨道本身不画底色，底色在每一段上 */
.ef-progress__track--segmented { background: transparent; }

.ef-progress__segments {
  display: flex;
  height: 100%;
  gap: 0.25rem;
}

.ef-progress__segment { flex: 1; }
.ef-progress__segment.is-done { background: var(--ef-action); }
.ef-progress__segment.is-pending { background: var(--ef-line); }

/* 填充是纯色，不描边：亮色界面上再围一圈墨线显得重 */
.ef-progress__fill {
  position: absolute;
  inset-block: 0;
  left: 0;
  background: var(--ef-action);
}

/* 确定值之间的更新走 300ms；不确定态不参与宽度过渡，切回时不会缩着滑 */
.ef-progress__fill--determinate {
  transition: width var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-progress__fill--indeterminate {
  width: 40%;
  animation: ef-indeterminate 1.2s linear infinite alternate;
}

/* 入场：从左边展开一次 */
.ef-progress__fill.is-animated {
  transform-origin: left;
  animation: ef-fill var(--ef-duration-slower) var(--ef-ease-exit) both;
}

.ef-progress__value {
  min-width: 4ch;
  flex-shrink: 0;
  text-align: right;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-weight: 700;
  line-height: 1;
  @include tabular;
}

/* 减少动态效果：不确定进度停在正中，不会被看成“进度 40%” */
@media (prefers-reduced-motion: reduce) {
  .ef-progress__fill--indeterminate {
    animation: none;
    translate: 75% 0;
  }
}

/*
 * 高对比模式：底色都被系统换掉，轨道和填充会一起消失。
 * 轨道留一圈 1px 的线（空心），填充用系统的“选中”色（实心）——空心对实心。
 */
@media (forced-colors: active) {
  .ef-progress__track:not(.ef-progress__track--segmented) {
    background: none;
    outline: 1px solid CanvasText;
    outline-offset: -1px;
  }

  .ef-progress__segment.is-pending {
    background: none;
    outline: 1px solid CanvasText;
    outline-offset: -1px;
  }

  .ef-progress__segment.is-done,
  .ef-progress__fill { background: Highlight; }

  .ef-progress__value { color: CanvasText; }
}
</style>
