<script lang="ts">
/*
 * OtpInput 的公开类型。
 *
 * value 是拼起来的一串，不是每一格的数组；空格由组件自己排。
 */
export type OtpInputType = "numeric" | "alphanumeric";
export type OtpInputSize = "sm" | "md" | "lg";
export type OtpInputVariant = "sunken" | "outline";

export type OtpInputProps = {
  length?: number;
  modelValue?: string;
  defaultValue?: string;
  type?: OtpInputType;
  uppercase?: boolean;
  mask?: boolean;
  groupSize?: number;
  size?: OtpInputSize;
  variant?: OtpInputVariant;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  autoSubmit?: boolean;
  autoFocus?: boolean;
  slotLabel?: (position: number, length: number) => string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
};
</script>

<script setup lang="ts">
/*
 * 验证码输入：一格一位的短码。每一格是真的 input——打一位跳一格，
 * 粘贴一整串分到各格，整组在 Tab 顺序里只停一次。
 *
 * 用法：
 *   <OtpInput v-model="code" aria-label="交接口令" />
 *   <Field label="交接口令"><OtpInput v-model="code" name="code" group-size="3" /></Field>
 *   <OtpInput v-model="code" type="alphanumeric" uppercase mask />
 *
 * 每个都要有标签：放进 Field，或者传 aria-label。
 * class / style 与 ref 给外面那一排。
 */
import { computed, nextTick, onMounted, ref, useAttrs, useId, watch } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext, useFieldControl } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    length?: number;
    modelValue?: string;
    defaultValue?: string;
    type?: OtpInputType;
    uppercase?: boolean;
    mask?: boolean;
    groupSize?: number;
    size?: OtpInputSize;
    variant?: OtpInputVariant;
    invalid?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
    autoSubmit?: boolean;
    autoFocus?: boolean;
    slotLabel?: (position: number, length: number) => string;
    /** 第一格的 id；Field 的 label 指向它，点标签会聚焦第一格。 */
    id?: string;
    /** 首选写 aria-label（模板里写 aria-label），这里用 camelCase 才能被 Vue 当 prop 接住。 */
    ariaLabel?: string;
    ariaLabelledBy?: string;
  }>(),
  {
    length: 6,
    type: "numeric",
    uppercase: false,
    mask: false,
    size: "md",
    variant: "sunken",
    readOnly: false,
    autoSubmit: false,
    autoFocus: false,
    /* 没传时保持 undefined，Field 的 invalid / disabled / required 才接得进来 */
    invalid: undefined,
    disabled: undefined,
    required: undefined,
    slotLabel: (position, length) => `第 ${position} 位，共 ${length} 位`,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  complete: [value: string];
}>();

const attrs = useAttrs();
const field = useFieldContext();
const control = useFieldControl({
  id: props.id,
  disabled: props.disabled,
  required: props.required,
  invalid: props.invalid,
  describedBy: attrs["aria-describedby"] as string | undefined,
});

const [value, setValue] = useControllableState<string>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? "",
  onChange: (next) => emit("update:modelValue", next),
});

/* 第一格从 Field 拿标签；自己传 aria-label 时写成一段隐藏文字 */
const labelId = useId();
const ariaLabel = computed(() => props.ariaLabel);
const ariaLabelledBy = computed(() => props.ariaLabelledBy);
const ownLabel = computed(
  () => ariaLabelledBy.value ?? (ariaLabel.value ? labelId : undefined),
);
const groupLabel = computed(
  () => ownLabel.value ?? field?.value.labelId ?? undefined,
);

const group = computed(() =>
  props.groupSize !== undefined && props.groupSize > 0 ? props.groupSize : 0,
);

function sanitize(raw: string) {
  const withoutSpace = raw.replace(/\s/g, "");
  const filtered =
    props.type === "numeric"
      ? withoutSpace.replace(/\D/g, "")
      : withoutSpace.replace(/[^a-zA-Z0-9]/g, "");
  const cased = props.uppercase ? filtered.toUpperCase() : filtered;
  return Array.from(cased).slice(0, props.length).join("");
}

/* 外面塞进来的值也先过一遍字符过滤和长度，避免显示和值对不上 */
watch(
  value,
  (next) => {
    const normalized = sanitize(next);
    if (normalized !== next) setValue(normalized);
  },
  { immediate: true },
);

