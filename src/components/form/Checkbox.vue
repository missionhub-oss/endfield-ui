<script lang="ts">
/*
 * 公开类型：组件自己的 props。
 * 运行时只注册这些；原生 <input> 属性不进 props，继续经 $attrs 落到里面的 <input>。
 * 含原生属性的完整写法见 ./src/types/props.ts 的 CheckboxProps。
 */
import type { InputHTMLAttributes } from "vue";

export type CheckboxOwnProps = {
  /** 半选：一组子项只选了一部分。显示为短横，读屏读作“部分选中”。 */
  indeterminate?: boolean;
  /** 错误态：描边变红。 */
  invalid?: boolean;
  /** v-model 的值；传了就是受控模式。 */
  modelValue?: boolean;
  /** 非受控初始值，等同原生 input 的 defaultChecked；表单 reset 会回到它。 */
  defaultChecked?: boolean;
  /**
   * 兼容旧写法与原生自定义元素：没传 v-model / defaultChecked 时作为初始勾选。
   * `<ef-checkbox checked>` 仍然可用；新代码请用 defaultChecked 或 v-model。
   */
  checked?: boolean;
  disabled?: boolean;
  /** 表单提交的值，默认 “on”。 */
  value?: string;
  /** 表单字段名。 */
  name?: string;
  /**
   * 里面 <input> 的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部 input 用这个 prop 命名。
   */
  inputId?: string;
};

/** 原生属性：data-* 不在 Vue 的 HTMLAttributes 里，单独补一个索引签名。 */
export type CheckboxNativeProps = Omit<InputHTMLAttributes, "type" | "size"> & {
  [key: `data-${string}`]: unknown;
};
</script>

<script setup lang="ts">
/*
 * 复选框。原生 <input type="checkbox">，用 v-model 绑定。
 *
 * 用法：
 *   <Checkbox v-model="agree">我已阅读条款</Checkbox>
 *   <Checkbox :model-value="some" @update:model-value="..." />
 *   <Checkbox default-checked>默认勾选（非受控）</Checkbox>
 *   <Checkbox indeterminate>全选</Checkbox>
 *   <Checkbox invalid>有错误的选项</Checkbox>
 *
 * class 给整行；style、其余属性、ref 和 v-model 都对着里面的 <input>。
 * 不传文字时必须自己给 aria-label。
 */
import { computed, nextTick, onMounted, ref, useAttrs, watch } from "vue";
import { Check } from "../../icons/Check";
import { Minus } from "../../icons/Minus";
import { useFieldContext, useFieldControl } from "../../composables/useField";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxOwnProps>(), {
  indeterminate: false,
  invalid: undefined,
  /* 保持 undefined：没传 v-model 时才能退回 defaultChecked / checked */
  modelValue: undefined,
  defaultChecked: undefined,
  checked: undefined,
  disabled: undefined,
});

const attrs = useAttrs();
const field = useFieldContext();
const isCustomElement = useIsCustomElement();
/* Field group 的说明和错误挂在 fieldset 上，组内选项不再各复制一份 */
const inGroup = computed(() => field?.value.group === true);
/*
 * 原生自定义元素会把多词属性折成驼峰：aria-label → ariaLabel，
 * aria-describedby → ariaDescribedby（Vue 的 camelize 只把连字符后一位大写一次）。
 */
const describedByAttr = computed(() => {
  const value = attrs["aria-describedby"] ?? attrs.ariaDescribedby;
  return typeof value === "string" ? value : undefined;
});

/*
 * 普通 Vue 用法里 id 落到内部 input（和参考一致）；自定义元素上 id 是宿主自己的，
 * 复制给内部 input 会出现重复 id，所以那边只认 inputId。
 */
const nativeId = computed(() => {
  if (isCustomElement) return undefined;
  return typeof attrs.id === "string" ? attrs.id : undefined;
});

/* 原生 aria-invalid="true" 也要能画出错误边，不能只认 invalid prop */
const ariaInvalidAttr = computed(
  () => attrs["aria-invalid"] ?? attrs.ariaInvalid,
);
const nativeInvalid = computed<boolean | undefined>(() => {
  const raw = ariaInvalidAttr.value;
  if (raw === "" || raw === "true" || raw === true) return true;
  if (raw === "false" || raw === false) return false;
  return undefined;
});

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，disabled / invalid / aria-describedby 等
 * 运行期再改才会跟着变，而不是停在 setup 时的快照。
 */
const control = useFieldControl({
  get id() {
    return props.inputId ?? nativeId.value;
  },
  get disabled() {
    return props.disabled;
  },
  get invalid() {
    const own = props.invalid ?? nativeInvalid.value;
    /* group 的错误由 fieldset 统一显示；组内选项不继承，避免整组一起变红 */
    if (inGroup.value) return own ?? false;
    return own;
  },
  get describedBy() {
    return describedByAttr.value;
  },
});

