<script lang="ts">
/** 32 / 40px 高。 */
export type SliderSize = "sm" | "md";

/** 轨道下面的一条刻度：短线 + 可选标注；只是标注，不改变步长。 */
export type SliderMark = {
  value: number;
  /** 刻度下面的标注；不传就只有一条短线。 */
  label?: string;
};

type SliderCommonProps = {
  /** 下限，默认 0。 */
  min?: number;
  /** 上限，默认 100。 */
  max?: number;
  /** 一步走多少，默认 1。 */
  step?: number;
  /** PageUp / PageDown、Shift + 方向键一次走多少，默认 10。 */
  largeStep?: number;
  /** 整个控件占 32 / 40px 高，默认 md。 */
  size?: SliderSize;
  /** 在右侧显示当前值。 */
  showValue?: boolean;
  /** 数值怎么写：Intl.NumberFormat 的选项（百分比、单位、小数位）。 */
  format?: Intl.NumberFormatOptions;
  /** 轨道下面的刻度。 */
  marks?: readonly SliderMark[];
  /** 表单字段名：值随表单提交。 */
  name?: string;
  disabled?: boolean;
  /** 不在 Field 里时必须给；模板里写 aria-label。 */
  ariaLabel?: string;
  ariaDescribedby?: string;
};

export type SliderSingleProps = SliderCommonProps & {
  /** 单个值。 */
  modelValue?: number;
  defaultValue?: number;
  thumbLabels?: never;
  minStepsBetweenValues?: never;
};

export type SliderRangeProps = SliderCommonProps & {
  /** 两个数就是范围滑块。 */
  modelValue?: readonly [number, number];
  defaultValue?: readonly [number, number];
  /** 两个滑块各自的名称，默认 “最小值”“最大值”。 */
  thumbLabels?: readonly [string, string];
  /** 两个滑块之间至少隔几步，默认 0。 */
  minStepsBetweenValues?: number;
};

export type SliderProps = SliderCommonProps & {
  modelValue?: number | readonly [number, number];
  defaultValue?: number | readonly [number, number];
  thumbLabels?: readonly [string, string];
  minStepsBetweenValues?: number;
};
</script>

<script setup lang="ts">
/*
 * 滑块：在一个范围里拖着选一个数。要的是确切的数时用 Stepper。
 *
 * 用法：
 *   <Slider v-model="volume" aria-label="音量" show-value />
 *   <Slider v-model="range" aria-label="载重范围" :min="0" :max="120" :step="5" show-value />
 *   <Slider v-model="minutes" aria-label="巡检间隔" :max="60" :step="15" :marks="marks" />
 *   <Field label="界面缩放" help="只影响这台设备。">
 *     <Slider v-model="scale" :min="0.8" :max="1.4" :step="0.05" :format="{ style: 'percent' }" show-value />
 *   </Field>
 *
 * 拖动、键盘、双滑块都由 reka-ui 的 SliderRoot 管；这里只负责外观与
 * 单值/区间的 API。每个滑块都要有名称：放进 Field，或者自己传 aria-label。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext, useFieldControl } from "../../composables/useField";

const props = withDefaults(defineProps<SliderProps>(), {
  min: 0,
  max: 100,
  step: 1,
  largeStep: 10,
  size: "md",
  showValue: false,
  disabled: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: number | [number, number]];
  valueChange: [value: number | [number, number]];
  valueCommitted: [value: number | [number, number]];
}>();

const fieldRef = useFieldContext();
const field = computed(() => fieldRef?.value);
const control = useFieldControl({
  disabled: props.disabled,
  describedBy: props.ariaDescribedby,
});

/* 形状在挂载时定下：传两个数就是区间；之后不再在单值与区间之间切换 */
const isRange = Array.isArray(props.modelValue ?? props.defaultValue);

const fallbackRange: readonly [number, number] = [props.min, props.max];
const startValues: number[] = isRange
  ? [
      ...((props.defaultValue as readonly [number, number] | undefined) ??
        fallbackRange),
    ]
  : [(props.defaultValue as number | undefined) ?? props.min];

