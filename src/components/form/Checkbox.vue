<script setup lang="ts">
/*
 * 复选框。原生 <input type="checkbox">，用 v-model 绑定。
 *
 * 用法：
 *   <Checkbox v-model="agree">我已阅读条款</Checkbox>
 *   <Checkbox :model-value="some" @update:model-value="..." />
 *   <Checkbox indeterminate>全选</Checkbox>
 *   <Checkbox invalid>有错误的选项</Checkbox>
 *
 * 不传文字时必须自己给 aria-label。
 */
import { computed, onMounted, ref, useAttrs, watch } from "vue";
import { Check } from "../../icons/Check";
import { Minus } from "../../icons/Minus";
import { useFieldControl } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 半选：一组子项只选了一部分。显示为短横，读屏读作“部分选中”。 */
    indeterminate?: boolean;
    /** 错误态：描边变红。 */
    invalid?: boolean;
    /**
     * 初始是否勾选。Vue 项目用 v-model；原生 Web Components 里写
     * `<ef-checkbox checked>` 也能从勾选态开始，点击后自己切换。
     */
    checked?: boolean;
    /** v-model 的值；不传时用 checked 作为起点。 */
    modelValue?: boolean;
    disabled?: boolean;
    /** 值，用于表单提交；不传时用 “on”。 */
    value?: string;
    name?: string;
  }>(),
  {
    indeterminate: false,
    invalid: undefined,
    /* 保持 undefined：没传 v-model 时才能退回 checked / Field 状态 */
    modelValue: undefined,
    disabled: undefined,
  },
);

const attrs = useAttrs();
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
const emit = defineEmits<{
  "update:modelValue": [checked: boolean];
  checkedChange: [checked: boolean];
}>();

const control = useFieldControl({
  /* 直接写在组件上的 id / aria-describedby 也要保留，和 Field 的连接合在一起 */
  id: typeof attrs.id === "string" ? attrs.id : undefined,
  disabled: props.disabled,
  invalid: props.invalid,
  describedBy: attrs["aria-describedby"] as string | undefined,
});

const input = ref<HTMLInputElement>();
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

/* 没有 v-model 时用本地状态；`checked` 只是起点，不锁死后续点击 */
const truthyChecked = (value: unknown) => value === true || value === "";
const fallback = ref(truthyChecked(props.checked));
watch(
  () => props.checked,
  (next) => {
    if (next !== undefined) fallback.value = truthyChecked(next);
  },
);
const checked = computed(() =>
  props.modelValue === undefined ? fallback.value : props.modelValue,
);

function onChange(event: Event) {
  const next = (event.target as HTMLInputElement).checked;
  fallback.value = next;
  half.value = false;
  emit("update:modelValue", next);
  emit("checkedChange", next);
}
</script>

<template>
  <label
    class="ef-checkbox"
    :class="[
      $attrs.class,
      { 'is-disabled': control.disabled.value, 'is-indeterminate': half },
    ]"
    :style="$attrs.style"
  >
    <span class="ef-checkbox__control">
      <input
        ref="input"
        v-bind="inputAttrs"
        :id="control.id.value"
        type="checkbox"
        class="ef-checkbox__input"
        :checked="checked"
        :disabled="control.disabled.value"
        :name="name"
        :value="value"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="control.describedBy.value"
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

/* 悬停只加深“未选、未半选、没错误、没禁用”的描边 */
.ef-checkbox:not(.is-indeterminate):hover
  .ef-checkbox__input:not(:checked):not(:indeterminate):not(:disabled):not([aria-invalid="true"]) {
  border-color: var(--ef-ink-secondary);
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
