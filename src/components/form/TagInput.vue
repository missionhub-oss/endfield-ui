<script lang="ts">
/*
 * TagInput 的公开类型。
 *
 * 没加成的原因只有三种：已经有了、到了上限、没过 validate。
 * labels 里是读屏听到的句子；演示里把 onReject 翻成可见的状态条。
 */
export type TagInputSize = "sm" | "md" | "lg";
export type TagInputVariant = "sunken" | "outline";
export type TagInputRejectReason = "duplicate" | "max" | "invalid";

export type TagInputLabels = {
  summary: (tags: readonly string[]) => string;
  added: (tag: string) => string;
  removed: (tag: string) => string;
  duplicate: (tag: string) => string;
  max: (max: number) => string;
};

export type TagInputProps = {
  modelValue?: string[];
  defaultValue?: string[];
  name?: string;
  max?: number;
  validate?: (
    text: string,
    current: readonly string[],
  ) => string | null | undefined | false;
  separators?: readonly string[];
  commitOnBlur?: boolean;
  variant?: TagInputVariant;
  size?: TagInputSize;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  removeLabel?: (tag: string) => string;
  labels?: Partial<TagInputLabels>;
  id?: string;
  placeholder?: string;
};
</script>

<script setup lang="ts">
/*
 * 标签输入：自己打出来的一串短词。回车或分隔符就加一个，粘贴一串会拆开。
 * 要从现成的选项里挑，用 Combobox 的 multiple。
 *
 * 用法：
 *   <TagInput v-model="tags" placeholder="输入后按回车" aria-label="站点标签" />
 *   <Field label="关键词"><TagInput v-model="tags" :max="4" /></Field>
 *   <TagInput v-model="tags" :validate="check" @reject="showReason" />
 *
 * 校验只在“提交一个词”的边界做一次：重复、上限、validate 的结论都从那里出。
 * class / style 给外框，其余属性给里面的 input。
 */
import { computed, nextTick, onUnmounted, ref, useAttrs, useId } from "vue";
import { Close } from "../../icons/Close";
import { StatusDanger } from "../../icons/StatusDanger";
import { useFieldControl } from "../../composables/useField";
import { useControllableState } from "../../composables/useControllableState";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: string[];
    defaultValue?: string[];
    name?: string;
    max?: number;
    validate?: (
      text: string,
      current: readonly string[],
    ) => string | null | undefined | false;
    separators?: readonly string[];
    commitOnBlur?: boolean;
    variant?: TagInputVariant;
    size?: TagInputSize;
    invalid?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    removeLabel?: (tag: string) => string;
    labels?: Partial<TagInputLabels>;
    id?: string;
    placeholder?: string;
  }>(),
  {
    variant: "sunken",
    size: "md",
    separators: () => [",", "，"],
    commitOnBlur: true,
    readOnly: false,
    /* 没传时保持 undefined，Field 的 invalid / disabled / required 才接得进来 */
    invalid: undefined,
    disabled: undefined,
    required: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string[]];
  reject: [text: string, reason: TagInputRejectReason, message?: string];
}>();

const defaultLabels: TagInputLabels = {
  summary: (tags) =>
    tags.length === 0
      ? "还没有标签"
      : `已有 ${tags.length} 个标签：${tags.join("、")}`,
  added: (tag) => `已添加${tag}`,
  removed: (tag) => `已移除${tag}`,
  duplicate: (tag) => `已经有${tag}了`,
  max: (max) => `最多 ${max} 个`,
};

const attrs = useAttrs();
const control = useFieldControl({
  id: props.id,
  disabled: props.disabled,
  required: props.required,
  invalid: props.invalid,
  describedBy: attrs["aria-describedby"] as string | undefined,
});

const [tags, setTags] = useControllableState<string[]>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? [],
  onChange: (next) => emit("update:modelValue", next),
});

const labels = computed<TagInputLabels>(() => ({
  ...defaultLabels,
  ...props.labels,
}));

const summaryId = useId();
const inputRef = ref<HTMLInputElement>();
const boxRef = ref<HTMLElement>();
const text = ref("");
const flash = ref<string>();
const message = ref("");

const full = computed(
  () => props.max !== undefined && tags.value.length >= props.max,
);
const editable = computed(
  () => !control.disabled.value && !props.readOnly,
);

const boxAttrs = computed(() => ({ class: attrs.class, style: attrs.style }));

const inputAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    "aria-describedby": _describedBy,
    ...rest
  } = attrs;
  return rest;
});

const removeLabel = computed(
  () => props.removeLabel ?? ((tag: string) => `移除${tag}`),
);