const controlledValues = computed<number[] | undefined>(() => {
  const next = props.modelValue;
  if (next === undefined) return undefined;
  return Array.isArray(next) ? [...next] : [next];
});

/* 单值对外仍是 number，区间对外是 [number, number] */
function toOutput(next: number[]): number | [number, number] {
  if (!isRange) return next[0] ?? props.min;
  return [next[0] ?? props.min, next[1] ?? props.max];
}

const [values, setValues] = useControllableState<number[]>({
  value: () => controlledValues.value,
  defaultValue: startValues,
  onChange: (next) => {
    const output = toOutput(next);
    emit("update:modelValue", output);
    emit("valueChange", output);
  },
});

function onUpdate(next: number[] | undefined) {
  if (!next || next.length === 0) return;
  setValues([...next]);
}

function onCommit(next: number[]) {
  emit("valueCommitted", toOutput(next));
}

const disabled = computed(() => control.disabled.value);
const ariaLabel = computed(() => props.ariaLabel);
const labelledBy = computed(() =>
  ariaLabel.value ? undefined : field.value?.labelId,
);
const describedBy = computed(() => control.describedBy.value);

const thumbLabels = computed<readonly [string, string]>(
  () => props.thumbLabels ?? ["最小值", "最大值"],
);
const thumbIndexes = isRange ? [0, 1] : [0];

/* ------------------------------------------------------------------ */
/* 数值格式与刻度                                                      */
/* ------------------------------------------------------------------ */

const formatter = computed(() => new Intl.NumberFormat(undefined, props.format));

const valueText = computed(() =>
  values.value.map((value) => formatter.value.format(value)).join(" – "),
);

/* 数值区按最宽的那个值留宽：拖动时轨道不跟着伸缩 */
const valueWidth = computed(() => {
  const widest = Math.max(
    formatter.value.format(props.min).length,
    formatter.value.format(props.max).length,
  );
  return `${isRange ? widest * 2 + 3 : widest}ch`;
});

/*
 * 轨道两端各缩进半个滑块（6px）：滑块到头时它的外缘正好和别的字段对齐。
 * 刻度按同样的算法落位，才对得上滑块的中心。
 */
const THUMB_HALF = 6;

function markLeft(value: number) {
  const ratio =
    props.max === props.min ? 0 : (value - props.min) / (props.max - props.min);
  // 与 6px + (100% - 12px) × ratio 等价，写成加减法让旧浏览器也能解析
  return `calc(${THUMB_HALF}px + ${ratio * 100}% - ${ratio * THUMB_HALF * 2}px)`;
}

function markAlign(value: number) {
  if (value <= props.min) return "is-start";
  if (value >= props.max) return "is-end";
  return "is-middle";
}

/* ------------------------------------------------------------------ */
/* 拖动状态：给滑块和走过的一段关掉过渡，并在滑块上亮一条细线           */
/* ------------------------------------------------------------------ */

const dragging = ref(false);

function stopDragging() {
  dragging.value = false;
}

onMounted(() => {
  window.addEventListener("pointerup", stopDragging);
  window.addEventListener("pointercancel", stopDragging);
});
onBeforeUnmount(() => {
  window.removeEventListener("pointerup", stopDragging);
  window.removeEventListener("pointercancel", stopDragging);
});

/* ------------------------------------------------------------------ */
/* 自定义大步长：reka 固定按十步，只有 largeStep 不是 10 × step 时接管   */
/* ------------------------------------------------------------------ */