const displayValue = computed(() => sanitize(value.value));
const chars = computed(() => {
  const list = Array.from(displayValue.value);
  return Array.from({ length: props.length }, (_, index) => list[index] ?? "");
});

const inputEls = ref<HTMLInputElement[]>([]);
const activeIndex = ref(Math.min(displayValue.value.length, props.length - 1));

const rootPattern = computed(() =>
  props.type === "numeric"
    ? `\\d{${props.length}}`
    : `[a-zA-Z0-9]{${props.length}}`,
);

function focusSlot(index: number) {
  /* 只能停在已填到的位置或下一个空格，和 Reka UI 的 OTP 一致 */
  const limit = Math.min(displayValue.value.length, props.length - 1);
  const target = Math.max(0, Math.min(index, limit));
  const el = inputEls.value[target];
  if (!el) return;
  activeIndex.value = target;
  el.focus();
  el.select();
}

function submitForm() {
  const formElement =
    inputEls.value[0]?.form ??
    (props.form
      ? (document.getElementById(props.form) as HTMLFormElement | null)
      : null);
  formElement?.requestSubmit?.();
}

let wasComplete = displayValue.value.length === props.length;

function announceComplete(next: string) {
  emit("complete", next);
  if (props.autoSubmit) submitForm();
}

/* 填满时通知一次；删掉一位再填满会再通知 */
watch(
  displayValue,
  (next) => {
    const complete = next.length === props.length;
    if (complete && !wasComplete) announceComplete(next);
    wasComplete = complete;
  },
  { flush: "post" },
);

function replaceAt(index: number, inserted: string) {
  const clean = sanitize(inserted);
  const next = `${displayValue.value.slice(0, index)}${clean}${displayValue.value.slice(index + clean.length)}`;
  setValue(sanitize(next));
  return clean;
}

function removeAt(index: number) {
  if (index < 0 || index >= displayValue.value.length) return;
  setValue(
    `${displayValue.value.slice(0, index)}${displayValue.value.slice(index + 1)}`,
  );
}

const composing = ref(false);

function onCompositionStart() {
  composing.value = true;
}

function processInput(event: Event, index: number) {
  if (control.disabled.value || props.readOnly) return;
  const input = event.target as HTMLInputElement;
  const raw = input.value;

  if (raw === "") {
    // 用别的办法删掉（剪切、移动端退格）时，这一格清掉，后面的补上来
    removeAt(index);
    return;
  }

  const clean = sanitize(raw);
  if (clean === "") {
    // 全是非法字符：把这一格恢复成原来的字
    input.value = chars.value[index] ?? "";
    input.select();
    return;
  }

  replaceAt(index, clean);
  nextTick(() => focusSlot(Math.min(index + clean.length, props.length - 1)));
}

function onInput(event: Event, index: number) {
  if (composing.value || (event as InputEvent).isComposing) return;
  processInput(event, index);
}

function onCompositionEnd(event: CompositionEvent, index: number) {
  composing.value = false;
  processInput(event, index);
}

function onKeyDown(event: KeyboardEvent, index: number) {
  if (event.defaultPrevented || composing.value) return;

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    focusSlot(Math.max(0, index - 1));
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    focusSlot(Math.min(props.length - 1, index + 1));
    return;
  }
  if (event.key === "Home" || event.key === "ArrowUp") {
    event.preventDefault();
    focusSlot(0);
    return;
  }
  if (event.key === "End" || event.key === "ArrowDown") {
    event.preventDefault();
    focusSlot(Math.min(displayValue.value.length, props.length - 1));
    return;
  }

  if (control.disabled.value || props.readOnly) return;

  if (event.key === "Backspace") {
    event.preventDefault();
    const target = Math.max(0, index - 1);
    const deleteIndex = chars.value[index] === "" ? target : index;
    removeAt(deleteIndex);
    nextTick(() => focusSlot(target));
    return;
  }

  if (event.key === "Delete") {
    event.preventDefault();
    removeAt(index);
    nextTick(() => focusSlot(index));
    return;
  }

  /* 已经选中这一格、又按了同一个字：往后走一格，不重复写 */
  const input = event.currentTarget as HTMLInputElement;
  const fullSelection =
    input.selectionStart === 0 && input.selectionEnd === input.value.length;
  if (
    event.key.length === 1 &&
    fullSelection &&
    chars.value[index] === event.key
  ) {
    event.preventDefault();
    focusSlot(Math.min(index + 1, props.length - 1));
  }
}

