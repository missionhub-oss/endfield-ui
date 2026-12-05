<script lang="ts">
/*
 * Stepper 的公开类型。
 *
 * 自有 props 单独成层给 defineProps 读，运行时才会生成 props 声明；
 * 公开类型再并上原生 <input> 属性面，方便 TSX / h() 和二次封装。
 */
import type { InputHTMLAttributes } from "vue";

/** 32 / 40 / 56px 高，和输入框同三档。 */
export type StepperSize = "sm" | "md" | "lg";

/* 组件接管了这些原生属性，类型里去掉，避免两套语义打架。 */
type StepperNativeProps = Omit<
  InputHTMLAttributes,
  | "type"
  | "size"
  | "value"
  | "defaultValue"
  | "min"
  | "max"
  | "step"
  | "onChange"
  | "readonly"
> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

export interface StepperOwnProps {
  /** 受控的当前值。 */
  modelValue?: number;
  /** 非受控时的初始值，缺省取 min，没有 min 则为 0。 */
  defaultValue?: number;
  min?: number;
  max?: number;
  /** 每一步的增量，默认 1；可以是小数。 */
  step?: number;
  size?: StepperSize;
  /** 错误态：数字下方出现一条红线。放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
  /** 两端按钮的可访问名称。 */
  decrementLabel?: string;
  incrementLabel?: string;
  /**
   * 里面 <input> 的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部 input 用这个 prop 命名。
   */
  inputId?: string;
  disabled?: boolean;
  required?: boolean;
  /** 只读；参考同名写法。 */
  readOnly?: boolean;
  /** 原生 HTML 的小写写法；与 readOnly 等价。 */
  readonly?: boolean;
  name?: string;
}

/** 公开类型：自有 props + 原生 input 属性。 */
export type StepperProps = StepperOwnProps & StepperNativeProps;
</script>

<script setup lang="ts">
/*
 * 步进器：− 钮 + 数字 + + 钮，三段紧贴。数字可以直接输入，
 * 也可以用 ↑ ↓（一步）、PageUp / PageDown（十步）、Home / End（上下限）。
 *
 * 用法：
 *   <Stepper v-model="count" :min="1" :max="99" aria-label="数量" />
 *   <Field label="浓度" help="每一步 0.1，范围 0 – 2。">
 *     <Stepper v-model="dose" :step="0.1" :min="0" :max="2" />
 *   </Field>
 *   <Stepper v-model="qty" size="lg" read-only />
 *
 * class 给外框，其余属性（含 style）与 v-model 给中间的 <input>。
 * readOnly 与原生小写 readonly 等价；原生自定义元素上内部 input 用 inputId 命名。
 * 组件实例通过 expose 暴露内部 input，方便 focus / select / setSelectionRange。
 */
import { computed, onBeforeUnmount, ref, useAttrs } from "vue";
import { Minus } from "../../icons/Minus";
import { Plus } from "../../icons/Plus";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldControl } from "../../composables/useField";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<StepperOwnProps>(), {
  step: 1,
  size: "md",
  decrementLabel: "减少",
  incrementLabel: "增加",
  /* 两个只读写法都不设默认：默认值会把参考的 readOnly 当成没传 */
  readOnly: undefined,
  readonly: undefined,
  disabled: undefined,
  required: undefined,
  invalid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: number];
  valueChange: [value: number];
}>();

const attrs = useAttrs();

/* isCE 只在原生自定义元素里为 true；宿主上的 id 属于宿主，不能复制给内部 input */
const isCustomElement = useIsCustomElement();

/*
 * 普通 Vue 用法里 id 落到内部 input（和参考一致）；自定义元素上 id 是宿主自己的，
 * 复制给内部 input 会出现重复 id，所以那边只认 inputId。
 */
const nativeId = computed(() => {
  if (isCustomElement) return undefined;
  return typeof attrs.id === "string" ? attrs.id : undefined;
});

/* readOnly 对齐参考，readonly 是原生 HTML 写法；两个都认，任一为真即只读 */
const isReadOnly = computed(() => Boolean(props.readOnly || props.readonly));

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，挂载后切换 disabled / invalid / required
 * 或换 aria-describedby 才会跟着变。
 */
const control = useFieldControl({
  get id() {
    return props.inputId ?? nativeId.value;
  },
  get disabled() {
    return props.disabled;
  },
  get required() {
    return props.required;
  },
  get invalid() {
    return props.invalid;
  },
  get describedBy() {
    return attrs["aria-describedby"] as string | undefined;
  },
});

/* 只把 class 留给外框；id / aria-describedby 已单独接管，避免重复绑定 */
const inputAttrs = computed(() => {
  const {
    class: _class,
    id: _id,
    "aria-describedby": _describedBy,
    ...rest
  } = attrs;
  return rest;
});