function decimalsOf(value: number) {
  const text = String(value);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

const decimalCount = Math.max(
  decimalsOf(props.step),
  decimalsOf(props.min),
  decimalsOf(props.max),
);

function onThumbKeydown(event: KeyboardEvent, index: number) {
  // reka 的十步正好等于 largeStep 时让它自己处理
  if (props.largeStep === props.step * 10 || disabled.value) return;

  const isPage = event.key === "PageUp" || event.key === "PageDown";
  const isShiftArrow =
    event.shiftKey &&
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key);
  if (!isPage && !isShiftArrow) return;

  const direction =
    event.key === "ArrowDown" || event.key === "PageDown"
      ? -1
      : event.key === "ArrowLeft"
        ? -1
        : event.key === "ArrowRight"
          ? 1
          : 1;
  const isRtl =
    getComputedStyle(event.currentTarget as HTMLElement).direction === "rtl";

  // RTL 下左右方向反一下，和 reka 的默认行为一致
  const delta =
    (event.key === "ArrowRight" || event.key === "ArrowLeft") && isRtl
      ? -direction * props.largeStep
      : direction * props.largeStep;

  const next = [...values.value];
  const current = next[index];
  if (current === undefined) return;

  const gap = (props.minStepsBetweenValues ?? 0) * props.step;
  const lower =
    index === 0
      ? props.min
      : (next[index - 1] ?? props.min) + gap;
  const upper =
    index === next.length - 1
      ? props.max
      : (next[index + 1] ?? props.max) - gap;

  const moved = Number(
    Math.min(Math.max(current + delta, lower), upper).toFixed(decimalCount),
  );
  if (moved === current) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  // 拦下捕获阶段的事件，reka 就不会再按它自己的十步改一次
  event.preventDefault();
  event.stopPropagation();
  next[index] = moved;
  setValues(next);
  emit("valueCommitted", toOutput(next));
}
</script>

<template>
  <SliderRoot
    as="div"
    class="ef-slider"
    :class="{ 'is-disabled': disabled }"
    :data-size="size"
    :min="min"
    :max="max"
    :step="step"
    :model-value="values"
    :disabled="disabled"
    :min-steps-between-thumbs="minStepsBetweenValues"
    thumb-alignment="overflow"
    :role="isRange ? 'group' : undefined"
    :aria-label="isRange ? ariaLabel : undefined"
    :aria-labelledby="isRange ? labelledBy : undefined"
    @update:model-value="onUpdate"
    @value-commit="onCommit"
  >
    <div class="ef-slider__body">
      <div
        class="ef-slider__control"
        :class="`ef-slider__control--${size}`"
        @pointerdown="dragging = !disabled"
      >
        <SliderTrack class="ef-slider__track">
          <SliderRange
            class="ef-slider__range"
            :data-dragging="dragging ? '' : undefined"
          />
          <SliderThumb
            v-for="index in thumbIndexes"
            :key="index"
            class="ef-slider__thumb"
            :data-dragging="dragging ? '' : undefined"
            :aria-label="isRange ? thumbLabels[index] : ariaLabel"
            :aria-labelledby="isRange ? undefined : labelledBy"
            :aria-describedby="describedBy"
            :aria-valuetext="formatter.format(values[index] ?? props.min)"
            @keydown.capture="onThumbKeydown($event, index)"
          />
        </SliderTrack>
      </div>

      <div v-if="marks && marks.length > 0" class="ef-slider__marks" aria-hidden="true">
        <span
          v-for="mark in marks"
          :key="mark.value"
          class="ef-slider__mark"
          :class="markAlign(mark.value)"
          :style="{ left: markLeft(mark.value) }"
        >
          {{ mark.label }}
        </span>
      </div>
    </div>

    <output
      v-if="showValue"
      class="ef-slider__value"
      :class="`ef-slider__value--${size}`"
      :style="{ minWidth: valueWidth }"
    >
      {{ valueText }}
    </output>

    <template v-if="name">
      <input
        v-for="(value, index) in values"
        :key="`hidden-${index}`"
        type="hidden"
        :name="name"
        :value="value"
        :disabled="disabled"
      />
    </template>
  </SliderRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 轨道 + 右侧数值 */
.ef-slider {
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 0.75rem;
  color: var(--ef-ink);
}

.ef-slider__body {
  min-width: 0;
  flex: 1;
}

/* 轨道外面留 6px：滑块到两端时外缘和别的字段对齐 */
.ef-slider__control {
  display: flex;
  align-items: center;
  padding-inline: 0.375rem;
  user-select: none;
  touch-action: none;
}
.ef-slider__control--sm {
  height: 2rem;
}
.ef-slider__control--md {
  height: 2.5rem;
}
.ef-slider.is-disabled .ef-slider__control {
  cursor: not-allowed;
}

