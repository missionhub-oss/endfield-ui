<script lang="ts">
/** 多行文本的两种画法：凹陷底 + 底边线，或四边描边。 */
export type TextareaVariant = "sunken" | "outline";
</script>

<script setup lang="ts">
/*
 * 多行文本，最少三行。外框和 Input 共用同一套画法。
 *
 * 用法：
 *   <Textarea v-model="note" placeholder="记录这次巡检的异常。" />
 *   <Field label="备注" help="最多 200 字。">
 *     <Textarea v-model="note" :max-length="200" show-count />
 *   </Field>
 *   <Textarea default-value="这条记录已归档。" variant="outline" readonly />
 *   <Textarea value="没有 v-model 时，原生 value 也作为初始内容。" />
 *
 * class 给外框；style 与其余属性给里面的 <textarea>。
 * 字数默认不显示；showCount 打开后，有 maxLength 时写成 “12 / 200”。
 */
import { computed, ref, useAttrs, watch } from "vue";
import { useFieldControl } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** sunken 凹陷底 + 底边线（默认），outline 四边描边。 */
    variant?: TextareaVariant;
    /** 错误态：底边线变红，右侧不画图标（多行文本的图标会挤在角落）。 */
    invalid?: boolean;
    /** 右下角显示字数；有 maxLength 时显示成 “12 / 200”。 */
    showCount?: boolean;
    /** 初始行数，默认三行；最小高度仍按三行留。 */
    rows?: number;
    /** 最大字符数：既限制输入，也决定字数区怎么写。 */
    maxLength?: number;
    /** v-model 的值。 */
    modelValue?: string;
    /** 非受控初始值；没有 v-model / 原生 value 时用它起手。 */
    defaultValue?: string;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    readonly?: boolean;
  }>(),
  {
    variant: "sunken",
    showCount: false,
    rows: 3,
    readonly: false,
    /* 保持 undefined，Field 的 required/disabled/invalid 才能传进来 */
    disabled: undefined,
    required: undefined,
    invalid: undefined,
  },
);

const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const attrs = useAttrs();
const textareaEl = ref<HTMLTextAreaElement | null>(null);

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，disabled / invalid 等动态传入才会跟着变。
 */
const control = useFieldControl({
  get id() {
    return props.id;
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

/* 也接受原生写法的 maxlength，免得字数区读不到上限 */
const maxLength = computed(() => {
  if (props.maxLength !== undefined) return props.maxLength;
  const raw = attrs.maxlength;
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
});

/* 没有 v-model 时：原生 value 优先于 defaultValue，只作为第一次渲染的内容 */
const nativeValue =
  attrs.value === undefined || attrs.value === null
    ? undefined
    : String(attrs.value);
const innerValue = ref(
  props.modelValue ?? nativeValue ?? props.defaultValue ?? "",
);

/* 父级 v-model 换值（含清空）时同步到本地，字数才会跟着变 */
watch(
  () => props.modelValue,
  (next) => {
    if (next !== undefined) innerValue.value = next;
  },
);

/* 里面的 textarea 直接走 v-model：中文组合输入由 Vue 的 v-model 指令收口 */
const value = computed({
  get: () => innerValue.value,
  set: (next: string) => {
    innerValue.value = next;
    emit("update:modelValue", next);
  },
});

/* 外框拿 class；style 和其余属性原样给 textarea（和参考一致） */
const textareaAttrs = computed(() => {
  const { class: _class, value: _value, ...rest } = attrs;
  return rest;
});

const length = computed(() => value.value.length);
const hasCount = computed(() => props.showCount);

/* 父组件拿到的 ref 对着里面的 textarea，可以 focus / select / 选中范围 */
defineExpose({
  textarea: textareaEl,
  focus: (options?: FocusOptions) => textareaEl.value?.focus(options),
  blur: () => textareaEl.value?.blur(),
  select: () => textareaEl.value?.select(),
  setSelectionRange: (
    start: number,
    end: number,
    direction?: "forward" | "backward" | "none",
  ) => textareaEl.value?.setSelectionRange(start, end, direction),
});
</script>

<template>
  <div
    :class="[
      'ef-textarea',
      `ef-textarea--${variant}`,
      {
        'is-invalid': control.invalid.value,
        'is-disabled': control.disabled.value,
        'is-readonly': readonly,
      },
      $attrs.class,
    ]"
    :data-variant="variant"
    :data-invalid="control.invalid.value ? '' : undefined"
  >
    <textarea
      ref="textareaEl"
      v-bind="textareaAttrs"
      v-model="value"
      :id="control.id.value"
      :rows="rows"
      :maxlength="maxLength"
      :disabled="control.disabled.value"
      :required="control.required.value"
      :readonly="readonly"
      :aria-invalid="control.invalid.value || undefined"
      :aria-describedby="control.describedBy.value"
      class="ef-textarea__element"
    />

    <span
      v-if="hasCount"
      data-count=""
      class="ef-textarea__count"
      :class="{ 'is-disabled': control.disabled.value }"
    >
      {{ maxLength !== undefined ? `${length} / ${maxLength}` : length }}
    </span>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 外框：焦点环画在整个框上，里面的 textarea 不要自己的环 */
.ef-textarea {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  font-size: var(--ef-text-base);
  line-height: 1.6;
  color: var(--ef-ink);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;
}

/* sunken：凹陷底 + 2px 底边线 */
.ef-textarea--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

/* outline：四边 1px 描边，放在凹陷底色的区域里时用 */
.ef-textarea--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 聚焦线：从左往右擦出，300ms；收起 200ms */
.ef-textarea::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-textarea--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}

.ef-textarea--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}