/** 按住多久开始连续加减，以及之后每一步的间隔 */
const HOLD_DELAY = 400;
const HOLD_INTERVAL = 80;

function decimalsOf(value: number) {
  const text = String(value);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

/* 小数步长会带出 0.1 + 0.2 这样的浮点尾数，统一按步长的小数位数取整；
   运行中改 step / min / max 时跟着重算，精度和 inputmode 不会停在旧值上 */
const precision = computed(() =>
  Math.max(
    decimalsOf(props.step),
    decimalsOf(props.min ?? 0),
    decimalsOf(props.max ?? 0),
  ),
);

function normalize(next: number) {
  const clamped = Math.min(
    Math.max(next, props.min ?? -Infinity),
    props.max ?? Infinity,
  );
  return Number(clamped.toFixed(precision.value));
}

const [value, setValue] = useControllableState<number>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? normalize(0),
  onChange: (next) => {
    emit("update:modelValue", next);
    emit("valueChange", next);
  },
});

/* 输入到一半的文字：不为 null 时输入框显示它，失焦或回车时才变成数值 */
const draft = ref<string | null>(null);
const displayValue = computed(() => draft.value ?? String(value.value));

/* 内部 input 暴露给父组件，补齐参考里 ref 直通 input 的命令式能力 */
const inputRef = ref<HTMLInputElement | null>(null);
defineExpose({ input: inputRef });

const atMin = computed(() => props.min !== undefined && value.value <= props.min);
const atMax = computed(() => props.max !== undefined && value.value >= props.max);
const locked = computed(() => control.disabled.value || isReadOnly.value);

/** 加减一段；值真的变了才返回 true，按住连续加减靠它在到头时停表 */
function stepBy(delta: number) {
  const raw = draft.value;
  const typed = raw === null || raw.trim() === "" ? NaN : Number(raw);
  const base = Number.isFinite(typed) ? typed : value.value;
  const next = normalize(base + delta);
  draft.value = null;
  if (next === value.value) return false;
  setValue(next);
  return true;
}

function commitDraft() {
  const raw = draft.value;
  if (raw === null) return;
  draft.value = null;
  const typed = raw.trim() === "" ? NaN : Number(raw);
  // 清空或只敲了一个负号：还原成原来的值
  if (!Number.isFinite(typed)) return;
  const next = normalize(typed);
  if (next !== value.value) setValue(next);
}

/* 按住按钮连续加减：400ms 后开始，每 80ms 一步；到头或松手就停 */
let delayTimer: number | undefined;
let repeatTimer: number | undefined;

function release() {
  window.clearTimeout(delayTimer);
  window.clearInterval(repeatTimer);
  delayTimer = undefined;
  repeatTimer = undefined;
}

function press(event: PointerEvent, delta: number) {
  // 只认主键；触屏和笔没有 button 的区分
  if (event.button > 0) return;
  release();
  if (!stepBy(delta)) return;
  delayTimer = window.setTimeout(() => {
    repeatTimer = window.setInterval(() => {
      if (!stepBy(delta)) release();
    }, HOLD_INTERVAL);
  }, HOLD_DELAY);
}

/* 指针按下时已经走过一步；click 只留给键盘和读屏（它们触发的 click 没有次数） */
function click(event: MouseEvent, delta: number) {
  if (event.detail === 0) stepBy(delta);
}

function onChange(event: Event) {
  const raw = (event.target as HTMLInputElement).value;
  // 只收数字、负号和小数点，其余按键不进输入框
  if (/^-?\d*\.?\d*$/.test(raw)) {
    draft.value = raw;
  } else {
    (event.target as HTMLInputElement).value = displayValue.value;
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || locked.value) return;

  switch (event.key) {
    case "ArrowUp":
      stepBy(props.step);
      break;
    case "ArrowDown":
      stepBy(-props.step);
      break;
    case "PageUp":
      stepBy(props.step * 10);
      break;
    case "PageDown":
      stepBy(-props.step * 10);
      break;
    case "Home":
      if (props.min === undefined) return;
      draft.value = null;
      if (value.value !== props.min) setValue(props.min);
      break;
    case "End":
      if (props.max === undefined) return;
      draft.value = null;
      if (value.value !== props.max) setValue(props.max);
      break;
    case "Enter":
      // 不拦回车：所在的表单照常提交，只是先把输入到一半的数落定
      commitDraft();
      return;
    default:
      return;
  }
  event.preventDefault();
}

function onBlur() {
  commitDraft();
}

onBeforeUnmount(release);
</script>

