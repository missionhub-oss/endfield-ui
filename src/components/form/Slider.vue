<script lang="ts">
import type { FunctionalComponent, VNodeChild } from "vue";

/** 32 / 40px 高。 */
export type SliderSize = "sm" | "md";

/** 轨道下面的一条刻度：短线 + 可选标注；只是标注，不改变步长。 */
export type SliderMark = {
  value: number;
  /** 刻度下面的标注；不传就只有一条短线。 */
  label?: VNodeChild;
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
  /** 文字方向；不传时跟随最近的 dir 祖先（也认 CSS 的 direction）。 */
  dir?: "ltr" | "rtl";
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
 * 外观、单值/区间 API、指针和键盘由这里管；reka-ui 的 SliderRoot 提供
 * 拇指的语义与位置。每个滑块都要有名称：放进 Field，或者自己传 aria-label。
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
} from "vue";
import {
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";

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

/*
 * 直接在本地合并字段状态：useFieldControl 在 setup 时把 props 快照进闭包，
 * 运行期切 disabled / aria-describedby 不会更新。这里每次读当前 props。
 */
const disabled = computed(
  () => props.disabled ?? field.value?.disabled ?? false,
);
const describedBy = computed(() => {
  const list = [props.ariaDescribedby, field.value?.describedBy].filter(Boolean);
  return list.join(" ") || undefined;
});

/* 形状跟着当前值走：受控值从 number 换成 [number, number] 时也切换 */
const isRange = computed(() =>
  Array.isArray(props.modelValue ?? props.defaultValue),
);

function clampToRange(value: number) {
  return Math.min(props.max, Math.max(props.min, value));
}

const fallbackRange: readonly [number, number] = [props.min, props.max];
const startValues: number[] = (
  isRange.value
    ? [
        ...((props.defaultValue as readonly [number, number] | undefined) ??
          fallbackRange),
      ]
    : [(props.defaultValue as number | undefined) ?? props.min]
)
  .map(clampToRange)
  .sort((a, b) => a - b);

/* 受控值先夹到上下限再排好，拇指、数值和读屏看到的是同一个数 */
const controlledValues = computed<number[] | undefined>(() => {
  const next = props.modelValue;
  if (next === undefined) return undefined;
  return (Array.isArray(next) ? [...next] : [next])
    .map(clampToRange)
    .sort((a, b) => a - b);
});

/* 单值对外仍是 number，区间对外是 [number, number] */
function toOutput(next: number[]): number | [number, number] {
  if (!isRange.value) return next[0] ?? props.min;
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

/* 运行期改 min/max 也要先夹到当前范围；只影响显示，不额外 emit */
const displayValues = computed(() =>
  values.value.map(clampToRange).sort((a, b) => a - b),
);

const ariaLabel = computed(() => props.ariaLabel);
const labelledBy = computed(() =>
  ariaLabel.value ? undefined : field.value?.labelId,
);

const thumbLabels = computed<readonly [string, string]>(
  () => props.thumbLabels ?? ["最小值", "最大值"],
);
const thumbIndexes = computed(() => (isRange.value ? [0, 1] : [0]));

/* 数值输出用 for 指到拇指；id 每个实例独立 */
const sliderId = useId();
const thumbIds = computed(() =>
  thumbIndexes.value.map((index) => `${sliderId}-thumb-${index}`),
);

const rootEl = ref<HTMLElement | null>(null);
const controlEl = ref<HTMLElement | null>(null);
const trackEl = ref<HTMLElement | null>(null);

/*
 * 方向要和 reka 的定位用同一个值：reka 的 dir 默认 ltr，不传就会把拇指
 * 写死在 left；祖先 dir=rtl 时必须显式传下去，逻辑过渡和指针才一致。
 */
const detectedDirection = ref<"ltr" | "rtl" | null>(null);
const direction = computed<"ltr" | "rtl">(
  () => props.dir ?? detectedDirection.value ?? "ltr",
);

function detectDirection() {
  const element = trackEl.value ?? rootEl.value;
  if (!element || typeof getComputedStyle === "undefined") return;
  detectedDirection.value =
    getComputedStyle(element).direction === "rtl" ? "rtl" : "ltr";
}

/* -1 表示没有正在操作的拇指；初始不该有谁压在谁上面 */
const activeIndex = ref(-1);
/* 上一次操作的拇指：active 清掉后仍保持一层，和参考的 last used 一致 */
const lastUsedIndex = ref(-1);

/* ------------------------------------------------------------------ */
/* 数值格式与刻度                                                      */
/* ------------------------------------------------------------------ */

const formatter = computed(() => new Intl.NumberFormat(undefined, props.format));

const valueText = computed(() =>
  values.value.map((value) => formatter.value.format(value)).join(" – "),
);

/* 区间拇指要带 start / end 上下文；单值只有传了 format 才写，和参考一致 */
function thumbValueText(index: number) {
  const formatted = formatter.value.format(displayValues.value[index] ?? props.min);
  if (!isRange.value) return props.format ? formatted : undefined;
  return `${formatted} ${index === 0 ? "start" : "end"} range`;
}

/* 数值区按最宽的那个值留宽：拖动时轨道不跟着伸缩 */
const valueWidth = computed(() => {
  const widest = Math.max(
    formatter.value.format(props.min).length,
    formatter.value.format(props.max).length,
  );
  return `${isRange.value ? widest * 2 + 3 : widest}ch`;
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

/* 刻度用逻辑起点定位；两端标签的位移是物理方向，RTL 要翻过来 */
function markTranslate(value: number) {
  if (value <= props.min) return undefined;
  const flip = direction.value === "rtl";
  if (value >= props.max) return flip ? "100% 0" : "-100% 0";
  return flip ? "50% 0" : "-50% 0";
}

/* ------------------------------------------------------------------ */
/* 指针：轨道是唯一的坐标基准，抓住滑块时保留抓握偏移，区间不许穿过      */
/* ------------------------------------------------------------------ */

const dragging = ref(false);

type DragState = {
  pointerId: number;
  index: number;
  offset: number;
  startValue: number;
  /* 本次拖动是否真的改过值：拖回起点松手也要提交 */
  moved: boolean;
  /* 本地已经应用的值：受控时 props 要等父组件回写，提交不能读旧的 values */
  latest: number[];
};

let drag: DragState | null = null;

function isRtl() {
  return direction.value === "rtl";
}

/* 值 → 轨道上的 x；RTL 从右往左 */
function valueToX(value: number, rect: DOMRect) {
  const ratio =
    props.max === props.min
      ? 0
      : (value - props.min) / (props.max - props.min);
  const clamped = Math.min(1, Math.max(0, ratio));
  return isRtl()
    ? rect.right - clamped * rect.width
    : rect.left + clamped * rect.width;
}

/* 轨道上的 x → 值；先夹在 0..1，轨道两侧的留白就自然落在两端 */
function xToValue(clientX: number, rect: DOMRect) {
  const ratio = rect.width === 0 ? 0 : (clientX - rect.left) / rect.width;
  const directed = isRtl() ? 1 - ratio : ratio;
  const clamped = Math.min(1, Math.max(0, directed));
  return props.min + clamped * (props.max - props.min);
}

/* 指数写法（1e-7）拆成尾数和指数，精度才算得对 */
function decimalsOf(value: number) {
  if (!Number.isFinite(value)) return 0;
  const [mantissa = "", exponent] = String(value).split("e");
  const fraction = mantissa.indexOf(".");
  const digits = fraction === -1 ? 0 : mantissa.length - fraction - 1;
  const scale = exponent === undefined ? 0 : Number(exponent);
  return Math.max(0, digits - scale);
}

/* 跟着 props 走：运行时换 step / min / max 后，吸附精度也立刻换 */
const decimalCount = computed(() =>
  Math.max(
    decimalsOf(props.step),
    decimalsOf(props.min),
    decimalsOf(props.max),
  ),
);

function snapValue(value: number) {
  const snapped =
    Math.round((value - props.min) / props.step) * props.step + props.min;
  return Number(snapped.toFixed(decimalCount.value));
}

/* 相邻滑块 + minSteps 就是当前这个滑块能走的上下界 */
function boundsFor(index: number): [number, number] {
  const gap = (props.minStepsBetweenValues ?? 0) * props.step;
  const previous = displayValues.value[index - 1];
  const next = displayValues.value[index + 1];
  return [
    previous === undefined ? props.min : previous + gap,
    next === undefined ? props.max : next - gap,
  ];
}

/* 返回真正应用的值：受控时 values 还是旧 props，调用方必须用这个提交 */
function applyValue(index: number, raw: number, snap = true): number[] | null {
  const current = displayValues.value[index];
  if (current === undefined) return null;

  const [lower, upper] = boundsFor(index);
  // 间隔已经大过可用范围时不许动，避免把值推到另一头
  if (lower > upper) return null;

  // Home / End 直接到 min / max，不吸附到前一个步长点
  const wanted = snap ? snapValue(raw) : Number(raw.toFixed(decimalCount.value));
  const next = Math.min(Math.max(wanted, lower), upper);
  if (next === current) return null;

  const nextValues = [...displayValues.value];
  nextValues[index] = next;
  setValues(nextValues);
  return nextValues;
}

function focusThumb(index: number) {
  const thumbs = controlEl.value?.querySelectorAll<HTMLElement>(
    '[role="slider"]',
  );
  // 点轨道聚焦拇指时不要滚动页面，也不要画指针焦点环
  thumbs?.[index]?.focus({
    preventScroll: true,
    focusVisible: false,
  } as FocusOptions);
}

function closestIndex(clientX: number, rect: DOMRect) {
  const target = xToValue(clientX, rect);
  let closest = 0;
  let distance = Infinity;
  displayValues.value.forEach((value, index) => {
    const next = Math.abs(value - target);
    // 距离相同取后一个：等值区间点轨道右侧时，动的应该是上限
    if (next <= distance) {
      distance = next;
      closest = index;
    }
  });
  return closest;
}

function endDrag() {
  const currentDrag = drag;
  drag = null;
  dragging.value = false;
  if (!currentDrag) return;
  activeIndex.value = -1;

  const capture = controlEl.value;
  try {
    if (capture?.hasPointerCapture(currentDrag.pointerId)) {
      capture.releasePointerCapture(currentDrag.pointerId);
    }
  } catch {
    // 指针已经释放或环境不支持指针捕获
  }
  // 拖出去又拖回起点也算一次交互：参考按“本次是否改过值”提交
  if (currentDrag.moved) {
    emit("valueCommitted", toOutput(currentDrag.latest));
  }
}

function onPointerDown(event: PointerEvent) {
  if (disabled.value) return;
  // 只认主键和主指针；右键、第二根手指不要碰到滑轨
  if (event.button !== 0 || !event.isPrimary) {
    event.stopPropagation();
    return;
  }
  if (drag) {
    event.stopPropagation();
    return;
  }

  const rect = trackEl.value?.getBoundingClientRect();
  if (!rect || rect.width === 0) return;

  const target = event.target as HTMLElement | null;
  const thumb = target?.closest<HTMLElement>('[role="slider"]');
  let index: number;
  let onThumb = false;
  if (thumb && controlEl.value?.contains(thumb)) {
    onThumb = true;
    index = Number(thumb.dataset.index ?? 0);
    /*
     * 拇指顶在 max 时退到同值的更早一个：两个都到顶时，拖左要动下限，
     * 而不是让上限被自己的下界夹死。与参考的 pressedThumb 回退一致。
     */
    while (index > 0 && displayValues.value[index - 1] === props.max) index -= 1;
  } else {
    index = closestIndex(event.clientX, rect);
  }
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= displayValues.value.length
  ) {
    index = 0;
  }

  const startValue = displayValues.value[index] ?? props.min;
  // 抓住滑块边缘时记下指针和滑块中心的差，拖动中一直保留
  let offset = 0;
  if (onThumb) {
    const thumbRect = thumb?.getBoundingClientRect();
    offset =
      thumbRect && thumbRect.width > 0
        ? event.clientX - (thumbRect.left + thumbRect.width / 2)
        : event.clientX - valueToX(startValue, rect);
  }

  event.preventDefault();
  event.stopPropagation();
  activateThumb(index);
  focusThumb(index);
  dragging.value = true;
  drag = {
    pointerId: event.pointerId,
    index,
    offset,
    startValue,
    moved: false,
    latest: [...displayValues.value],
  };

  // 点轨道：滑块中心立刻跟到指针
  if (!onThumb) {
    const applied = applyValue(index, xToValue(event.clientX, rect));
    if (applied && drag) {
      drag.latest = applied;
      drag.moved = true;
    }
  }

  try {
    controlEl.value?.setPointerCapture(event.pointerId);
  } catch {
    // 合成事件没有可捕获的指针时继续用普通拖动
  }
}

function onPointerMove(event: PointerEvent) {
  const currentDrag = drag;
  if (!currentDrag || event.pointerId !== currentDrag.pointerId) return;
  if (disabled.value) {
    endDrag();
    return;
  }
  // 按键已经在窗口外松开、pointerup 丢了：别让滑块继续跟着悬停走
  if (event.buttons === 0) {
    endDrag();
    return;
  }
  const rect = trackEl.value?.getBoundingClientRect();
  if (!rect) return;

  event.preventDefault();
  event.stopPropagation();
  const applied = applyValue(
    currentDrag.index,
    xToValue(event.clientX - currentDrag.offset, rect),
  );
  if (applied) currentDrag.latest = applied;
}

function onPointerUp(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  event.stopPropagation();
  endDrag();
}

/* 捕获被系统拿走（切窗口、触摸被滚动接管）时收尾，等不到 pointerup */
function onLostPointerCapture(event: PointerEvent) {
  if (drag && event.pointerId === drag.pointerId) endDrag();
}

onMounted(() => {
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
});
onBeforeUnmount(() => {
  window.removeEventListener("pointerup", endDrag);
  window.removeEventListener("pointercancel", endDrag);
});

/* ------------------------------------------------------------------ */
/* 键盘：方向键 / Page / Home / End 都自己算，区间才停得住              */
/* ------------------------------------------------------------------ */

function onThumbBlur(index: number) {
  if (activeIndex.value === index) activeIndex.value = -1;
}

/* 当前操作的拇指压到最上层，并记住它；active 清掉后仍保留 last used 层级 */
function activateThumb(index: number) {
  activeIndex.value = index;
  lastUsedIndex.value = index;
}

/* 鼠标聚焦过的拇指再用键盘：浏览器可能不算 focus-visible，重聚焦一次补上焦点环 */
function restoreFocusVisible(target: EventTarget | null) {
  const thumb = target instanceof HTMLElement ? target : null;
  if (!thumb) return;
  let visible = true;
  try {
    visible = thumb.matches(":focus-visible");
  } catch {
    // 旧浏览器不认识 :focus-visible 时保持原焦点，不折腾
    return;
  }
  if (visible) return;
  thumb.blur();
  // focusVisible 还没进 TS 的 DOM 类型；支持的浏览器会显示焦点环，其他忽略
  thumb.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
}

function onThumbKeydown(event: KeyboardEvent, index: number) {
  if (disabled.value) return;
  const current = values.value[index];
  if (current === undefined) return;

  const rtl = isRtl();
  const amount = event.shiftKey ? props.largeStep : props.step;
  const previous = values.value[index - 1];
  const next = values.value[index + 1];
  const gap = (props.minStepsBetweenValues ?? 0) * props.step;

  let target: number;
  switch (event.key) {
    case "Home":
      target = previous === undefined ? props.min : previous + gap;
      break;
    case "End":
      target = next === undefined ? props.max : next - gap;
      break;
    case "PageUp":
      target = current + props.largeStep;
      break;
    case "PageDown":
      target = current - props.largeStep;
      break;
    case "ArrowUp":
      target = current + amount;
      break;
    case "ArrowDown":
      target = current - amount;
      break;
    case "ArrowRight":
      target = current + (rtl ? -amount : amount);
      break;
    case "ArrowLeft":
      target = current + (rtl ? amount : -amount);
      break;
    default:
      return;
  }

  // 拦在捕获阶段，reka 就不会再按自己的规则改一次
  event.preventDefault();
  event.stopPropagation();
  // 先把焦点环补上，再改值；失焦/聚焦会把 active 重置，所以顺序放在设 active 前
  restoreFocusVisible(event.currentTarget);
  activateThumb(index);
  const applied = applyValue(index, target);
  if (applied) {
    emit("valueCommitted", toOutput(applied));
  }
}

/* 动态禁用时把焦点从滑块上拿走，别让焦点环留在禁用的控件上 */
watch(disabled, (next) => {
  if (!next || typeof document === "undefined") return;
  activeIndex.value = -1;
  const active = document.activeElement;
  if (active instanceof HTMLElement && rootEl.value?.contains(active)) {
    active.blur();
  }
});

/* 刻度标注可以是任意节点：图标、上下标、强调片段 */
const MarkLabel: FunctionalComponent<{ content: VNodeChild }> = ({
  content,
}) => content;
</script>

<template>
  <div
    ref="rootEl"
    class="ef-slider"
    :class="{ 'is-disabled': disabled }"
    :data-size="size"
    role="group"
    :aria-label="isRange ? ariaLabel : undefined"
    :aria-labelledby="isRange ? labelledBy : undefined"
  >
    <div class="ef-slider__body">
      <div
        ref="controlEl"
        class="ef-slider__control"
        :class="`ef-slider__control--${size}`"
        @pointerdown.capture="onPointerDown"
        @pointermove.capture="onPointerMove"
        @pointerup.capture="onPointerUp"
        @pointercancel.capture="onPointerUp"
        @lostpointercapture="onLostPointerCapture"
      >
        <SliderRoot
          as="div"
          class="ef-slider__root"
          :dir="direction"
          :min="min"
          :max="max"
          :step="step"
          :model-value="values"
          :disabled="disabled"
          :min-steps-between-thumbs="minStepsBetweenValues"
          thumb-alignment="overflow"
          @update:model-value="onUpdate"
          @value-commit="onCommit"
        >
          <div ref="trackEl" class="ef-slider__track-frame">
            <SliderTrack class="ef-slider__track">
              <SliderRange
                class="ef-slider__range"
                :data-dragging="dragging ? '' : undefined"
              />
              <SliderThumb
                v-for="index in thumbIndexes"
                :key="index"
                class="ef-slider__thumb"
                :data-index="index"
                :data-dragging="dragging ? '' : undefined"
                :data-active="activeIndex === index ? '' : undefined"
                :data-last-used="lastUsedIndex === index ? '' : undefined"
                :id="thumbIds[index]"
                :aria-label="isRange ? thumbLabels[index] : ariaLabel"
                :aria-labelledby="isRange ? undefined : labelledBy"
                :aria-describedby="describedBy"
                :aria-valuetext="thumbValueText(index)"
                @focus="activateThumb(index)"
                @blur="onThumbBlur(index)"
                @keydown.capture="onThumbKeydown($event, index)"
              />
            </SliderTrack>
          </div>
        </SliderRoot>
      </div>

      <div v-if="marks && marks.length > 0" class="ef-slider__marks" aria-hidden="true">
        <span
          v-for="mark in marks"
          :key="mark.value"
          class="ef-slider__mark"
          :class="markAlign(mark.value)"
          :style="{ left: markLeft(mark.value) }"
        >
          <MarkLabel :content="mark.label" />
        </span>
      </div>
    </div>

    <output
      v-if="showValue"
      class="ef-slider__value"
      :class="`ef-slider__value--${size}`"
      :style="{ minWidth: valueWidth }"
      :for="thumbIds.join(' ')"
      aria-live="off"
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
  </div>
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

/* reka 的交互根只包轨道，坐标基准就不再是整行 */
.ef-slider__root {
  display: block;
  width: 100%;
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

/* 指针坐标只量轨道本身，不受两侧留白和右侧数值列影响 */
.ef-slider__track-frame {
  width: 100%;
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
  /* 逻辑属性：RTL 下 reka 写到 right，也照样有过渡 */
  transition: inset-inline-start var(--ef-duration-fast)
      var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}
/* 上次操作的拇指保持一层；active 清掉后它仍压在等值的另一个上面 */
.ef-slider__thumb[data-last-used] {
  z-index: 1;
}
/* 当前操作的拇指压在最上面 */
.ef-slider__thumb[data-active] {
  z-index: 2;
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
  /* 12px × 1.25 = 15px，短线 6 + gap 2 + 15 正好装进 24px */
  line-height: 1.25;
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