/* 分隔符 + 换行；粘贴时同一套规则 */
const splitter = computed(() => {
  const escaped = [...props.separators, "\n", "\r"].map((separator) =>
    separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  return new RegExp(escaped.join("|"));
});

let flashTimer: number | undefined;

/* 重复的词闪一下：填充反转。不用黄色——这不是“选中” */
function flashTag(tag: string) {
  flash.value = tag;
  window.clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => (flash.value = undefined), 400);
}

onUnmounted(() => window.clearTimeout(flashTimer));

/**
 * 把几个词加进去。返回该留在框里的字：
 * 只提交一个词、它又没加成时留着方便改；一次提交好几个（粘贴）时不留。
 */
function commit(pieces: readonly string[]) {
  const words = pieces.map((piece) => piece.trim()).filter(Boolean);
  const next = [...tags.value];
  let said = "";
  let kept = "";

  for (const word of words) {
    let reason: TagInputRejectReason | null = null;
    let problem: string | undefined;

    if (next.includes(word)) {
      reason = "duplicate";
      said = labels.value.duplicate(word);
      flashTag(word);
    } else if (props.max !== undefined && next.length >= props.max) {
      reason = "max";
      said = labels.value.max(props.max);
    } else {
      const verdict = props.validate?.(word, next);
      if (verdict) {
        reason = "invalid";
        problem = verdict;
        said = verdict;
      }
    }

    if (reason === null) {
      next.push(word);
      said = labels.value.added(word);
      continue;
    }

    emit("reject", word, reason, problem);
    if (words.length === 1) kept = word;
  }

  if (next.length !== tags.value.length) setTags(next);
  if (said) message.value = said;
  return kept;
}

function focusChip(index: number) {
  const buttons = boxRef.value?.querySelectorAll<HTMLButtonElement>(
    "[data-tag] button",
  );
  const button = buttons?.[Math.min(index, (buttons?.length ?? 1) - 1)];
  if (button) button.focus();
  else inputRef.value?.focus();
}

async function remove(index: number, focus: number | "input") {
  const tag = tags.value[index];
  if (tag === undefined) return;

  setTags(tags.value.filter((_, position) => position !== index));
  message.value = labels.value.removed(tag);

  await nextTick();
  if (focus === "input") inputRef.value?.focus();
  else focusChip(focus);
}

/** 框里的字变了：里面有分隔符就拆开提交。输入法、粘贴走的都是这里 */
function take(next: string) {
  if (!splitter.value.test(next)) {
    text.value = next;
    return;
  }
  text.value = commit(next.split(splitter.value));
}

function onInput(event: Event) {
  const native = event as InputEvent;
  if (native.isComposing) {
    text.value = (event.target as HTMLInputElement).value;
    return;
  }
  take((event.target as HTMLInputElement).value);
}

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || !editable.value) return;
  // 输入法正在组字时的回车是在选字，不是提交
  if (event.isComposing || event.keyCode === 229) return;

  const input = event.currentTarget as HTMLInputElement;

  if (event.key === "Enter") {
    // 框里空着的回车留给表单：该提交就提交
    if (text.value.trim() === "") return;
    event.preventDefault();
    text.value = commit([text.value]);
    return;
  }

  const atStart =
    input.selectionStart === 0 && input.selectionEnd === 0;
  if (
    event.key === "Backspace" &&
    text.value === "" &&
    tags.value.length > 0
  ) {
    event.preventDefault();
    remove(tags.value.length - 1, "input");
  } else if (event.key === "ArrowLeft" && atStart && tags.value.length > 0) {
    event.preventDefault();
    focusChip(tags.value.length - 1);
  }
}

function onChipKeyDown(event: KeyboardEvent, index: number) {
  switch (event.key) {
    case "ArrowLeft":
      event.preventDefault();
      if (index > 0) focusChip(index - 1);
      break;
    case "ArrowRight":
      event.preventDefault();
      if (index < tags.value.length - 1) focusChip(index + 1);
      else inputRef.value?.focus();
      break;
    case "Backspace":
    case "Delete":
      event.preventDefault();
      remove(index, tags.value.length === 1 ? "input" : index);
      break;
  }
}

function onPaste(event: ClipboardEvent) {
  if (!editable.value) return;
  const pasted = event.clipboardData?.getData("text") ?? "";
  // 单行输入框会把换行吃掉：带换行或分隔符的自己拆
  if (!splitter.value.test(pasted)) return;

  event.preventDefault();
  const input = event.currentTarget as HTMLInputElement;
  const before = text.value.slice(0, input.selectionStart ?? text.value.length);
  const after = text.value.slice(input.selectionEnd ?? text.value.length);
  text.value = commit(`${before}${pasted}${after}`.split(splitter.value));
}

function onCompositionEnd(event: CompositionEvent) {
  take((event.target as HTMLInputElement).value);
}