/* 轨道：4px 细线 */
.ef-slider__track {
  position: relative;
  display: block;
  width: 100%;
  height: 0.25rem;
  background: var(--ef-line);
}

/* 走过的一段：跟着滑块头走，范围滑块两头都会动 */
.ef-slider__range {
  position: absolute;
  top: 0;
  bottom: 0;
  background: var(--ef-ink);
  transition: left var(--ef-duration-fast) var(--ef-ease-standard),
    right var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-slider__range[data-dragging] {
  transition: none;
}
.ef-slider.is-disabled .ef-slider__range {
  background: var(--ef-ink-disabled);
}

/* 滑块头：12 × 20px 的竖块，外圈一圈页面色把它和轨道分开 */
.ef-slider__thumb {
  display: block;
  width: 0.75rem;
  height: 1.25rem;
  background: var(--ef-surface-inverse);
  box-shadow: 0 0 0 2px var(--ef-surface);
  cursor: grab;
  transition: left var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}
.ef-slider__thumb[data-dragging] {
  cursor: grabbing;
  transition: none;
}
.ef-slider__thumb:active {
  cursor: grabbing;
}

/* 触屏的点击区补到 40 × 40px */
.ef-slider__thumb::before {
  content: "";
  position: absolute;
  inset: -0.625rem -0.875rem;
}

/* 按住时正中亮一条强调色细线 */
.ef-slider__thumb::after {
  content: "";
  position: absolute;
  top: 0.25rem;
  bottom: 0.25rem;
  left: 50%;
  width: 2px;
  translate: -50% 0;
  background: var(--ef-accent-ink-inverse);
  opacity: 0;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-slider__thumb[data-dragging]::after {
  opacity: 1;
}

.ef-slider__thumb[data-disabled] {
  background: var(--ef-ink-disabled);
  cursor: not-allowed;
}

/* 刻度：短线 + 标注；两端朝里排，短线仍对着滑块中心 */
.ef-slider__marks {
  position: relative;
  height: 1.5rem;
  font-size: var(--ef-text-xs);
}
.ef-slider__mark {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  white-space: nowrap;
  color: var(--ef-ink-secondary);
}
.ef-slider__mark::before {
  content: "";
  display: block;
  width: 1px;
  height: 0.375rem;
  background: var(--ef-line-strong);
}
.ef-slider__mark.is-start {
  align-items: flex-start;
}
.ef-slider__mark.is-middle {
  translate: -50% 0;
  align-items: center;
}
.ef-slider__mark.is-end {
  translate: -100% 0;
  align-items: flex-end;
}

/* 数值：等宽数字，宽度按最宽的值预留 */
.ef-slider__value {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: flex-end;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}
.ef-slider__value--sm {
  height: 2rem;
}
.ef-slider__value--md {
  height: 2.5rem;
}
.ef-slider.is-disabled .ef-slider__value {
  color: var(--ef-ink-disabled);
}

/* 菱形方案：滑块换成一个 14px 的菱形，按住时中间亮一个小方块 */
:global([data-choice="diamond"] .ef-slider__thumb) {
  width: 0.875rem;
  height: 0.875rem;
  rotate: 45deg;
}
:global([data-choice="diamond"] .ef-slider__thumb::after) {
  inset: 0.25rem;
  left: 0.25rem;
  width: auto;
  translate: 0;
}

@media (forced-colors: active) {
  /* 底色都被系统换掉：轨道剩一圈空心线，走过的一段是实心条 */
  .ef-slider__track {
    outline: 1px solid ButtonText;
    outline-offset: -1px;
  }
  .ef-slider__track[data-disabled] {
    outline-color: GrayText;
  }
  .ef-slider__range {
    background: Highlight;
  }
  .ef-slider__range[data-disabled] {
    background: GrayText;
  }
  .ef-slider__thumb {
    background: ButtonText;
    box-shadow: none;
  }
  .ef-slider__thumb[data-disabled] {
    background: GrayText;
  }
  .ef-slider__mark::before {
    background: ButtonText;
  }
  .ef-slider__value {
    color: CanvasText;
  }
  .ef-slider.is-disabled .ef-slider__value {
    color: GrayText;
  }
}
</style>