<template>
  <div
    :class="[
      'ef-stepper',
      `ef-stepper--${size}`,
      {
        'is-invalid': control.invalid.value,
        'is-disabled': control.disabled.value,
        'is-readonly': isReadOnly,
      },
      $attrs.class,
    ]"
    :data-size="size"
    :data-invalid="control.invalid.value ? '' : undefined"
  >
    <button
      type="button"
      class="ef-stepper__button"
      :tabindex="-1"
      :aria-label="decrementLabel"
      :disabled="locked || atMin"
      @pointerdown="press($event, -step)"
      @pointerup="release"
      @pointerleave="release"
      @pointercancel="release"
      @click="click($event, -step)"
    >
      <Minus :size="size === 'sm' ? 14 : size === 'lg' ? 20 : 16" />
    </button>

    <input
      ref="inputRef"
      v-bind="inputAttrs"
      :id="control.id.value"
      type="text"
      role="spinbutton"
      class="ef-stepper__field"
      :class="{ 'is-invalid': control.invalid.value && !control.disabled.value }"
      :inputmode="precision > 0 ? 'decimal' : 'numeric'"
      autocomplete="off"
      :name="name"
      :value="displayValue"
      :disabled="control.disabled.value"
      :required="control.required.value"
      :readonly="isReadOnly"
      :aria-valuenow="value"
      :aria-valuemin="min"
      :aria-valuemax="max"
      :aria-invalid="control.invalid.value || undefined"
      :aria-describedby="control.describedBy.value"
      @input="onChange"
      @keydown="onKeyDown"
      @blur="onBlur"
    />

    <button
      type="button"
      class="ef-stepper__button"
      :tabindex="-1"
      :aria-label="incrementLabel"
      :disabled="locked || atMax"
      @pointerdown="press($event, step)"
      @pointerup="release"
      @pointerleave="release"
      @pointercancel="release"
      @click="click($event, step)"
    >
      <Plus :size="size === 'sm' ? 14 : size === 'lg' ? 20 : 16" />
    </button>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 三段紧贴。根布局与尺寸放进 :where()，特异性归 0：
   使用方一个 .flex / .h-12 / .text-lg 就能像参考的 tailwind-merge 一样盖掉内建值。 */
:where(.ef-stepper) {
  display: inline-flex;
  align-items: stretch;
}
/* 焦点环留在常规特异性：使用方的布局类不该把可访问性标记盖掉 */
.ef-stepper {
  @include focus-ring-within;
}
/* 高度、按钮宽、数字格宽一起换；行高跟参考的 text-sm / text-base / text-lg 档位一致 */
:where(.ef-stepper--sm) {
  --ef-stepper-button: 2rem;
  --ef-stepper-field: 3rem;
  height: 2rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
}
:where(.ef-stepper--md) {
  --ef-stepper-button: 2.5rem;
  --ef-stepper-field: 3.5rem;
  height: 2.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
}
:where(.ef-stepper--lg) {
  --ef-stepper-button: 3.5rem;
  --ef-stepper-field: 5rem;
  height: 3.5rem;
  font-size: var(--ef-text-lg);
  line-height: 1.2;
}

/* 两端的加减钮：平时是深色控件块，到头或禁用换成灰色块 */
.ef-stepper__button {
  display: flex;
  width: var(--ef-stepper-button);
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  background: var(--ef-control);
  color: var(--ef-on-control);
  user-select: none;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-stepper__button:hover:not(:disabled) {
  background: var(--ef-control-hover);
}
.ef-stepper__button:active:not(:disabled) {
  background: var(--ef-control-pressed);
}
.ef-stepper__button:disabled {
  cursor: not-allowed;
  background: var(--ef-disabled);
  color: var(--ef-on-disabled);
}

/* 数字格：上下各留 2px 透明边，给错误态的红线占位 */
.ef-stepper__field {
  width: var(--ef-stepper-field);
  min-width: 0;
  flex: 1;
  border: 0;
  border-block: 2px solid transparent;
  background: var(--ef-surface-sunken);
  padding: 0;
  font-family: var(--ef-font-tech);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: center;
  color: var(--ef-ink);
  outline: 0;
}
.ef-stepper__field.is-invalid {
  border-bottom-color: var(--ef-danger);
}
.ef-stepper__field:disabled {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

@media (forced-colors: active) {
  /* 高对比模式下底都没了：补线，三格连起来 */
  .ef-stepper__button {
    border: 1px solid ButtonText;
  }
  .ef-stepper__button:disabled {
    border-color: GrayText;
  }
  .ef-stepper__field {
    border-block: 1px solid ButtonText;
  }
  .ef-stepper__field:disabled {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