function onBlur() {
  if (props.commitOnBlur && editable.value && text.value.trim() !== "") {
    text.value = commit([text.value]);
  }
}

/* 点框里空着的地方也是点输入框 */
function onBoxMouseDown(event: MouseEvent) {
  if ((event.target as Element).closest("button, input")) return;
  if (!editable.value) return;
  event.preventDefault();
  inputRef.value?.focus();
}

function removeOnClick(event: MouseEvent, index: number) {
  const keepChipRow = event.detail === 0 && tags.value.length > 1;
  remove(index, keepChipRow ? index : "input");
}

const describedBy = computed(
  () =>
    [summaryId, control.describedBy.value].filter(Boolean).join(" ") ||
    undefined,
);
</script>

<template>
  <div
    ref="boxRef"
    v-bind="boxAttrs"
    class="ef-tag-input"
    :class="`ef-tag-input--${variant} ef-tag-input--${size}`"
    :data-variant="variant"
    :data-size="size"
    :data-invalid="control.invalid.value ? '' : undefined"
    :data-disabled="control.disabled.value ? '' : undefined"
    :data-readonly="readOnly && !control.disabled.value ? '' : undefined"
    @mousedown="onBoxMouseDown"
  >
    <div class="ef-tag-input__row">
      <TransitionGroup name="ef-tag" tag="div" class="ef-tag-input__chips">
        <span
          v-for="tag in tags"
          :key="tag"
          data-tag
          :data-flash="flash === tag ? '' : undefined"
          class="ef-tag-input__chip"
          :class="{ 'is-readonly': !editable }"
        >
          <span class="ef-tag-input__chip-label">{{ tag }}</span>
          <button
            v-if="editable"
            type="button"
            tabindex="-1"
            class="ef-tag-input__chip-remove"
            :class="{ 'is-flash': flash === tag }"
            :aria-label="removeLabel(tag)"
            @click="removeOnClick($event, tags.indexOf(tag))"
            @keydown="onChipKeyDown($event, tags.indexOf(tag))"
          >
            <Close :size="12" />
          </button>
        </span>
      </TransitionGroup>

      <input
        ref="inputRef"
        v-bind="inputAttrs"
        :id="control.id.value"
        type="text"
        :value="text"
        :disabled="control.disabled.value"
        :readonly="readOnly"
        :required="control.required.value && tags.length === 0"
        :aria-required="control.required.value || undefined"
        :placeholder="tags.length === 0 ? placeholder : undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="describedBy"
        autocomplete="off"
        class="ef-tag-input__element"
        @input="onInput"
        @keydown="onKeyDown"
        @paste="onPaste"
        @compositionend="onCompositionEnd"
        @blur="onBlur"
      />
    </div>

    <!-- 错误图标与计数贴着最后一行 -->
    <span
      v-if="control.invalid.value || max !== undefined"
      class="ef-tag-input__trailing"
    >
      <StatusDanger
        v-if="control.invalid.value"
        :size="size === 'sm' ? 14 : size === 'lg' ? 20 : 16"
        class="ef-tag-input__invalid"
      />
      <span
        v-if="max !== undefined"
        class="ef-tag-input__count"
        :class="{
          'is-full': full,
          'is-disabled': control.disabled.value,
        }"
        aria-hidden="true"
      >
        {{ tags.length }} / {{ max }}
      </span>
    </span>

    <span :id="summaryId" class="ef-tag-input__sr">
      {{ labels.summary(tags) }}
    </span>
    <span class="ef-tag-input__sr" aria-live="polite">{{ message }}</span>

    <template v-if="name">
      <input
        v-for="tag in tags"
        :key="tag"
        type="hidden"
        :name="name"
        :value="tag"
        :disabled="control.disabled.value"
      />
    </template>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 外框：与 Input.vue 同一套数值 -------------------------------- */
.ef-tag-input {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  color: var(--ef-ink);
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;

  @media (forced-colors: active) {
    border: 1px solid Canvas;
  }
}

/* 最小高度；标签多了换行、外框长高 */
.ef-tag-input--sm { min-height: 2rem; font-size: var(--ef-text-sm); line-height: 1.4; }
.ef-tag-input--md { min-height: 2.5rem; font-size: var(--ef-text-base); line-height: 1.6; }
.ef-tag-input--lg { min-height: 3.5rem; font-size: var(--ef-text-lg); line-height: 1.2; }

.ef-tag-input--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

.ef-tag-input--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

.ef-tag-input::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-tag-input--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}

.ef-tag-input--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}

.ef-tag-input:focus-within::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

.ef-tag-input--sunken:hover:not(:focus-within) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-tag-input--outline:hover:not(:focus-within) {
  border-color: var(--ef-ink-secondary);
}