function onPaste(event: ClipboardEvent, index: number) {
  if (control.disabled.value || props.readOnly) return;
  const pasted = event.clipboardData?.getData("text/plain") ?? "";
  const clean = sanitize(pasted);
  if (clean === "") return;

  event.preventDefault();
  const wasAlreadyComplete = displayValue.value.length === props.length;
  const next = sanitize(
    `${displayValue.value.slice(0, index)}${clean}${displayValue.value.slice(index + clean.length)}`,
  );
  replaceAt(index, clean);
  nextTick(() => {
    focusSlot(Math.min(index + clean.length, props.length - 1));
    // 已填满时再粘贴完整码：值没变就不会触发 watch，这里补一次完成
    if (wasAlreadyComplete && next.length === props.length) {
      announceComplete(next);
    }
  });
}

function onFocus(event: FocusEvent, index: number) {
  if (index > displayValue.value.length) {
    focusSlot(displayValue.value.length);
    return;
  }
  activeIndex.value = index;
  (event.target as HTMLInputElement).select();
}

function onBlur() {
  /* 不在组里时，Tab 停靠点回到已填到的下一格 */
  activeIndex.value = Math.min(displayValue.value.length, props.length - 1);
}

onMounted(() => {
  if (props.autoFocus) nextTick(() => focusSlot(0));
});

const describedBy = computed(() => control.describedBy.value);
</script>

<template>
  <div
    v-bind="$attrs"
    role="group"
    class="ef-otp"
    :class="`ef-otp--${size} ef-otp--${variant}`"
    :data-size="size"
    :data-variant="variant"
    :data-invalid="control.invalid.value ? '' : undefined"
    :data-disabled="control.disabled.value ? '' : undefined"
    :data-readonly="readOnly && !control.disabled.value ? '' : undefined"
    :aria-labelledby="groupLabel"
    :aria-describedby="describedBy"
  >
    <span v-if="ariaLabel && !ariaLabelledBy" :id="labelId" hidden>
      {{ ariaLabel }}
    </span>

    <template v-for="(char, index) in chars" :key="index">
      <span
        v-if="group > 0 && index > 0 && index % group === 0"
        class="ef-otp__separator"
        data-separator=""
        aria-hidden="true"
      />
      <span class="ef-otp__slot">
        <input
          ref="inputEls"
          class="ef-otp__input"
          :type="mask ? 'password' : 'text'"
          :value="char"
          :data-filled="char ? '' : undefined"
          :id="index === 0 ? control.id.value : undefined"
          :inputmode="type === 'numeric' ? 'numeric' : 'text'"
          :autocomplete="index === 0 ? 'one-time-code' : 'off'"
          :autocapitalize="uppercase ? 'characters' : 'none'"
          autocorrect="off"
          spellcheck="false"
          :enterkeyhint="index === length - 1 ? 'done' : 'next'"
          :maxlength="index === 0 ? length : undefined"
          :tabindex="activeIndex === index ? 0 : -1"
          :disabled="control.disabled.value"
          :readonly="readOnly"
          :required="control.required.value"
          :form="form"
          :pattern="type === 'numeric' ? '\\d*' : '[A-Za-z0-9]*'"
          :aria-invalid="control.invalid.value || undefined"
          :aria-labelledby="index === 0 ? groupLabel : undefined"
          :aria-label="index === 0 ? undefined : slotLabel(index + 1, length)"
          :aria-describedby="index === 0 ? describedBy : undefined"
          @mousedown.prevent="focusSlot(index)"
          @focus="onFocus($event, index)"
          @blur="onBlur"
          @compositionstart="onCompositionStart"
          @compositionend="onCompositionEnd($event, index)"
          @input="onInput($event, index)"
          @keydown="onKeyDown($event, index)"
          @paste="onPaste($event, index)"
        />
      </span>
    </template>

    <!-- 表单真正读的是这一串；视觉上的格子只是它的分段 -->
    <input
      class="ef-otp__sr"
      type="text"
      :name="name"
      :value="displayValue"
      :form="form"
      :minlength="length"
      :maxlength="length"
      :pattern="rootPattern"
      :required="control.required.value"
      :disabled="control.disabled.value"
      autocomplete="one-time-code"
      aria-hidden="true"
      tabindex="-1"
    />
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一排格子：不许比容器宽，窄了每格等比收窄，高度不变 */
.ef-otp {
  display: flex;
  max-width: 100%;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;

  @media (forced-colors: active) {
    border: 0;
  }
}