/* 组内只保留调用方直接写的描述；组说明已经挂在 fieldset 上 */
const inputDescribedBy = computed(() =>
  inGroup.value ? describedByAttr.value : control.describedBy.value,
);

const input = ref<HTMLInputElement>();

/* 自定义元素上的驼峰 aria 属性换回标准写法，否则会落成 ariaLabel 这种无效名 */
function inputAttrKey(key: string) {
  if (!/^aria[A-Z]/.test(key)) return key;
  /* ariaLabel → aria-label；只大写一次的词也照样拆开 */
  const rest = key
    .slice(4)
    .replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
    .replace(/^-/, "");
  return `aria-${rest}`;
}

/* class 给整行；id / aria-* 由模板显式绑定，不能再进 v-bind */
const inputAttrs = computed(() => {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "id") continue;
    if (key === "aria-describedby" || key === "ariaDescribedby") continue;
    if (key === "aria-invalid" || key === "ariaInvalid") continue;
    /* 自定义元素上的驼峰 aria 属性换回标准写法，否则会落成 ariaLabel 这种无效名 */
    result[inputAttrKey(key)] = value;
  }
  return result;
});

const emit = defineEmits<{
  "update:modelValue": [checked: boolean];
  checkedChange: [checked: boolean];
}>();

const half = ref(props.indeterminate);

watch(
  () => props.indeterminate,
  (next) => (half.value = next),
);

/* indeterminate 只能通过 DOM 属性设置，没有对应的 HTML 特性 */
onMounted(() => {
  if (input.value) input.value.indeterminate = half.value;
});
watch(half, (next) => {
  if (input.value) input.value.indeterminate = next;
});

const truthyChecked = (value: unknown) => value === true || value === "";
/* defaultChecked 优先；旧的 checked 只作为起点，不锁死后续点击 */
const defaultChecked = computed(() => props.defaultChecked ?? props.checked);
const fallback = ref(truthyChecked(defaultChecked.value));

watch(defaultChecked, (next) => {
  if (next !== undefined) fallback.value = truthyChecked(next);
});

const checked = computed(() =>
  props.modelValue === undefined
    ? fallback.value
    : props.modelValue === true,
);

/*
 * 三种选中写法分开绑定，避免 defaultChecked 把受控的 checked 冲掉：
 *   v-model    → checked，父级说了算；
 *   defaultChecked → 交给原生，表单 reset 能回到初值；
 *   旧的 checked → checked，点击后由 fallback 跟上。
 * 只在有值的键上绑定，undefined 不参与打到 DOM。
 */
const checkedAttrs = computed<{ checked?: boolean; defaultChecked?: boolean }>(
  () => {
    if (props.modelValue !== undefined) {
      return { checked: props.modelValue === true };
    }
    if (props.defaultChecked !== undefined) {
      return { defaultChecked: truthyChecked(props.defaultChecked) };
    }
    return { checked: fallback.value };
  },
);

/* 透传属性和选中状态合成一次绑定，模板里不能写两个无参数 v-bind */
const inputBindings = computed(() => ({
  ...inputAttrs.value,
  ...checkedAttrs.value,
}));

/* 父组件拿到的 ref 直接对着原生 input，可以 focus / 读写 checked */
defineExpose({
  input,
  focus: () => input.value?.focus(),
  blur: () => input.value?.blur(),
});

function onChange(event: Event) {
  const next = (event.target as HTMLInputElement).checked;
  fallback.value = next;
  half.value = false;
  emit("update:modelValue", next);
  emit("checkedChange", next);
  /*
   * 受控父级拒绝更新时，浏览器已经把 DOM 改掉了；下一拍按当前值拉回，
   * 界面和业务值才不会脱节（和 RadioGroup 的 syncRadios 同一思路）。
   */
  void nextTick(() => {
    if (input.value) input.value.checked = checked.value;
  });
}
</script>

<template>
  <label
    class="ef-checkbox"
    :class="[
      $attrs.class,
      { 'is-disabled': control.disabled.value, 'is-indeterminate': half },
    ]"
  >
    <span class="ef-checkbox__control">
      <input
        ref="input"
        v-bind="inputBindings"
        :id="control.id.value"
        type="checkbox"
        class="ef-checkbox__input"
        :disabled="control.disabled.value"
        :name="name"
        :value="value"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="inputDescribedBy"
        @change="onChange"
      />
      <Check class="ef-checkbox__mark ef-checkbox__check" :size="14" :stroke-width="3" />
      <Minus class="ef-checkbox__mark ef-checkbox__minus" :size="14" :stroke-width="3" />
    </span>
    <span class="ef-checkbox__label"><slot /></span>
  </label>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一整行：控件和文字，点击文字也算点击控件；高度不低于 40px */