.ef-tag-input[data-invalid] { border-color: var(--ef-danger); }

.ef-tag-input[data-disabled] {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}
.ef-tag-input[data-disabled]::before { display: none; }

/* 只读：没有底和线，尺寸不变 */
.ef-tag-input[data-readonly] {
  border-color: transparent;
  background: transparent;
}

/* --- 一行标签 + 输入框 --------------------------------------------- */
.ef-tag-input__row {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0 0.25rem 0.5rem;
}

.ef-tag-input--sm .ef-tag-input__row { min-height: 1.75rem; }
.ef-tag-input--md .ef-tag-input__row { min-height: 2.25rem; }
.ef-tag-input--lg .ef-tag-input__row { min-height: 3.25rem; }

/* TransitionGroup 的容器不参与布局，小块直接排进 row 的换行流 */
.ef-tag-input__chips { display: contents; }

.ef-tag-input__element {
  min-width: 3rem;
  flex: 1;
  height: 1.5rem;
  border: 0;
  background: none;
  padding: 0 0.25rem;
  color: inherit;
  font: inherit;
  outline: none;
}

.ef-tag-input--sm .ef-tag-input__element { height: 1.25rem; }
.ef-tag-input--lg .ef-tag-input__element { height: 2rem; }

.ef-tag-input__element::placeholder { color: var(--ef-ink-tertiary); }
.ef-tag-input__element:disabled { cursor: not-allowed; }
.ef-tag-input__element:disabled::placeholder { color: var(--ef-ink-disabled); }

/* --- 标签小块 ------------------------------------------------------ */
.ef-tag-input__chip {
  display: flex;
  max-width: 100%;
  min-width: 0;
  height: 1.5rem;
  cursor: default;
  align-items: center;
  background: var(--ef-surface-muted);
  padding-left: 0.5rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);

  @media (forced-colors: active) {
    border: 1px solid ButtonText;
  }
}

.ef-tag-input--sm .ef-tag-input__chip { height: 1.25rem; font-size: var(--ef-text-xs); }
.ef-tag-input--lg .ef-tag-input__chip { height: 2rem; font-size: var(--ef-text-base); }

.ef-tag-input__chip.is-readonly { padding-right: 0.5rem; }

.ef-tag-input__chip-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-tag-input__chip-remove {
  display: flex;
  height: 100%;
  aspect-ratio: 1;
  flex-shrink: 0;
  cursor: default;
  align-items: center;
  justify-content: center;
  border: 0;
  background: none;
  color: var(--ef-ink-secondary);

  &:hover {
    background: var(--ef-line);
    color: var(--ef-ink);
  }

  @include focus-ring-inset;
}

/* 重复时闪一下：填充反转 */
.ef-tag-input__chip[data-flash] {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}

.ef-tag-input__chip[data-flash] .ef-tag-input__chip-remove {
  color: var(--ef-ink-inverse);
}

.ef-tag-input[data-disabled] .ef-tag-input__chip {
  color: var(--ef-ink-disabled);
}

/* 新加的那一块淡入；一开始就有的不参与 */
.ef-tag-enter-active {
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-tag-enter-from { opacity: 0; }

.ef-tag-leave-active {
  opacity: 0;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-tag-move {
  transition: translate var(--ef-duration-fast) var(--ef-ease-standard);
}

/* --- 右端：错误图标与计数 ------------------------------------------ */
.ef-tag-input__trailing {
  display: flex;
  flex-shrink: 0;
  align-self: flex-end;
  align-items: center;
  gap: 0.5rem;
  padding: 0 0.75rem 0 0.25rem;
}

.ef-tag-input--sm .ef-tag-input__trailing { height: 1.875rem; }
.ef-tag-input--md .ef-tag-input__trailing { height: 2.375rem; }
.ef-tag-input--lg .ef-tag-input__trailing { height: 3.375rem; }

.ef-tag-input__invalid {
  flex-shrink: 0;
  color: var(--ef-danger);
}

.ef-tag-input__count {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  @include tabular;
}

.ef-tag-input__count.is-full { color: var(--ef-ink); }

.ef-tag-input__count.is-disabled { color: var(--ef-ink-disabled); }

.ef-tag-input__sr { @include sr-only; }

@media (forced-colors: active) {
  .ef-tag-input:focus-within::before { background: Highlight; }
  .ef-tag-input__invalid { color: CanvasText; }
  .ef-tag-input[data-disabled] .ef-tag-input__chip,
  .ef-tag-input__count.is-disabled { color: GrayText; }
  .ef-tag-input__chip[data-flash] {
    outline: 2px solid Highlight;
    outline-offset: 1px;
  }
}
</style>