.ef-textarea:focus-within::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

/* 悬停只在没有聚焦时生效，否则会盖掉聚焦的墨线 */
.ef-textarea--sunken:hover:not(:focus-within):not(.is-disabled):not(.is-invalid):not(.is-readonly) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-textarea--outline:hover:not(:focus-within):not(.is-disabled):not(.is-invalid):not(.is-readonly) {
  border-color: var(--ef-ink-secondary);
}

/* 错误：底线变红；红色已经是信号，聚焦时不再叠一条墨线（规范 form.md） */
.ef-textarea.is-invalid:not(.is-disabled) {
  border-color: var(--ef-danger);
}

/* 只读：没有底和线，尺寸不变；只读又报错 / 禁用的边线由后面的规则接回 */
.ef-textarea.is-readonly {
  border-color: transparent;
  background: transparent;
}

/* 禁用：边线和字一起变浅。放在只读之后：只读 + 禁用时灰边要赢 */
.ef-textarea.is-disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}

/* 错误 / 禁用 / 只读都不画“正在输入”的墨线 */
.ef-textarea.is-invalid::before,
.ef-textarea.is-disabled::before,
.ef-textarea.is-readonly::before {
  display: none;
}

/* 真正的输入区：没有自己的底和边；最小三行，往下可以拖高 */
.ef-textarea__element {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: calc(3lh + 1rem);
  flex: 1;
  resize: vertical;
  border: 0;
  outline: 0;
  background: transparent;
  padding: 0.5rem 0.75rem;
  color: inherit;
  line-height: inherit;
}
.ef-textarea__element::placeholder {
  color: var(--ef-ink-tertiary);
}
.ef-textarea__element:disabled {
  cursor: not-allowed;
}
.ef-textarea__element:disabled::placeholder {
  color: var(--ef-ink-disabled);
}

/* 字数：右下方，等宽数字，不参与点击 */
.ef-textarea__count {
  align-self: flex-end;
  padding: 0 0.75rem 0.375rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
  pointer-events: none;
}
.ef-textarea__count.is-disabled {
  color: var(--ef-ink-disabled);
}

@media (forced-colors: active) {
  /* 只有 sunken 的底边线换成 Highlight；outline 的 ::before 只有边框，不铺底色 */
  .ef-textarea--sunken:focus-within::before {
    background: Highlight;
  }
  /* 透明边线在系统里会被显形；只读且没有别的状态时写成页面色，和可编辑区分 */
  .ef-textarea.is-readonly:not(.is-disabled):not(.is-invalid) {
    border-color: Canvas;
  }
  .ef-textarea__element:disabled {
    color: GrayText;
  }
  .ef-textarea__count.is-disabled {
    color: GrayText;
  }
}
</style>