.ef-checkbox {
  display: inline-flex;
  min-height: 2.5rem;
  align-items: flex-start;
  gap: 0.5rem;
  padding-block: 0.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
  color: var(--ef-ink);
}

/* 禁用来源不只看 prop：原生 <fieldset disabled> 包住时也要整行变灰 */
.ef-checkbox.is-disabled,
.ef-checkbox:has(.ef-checkbox__input:disabled) {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

/* 控件定位盒：固定 20px 宽，菱形缩到 14px 时仍和方格共用同一条对齐线 */
.ef-checkbox__control {
  position: relative;
  display: flex;
  width: 1.25rem;
  height: 1lh;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

/* 方格本体：未选是凹陷底 + 2px 描边；已选是反转块 */
.ef-checkbox__input {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  appearance: none;
  border: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  transition-property:
    color, background-color, border-color, outline-color, text-decoration-color,
    fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);
  @include focus-ring;
}

/* 悬停只加深“未选、未半选、没错误、没禁用”的描边；触屏没有真正的悬停 */
@media (hover: hover) {
  .ef-checkbox:not(.is-indeterminate):hover
    .ef-checkbox__input:not(:checked):not(:indeterminate):not(:disabled):not([aria-invalid="true"]) {
    border-color: var(--ef-ink-secondary);
  }
}

/* 已选 / 半选：反转块。特异性压平，后面的禁用与错误态才能按顺序覆盖 */
.ef-checkbox__input:checked,
.ef-checkbox__input:indeterminate,
.ef-checkbox:where(.is-indeterminate) .ef-checkbox__input {
  border-color: var(--ef-surface-inverse);
  background: var(--ef-surface-inverse);
}

/* 禁用：描边和底一起降级，晚于已选/半选 */
.ef-checkbox__input:disabled {
  cursor: not-allowed;
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
}

/* 错误：描边最后覆盖，半选和禁用的组合里也保持 danger */
.ef-checkbox__input[aria-invalid="true"] {
  border-color: var(--ef-danger);
}

/* 记号：默认透明，选中/半选时淡入，和换底色同时走 */
.ef-checkbox__mark {
  position: absolute;
  inset: 0;
  margin: auto;
  color: var(--ef-accent-ink-inverse);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-checkbox__input:checked ~ .ef-checkbox__check {
  opacity: 1;
}
.ef-checkbox__input:indeterminate ~ .ef-checkbox__check,
.ef-checkbox.is-indeterminate .ef-checkbox__check {
  opacity: 0;
}
.ef-checkbox__input:indeterminate ~ .ef-checkbox__minus,
.ef-checkbox.is-indeterminate .ef-checkbox__minus {
  opacity: 1;
}
/* 禁用时记号降到 ink-disabled；用 input 的 :disabled 覆盖 fieldset 的情况 */
.ef-checkbox.is-disabled .ef-checkbox__mark,
.ef-checkbox__input:disabled ~ .ef-checkbox__mark {
  color: var(--ef-ink-disabled);
}

.ef-checkbox__label {
  min-width: 0;
}
/* 没有文字时不留一个只有 gap 的空盒子（注释节点不算内容） */
.ef-checkbox__label:empty {
  display: none;
}

/* 方案 B：祖先写 data-choice="diamond" 时，方格变成实心菱形 */
:global([data-choice="diamond"] .ef-checkbox__input) {
  width: 0.875rem;
  height: 0.875rem;
  rotate: 45deg;
}
/* 菱形没有对勾；半选的短横保留，全选和半选才分得开 */
:global([data-choice="diamond"] .ef-checkbox__check) {
  display: none;
}
/* 禁用的已选菱形保持实心，否则和未选分不出来；只换底，错误态还要能改描边 */
:global([data-choice="diamond"] .ef-checkbox__input:checked:disabled) {
  background: var(--ef-ink-disabled);
}

@media (forced-colors: active) {
  .ef-checkbox__input:checked,
  .ef-checkbox__input:indeterminate,
  .ef-checkbox:where(.is-indeterminate) .ef-checkbox__input {
    border-color: Highlight;
    background: Highlight;
  }
  .ef-checkbox__mark {
    color: HighlightText;
  }
  .ef-checkbox__input:disabled ~ .ef-checkbox__mark {
    color: GrayText;
  }
  .ef-checkbox__input:disabled {
    border-color: GrayText;
    background: Canvas;
  }
  .ef-checkbox.is-disabled,
  .ef-checkbox:has(.ef-checkbox__input:disabled) {
    color: GrayText;
  }
  /* 菱形方案里禁用的“已选”仍然是实心的灰块 */
  :global([data-choice="diamond"] .ef-checkbox__input:checked:disabled) {
    background: GrayText;
  }
}
</style>