.ef-otp--sm { gap: 0.375rem; }
.ef-otp--lg { gap: 0.5rem; }

.ef-otp__slot {
  position: relative;
  display: flex;
  width: 2.5rem;
  height: 2.5rem;
  min-width: 0;
  flex: 0 1 auto;
  align-items: center;
  justify-content: center;
  color: var(--ef-ink);
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;
}

.ef-otp--sm .ef-otp__slot { width: 2rem; height: 2rem; }
.ef-otp--lg .ef-otp__slot { width: 3.5rem; height: 3.5rem; }

.ef-otp--sunken .ef-otp__slot {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

.ef-otp--outline .ef-otp__slot {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 聚焦线：和输入框一样从左擦出 */
.ef-otp__slot::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-otp--sunken .ef-otp__slot::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}

.ef-otp--outline .ef-otp__slot::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}

.ef-otp__slot:focus-within::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

/* 悬停只在正常可编辑的格子上生效，错误、禁用、只读都不跟着变 */
.ef-otp--sunken:not([data-invalid]):not([data-disabled]):not([data-readonly])
  .ef-otp__slot:hover:not(:focus-within) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-otp--outline:not([data-invalid]):not([data-disabled]):not([data-readonly])
  .ef-otp__slot:hover:not(:focus-within) {
  border-color: var(--ef-ink-secondary);
}

/* 只读：没有底和线，尺寸不变；先写，错误态的红边还能盖上来 */
.ef-otp[data-readonly] .ef-otp__slot {
  border-color: transparent;
  background: transparent;
}

/* 禁用压过只读与错误 */
.ef-otp[data-disabled] .ef-otp__slot {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}

.ef-otp[data-invalid]:not([data-disabled]) .ef-otp__slot {
  border-color: var(--ef-danger);
}

/* 这几种状态不画聚焦墨线，只留外框和焦点环 */
.ef-otp[data-invalid] .ef-otp__slot::before,
.ef-otp[data-disabled] .ef-otp__slot::before,
.ef-otp[data-readonly] .ef-otp__slot::before {
  display: none;
}

/* 输入本身透明：字色由“填了没有”决定，光标一直看得见 */
.ef-otp__input {
  width: 100%;
  height: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0;
  color: transparent;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-lg);
  font-weight: 500;
  line-height: 1;
  text-align: center;
  caret-color: var(--ef-ink);
  outline: none;
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
  @include tabular;
}

.ef-otp__input[data-filled] { color: var(--ef-ink); }

.ef-otp__input:disabled {
  cursor: not-allowed;
  caret-color: transparent;
}

.ef-otp__input[data-filled]:disabled { color: var(--ef-ink-disabled); }

.ef-otp--sm .ef-otp__input { font-size: var(--ef-text-base); }
.ef-otp--lg .ef-otp__input { font-size: var(--ef-text-2xl); }

/* 分组的短横：只是画的，读屏不读 */
.ef-otp__separator {
  width: 0.5rem;
  height: 2px;
  flex-shrink: 0;
  background: var(--ef-line-strong);
}

.ef-otp__sr { @include sr-only; }

@media (forced-colors: active) {
  .ef-otp__slot:focus-within::before { background: Highlight; }
  .ef-otp[data-disabled] .ef-otp__slot {
    border-color: GrayText;
    color: GrayText;
  }
  .ef-otp[data-readonly]:not([data-disabled]):not([data-invalid])
    .ef-otp__slot {
    border-color: Canvas;
  }
  .ef-otp__separator { background: CanvasText; }
}
</style>
