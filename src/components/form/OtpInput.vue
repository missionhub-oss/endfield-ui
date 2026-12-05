<script lang="ts">
/*
 * OtpInput 的公开类型。
 *
 * value 是拼起来的一串，不是每一格的数组；空格由组件自己排。
 */
export type OtpInputType = "numeric" | "alphanumeric";
export type OtpInputSize = "sm" | "md" | "lg";
export type OtpInputVariant = "sunken" | "outline";

export type OtpInputOwnProps = {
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
  ariaLabel?: string;
  ariaLabelledBy?: string;
};

/**
 * 公开类型：运行时 props 全量。
 *
 * 必须在普通 <script> 块里单独声明、再由 defineProps 引用；把自有字段
 * 写成 `interface X extends 导入类型` 会让编译器整段丢掉运行时 props。
 */
export type OtpInputProps = OtpInputOwnProps;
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
import {
  computed,
  nextTick,
  onMounted,
  ref,
  useAttrs,
  useId,
} from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext, useFieldControl } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<OtpInputOwnProps>(), {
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
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  complete: [value: string];
}>();

const attrs = useAttrs();
const field = useFieldContext();

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：内部 computed 每次求值
 * 都重新读，挂载后切换 disabled / invalid / required / id 才会跟着变。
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

const [value, setValue] = useControllableState<string>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? "",
  onChange: (next) => emit("update:modelValue", next),
});

/*
 * 第一格从 Field 拿标签；自己传 aria-label 时写成一段隐藏文字。
 *
 * 原生写作 aria-labelledby 的属性会被 Vue 驼峰成 ariaLabelledby，撞不上
 * ariaLabelledBy 这个 prop，只能从 attrs 里兜底读；否则它会留在 $attrs 里，
 * 又被模板上显式的 :aria-labelledby="undefined" 盖掉，整组就没了名字。
 */
const labelId = useId();
const ariaLabel = computed(() => props.ariaLabel);
const ariaLabelledBy = computed(
  () =>
    props.ariaLabelledBy ??
    (attrs["aria-labelledby"] as string | undefined) ??
    undefined,
);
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

/*
 * 外面塞进来的脏值只在显示层过滤，不回写父级：参考的受控语义是
 * 外部 value 更新不触发 onValueChange，挂载归一化也不发事件。
 */
const displayValue = computed(() => sanitize(value.value));
const chars = computed(() => {
  const list = Array.from(displayValue.value);
  return Array.from({ length: props.length }, (_, index) => list[index] ?? "");
});

const rootEl = ref<HTMLDivElement | null>(null);
const inputEls = ref<HTMLInputElement[]>([]);

/*
 * Tab 停靠点：组里有焦点时跟着焦点格，离开后回到“已填到的下一格”。
 * 做成派生值，外部改值或改 length 时自动收回，不会留在已经不存在的位置。
 */
const focused = ref(false);
const focusedIndex = ref(0);
const activeIndex = computed(() => {
  const last = Math.max(props.length - 1, 0);
  if (focused.value) return Math.min(focusedIndex.value, last);
  return Math.min(displayValue.value.length, last);
});

const rootPattern = computed(() =>
  props.type === "numeric"
    ? `\\d{${props.length}}`
    : `[a-zA-Z0-9]{${props.length}}`,
);

/* 一格只收一位；比根 pattern 严格，和参考的 slotPattern 一致 */
const slotPattern = computed(() =>
  props.type === "numeric" ? "\\d{1}" : "[a-zA-Z0-9]{1}",
);

function focusSlot(index: number) {
  /* 只能停在已填到的位置或下一个空格，和 Reka UI 的 OTP 一致 */
  const limit = Math.min(displayValue.value.length, props.length - 1);
  const target = Math.max(0, Math.min(index, limit));
  const el = inputEls.value[target];
  if (!el) return;
  el.focus();
  el.select();
}

function submitForm() {
  /* 参考的顺序：显式 form 指定的表单优先，其次才是第一格所在的表单 */
  const associated = props.form
    ? (document.getElementById(props.form) as HTMLElement | null)
    : null;
  const formElement =
    associated instanceof HTMLFormElement
      ? associated
      : (inputEls.value[0]?.form ?? null);
  formElement?.requestSubmit?.();
}

function announceComplete(next: string) {
  emit("complete", next);
  if (props.autoSubmit) submitForm();
}

type CommitReason = "input" | "paste" | "keyboard";

/*
 * 统一的提交口，对齐参考的 setValue 语义：
 * - 归一化后和当前值相同就早退，父级不会收到重复的 update:modelValue；
 * - complete 只从用户输入 / 粘贴来，外部程序化赋值不触发，autoSubmit 也不会误提交；
 * - 已填满时再粘贴同一串仍报一次 complete（参考按 reason=paste 单独放行）。
 * 完不完整按“这次要提交的值”算，受控父级没及时回写也能正确通知。
 */
function commit(next: string, reason: CommitReason) {
  const normalized = sanitize(next);
  const current = displayValue.value;
  const wasComplete = current.length === props.length;
  const shouldComplete =
    normalized.length === props.length && (!wasComplete || reason === "paste");
  if (normalized !== current) {
    setValue(normalized);
    /*
     * 受控父级可能不接受这次改动（校验失败时自己驳回）。等一拍，值真的
     * 落到 normalized 才报完成，和参考的 pendingComplete 语义一致。
     */
    if (shouldComplete) {
      nextTick(() => {
        if (displayValue.value === normalized) announceComplete(normalized);
      });
    }
  } else if (shouldComplete) {
    /* 已填满时重贴同一串：值没变，但参考按 paste 放行一次完成 */
    announceComplete(normalized);
  }
  return normalized;
}

function replaceAt(index: number, inserted: string, reason: CommitReason) {
  const clean = sanitize(inserted);
  const next = `${displayValue.value.slice(0, index)}${clean}${displayValue.value.slice(index + clean.length)}`;
  commit(next, reason);
}

function removeAt(index: number, reason: CommitReason = "keyboard") {
  if (index < 0 || index >= displayValue.value.length) return;
  commit(
    `${displayValue.value.slice(0, index)}${displayValue.value.slice(index + 1)}`,
    reason,
  );
}

const composing = ref(false);

/*
 * Android 输入法常把整段输入都标成“正在组合”（always-composing），有些还不派发
 * compositionend。参考在 Android 上不缓冲组合态、直接走 input；其余平台仍缓冲，
 * 避免 Safari 把中间态（d、dd、ddd）当整串填进多格。
 */
function buffersComposition() {
  return !/Android/i.test(navigator.userAgent);
}

function onCompositionStart() {
  if (!buffersComposition()) return;
  composing.value = true;
}

function processInput(event: Event, index: number) {
  if (control.disabled.value || props.readOnly) return;
  const input = event.target as HTMLInputElement;
  const raw = input.value;

  if (raw === "") {
    // 用别的办法删掉（剪切、移动端退格）时，这一格清掉，后面的补上来
    removeAt(index, "input");
    return;
  }

  const clean = sanitize(raw);
  if (clean === "") {
    // 全是非法字符：把这一格恢复成原来的字
    input.value = chars.value[index] ?? "";
    input.select();
    return;
  }

  replaceAt(index, clean, "input");
  nextTick(() => focusSlot(Math.min(index + clean.length, props.length - 1)));
}

function onInput(event: Event, index: number) {
  /* Android 的 always-composing 事件也照常提交，别等一个不来的 compositionend */
  if (composing.value) return;
  if ((event as InputEvent).isComposing && buffersComposition()) return;
  processInput(event, index);
}

function onCompositionEnd(event: CompositionEvent, index: number) {
  if (!composing.value) return;
  composing.value = false;
  processInput(event, index);
}

function onKeyDown(event: KeyboardEvent, index: number) {
  if (event.defaultPrevented || composing.value) return;

  const firstIndex = 0;
  const lastIndex = Math.max(props.length - 1, firstIndex);
  const endTargetIndex = Math.min(displayValue.value.length, lastIndex);
  /* Ctrl / Cmd 是“跳到边界”的修饰键；Alt 组合留给系统，不当快捷键 */
  const boundaryModifier = (event.ctrlKey || event.metaKey) && !event.altKey;
  /* RTL 下视觉上往左其实是往后，左右键含义对调 */
  const isRtl = rootEl.value
    ? getComputedStyle(rootEl.value).direction === "rtl"
    : false;
  const previousKey = isRtl ? "ArrowRight" : "ArrowLeft";
  const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";

  if (event.key === previousKey) {
    event.preventDefault();
    focusSlot(boundaryModifier ? firstIndex : Math.max(firstIndex, index - 1));
    return;
  }
  if (event.key === nextKey) {
    event.preventDefault();
    focusSlot(boundaryModifier ? endTargetIndex : Math.min(lastIndex, index + 1));
    return;
  }
  if (event.key === "Home" || event.key === "ArrowUp") {
    event.preventDefault();
    focusSlot(firstIndex);
    return;
  }
  if (event.key === "End" || event.key === "ArrowDown") {
    event.preventDefault();
    focusSlot(endTargetIndex);
    return;
  }

  if (control.disabled.value || props.readOnly) return;

  /* Ctrl/Cmd+Backspace 一次清空整串，焦点回第一格 */
  if (event.key === "Backspace" && boundaryModifier) {
    event.preventDefault();
    const before = displayValue.value;
    commit("", "keyboard");
    if (before !== "") nextTick(() => focusSlot(firstIndex));
    return;
  }

  if (event.key === "Backspace") {
    event.preventDefault();
    const target = Math.max(firstIndex, index - 1);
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
    if (index < lastIndex) focusSlot(index + 1);
  }
}

function onPaste(event: ClipboardEvent, index: number) {
  if (control.disabled.value || props.readOnly) return;
  /*
   * 先挡住默认粘贴再判断内容：空串或全非法字符时组件不动，浏览器也不能
   * 把原文塞进格子；否则格子里会留着和组件值、表单值都不一致的字符。
   */
  event.preventDefault();
  const pasted = event.clipboardData?.getData("text/plain") ?? "";
  const clean = sanitize(pasted);
  if (clean === "") return;

  const lastIndex = Math.max(props.length - 1, 0);
  replaceAt(index, clean, "paste");
  nextTick(() => focusSlot(Math.min(index + clean.length, lastIndex)));
}

function onFocus(event: FocusEvent, index: number) {
  if (control.disabled.value) return;
  if (index > displayValue.value.length) {
    focusSlot(displayValue.value.length);
    return;
  }
  focused.value = true;
  focusedIndex.value = index;
  (event.target as HTMLInputElement).select();
}

function onBlur(event: FocusEvent) {
  /* 焦点在组内换格不算离开，停靠点别抖 */
  const next = event.relatedTarget as Node | null;
  if (next && rootEl.value?.contains(next)) return;
  focused.value = false;
}

onMounted(() => {
  if (props.autoFocus) nextTick(() => focusSlot(0));
});

const describedBy = computed(() => control.describedBy.value);
const complete = computed(() => displayValue.value.length === props.length);
const inputMode = computed(() =>
  props.type === "numeric" ? "numeric" : "text",
);

/*
 * 控件 id：Field / 显式 id 优先；都没有时自己生成一个。
 * 参考的 Base UI 总会生成 id，后续格 `${id}-2` 与隐藏字段 `${id}-hidden-input`
 * 都靠它；没有 id 时这些钩子全部落空。
 */
const fallbackId = useId();
const controlId = computed(() => control.id.value ?? fallbackId);

function slotId(index: number) {
  const id = controlId.value;
  return index === 0 ? id : `${id}-${index + 1}`;
}

const hiddenInputId = computed(() =>
  props.name == null ? `${controlId.value}-hidden-input` : undefined,
);

/*
 * 浏览器 / 密码管理器更愿意把一次性验证码写进隐藏字段。写进来时要回填可见格，
 * 否则用户看到的是空的、表单值却已经变了。只读和禁用时不收。
 */
function onHiddenInputChange(event: Event) {
  if (control.disabled.value || props.readOnly) return;
  const raw = (event.target as HTMLInputElement).value;
  const next = commit(raw, "input");
  if (next === "") return;
  nextTick(() => focusSlot(Math.min(next.length - 1, props.length - 1)));
}

/* ref 给的是组件实例；把整排根节点和常用命令式接口一起露出，迁移代码不用改走 $el */
defineExpose({
  el: rootEl,
  inputs: inputEls,
  focus: (options?: FocusOptions) => {
    inputEls.value[Math.max(activeIndex.value, 0)]?.focus(options);
  },
  blur: () => {
    /* 只收起组里的焦点，别把页面上别的控件的焦点也弄丢 */
    const active = document.activeElement;
    if (active instanceof HTMLElement && rootEl.value?.contains(active)) {
      active.blur();
    }
  },
});
</script>

<template>
  <div
    ref="rootEl"
    v-bind="$attrs"
    role="group"
    class="ef-otp"
    :class="`ef-otp--${size} ef-otp--${variant}`"
    :data-size="size"
    :data-variant="variant"
    :data-invalid="control.invalid.value ? '' : undefined"
    :data-disabled="control.disabled.value ? '' : undefined"
    :data-readonly="readOnly ? '' : undefined"
    :data-required="control.required.value ? '' : undefined"
    :data-filled="displayValue ? '' : undefined"
    :data-focused="focused ? '' : undefined"
    :data-complete="complete ? '' : undefined"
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
          :data-focused="focused ? '' : undefined"
          :data-complete="complete ? '' : undefined"
          :data-disabled="control.disabled.value ? '' : undefined"
          :data-readonly="readOnly ? '' : undefined"
          :data-required="control.required.value ? '' : undefined"
          :id="slotId(index)"
          :inputmode="inputMode"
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
          :pattern="slotPattern"
          :aria-invalid="
            !control.disabled.value && control.invalid.value ? true : undefined
          "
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
  </div>

  <!-- 表单真正读的是这一串；视觉上的格子只是它的分段。和参考一样放在组外面 -->
  <input
    class="ef-otp__sr"
    type="text"
    :id="hiddenInputId"
    :name="name"
    :value="displayValue"
    :form="form"
    :inputmode="inputMode"
    :minlength="length"
    :maxlength="length"
    :pattern="rootPattern"
    :required="control.required.value"
    :disabled="control.disabled.value"
    :readonly="readOnly"
    autocomplete="one-time-code"
    aria-hidden="true"
    tabindex="-1"
    @change="onHiddenInputChange"
  />
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 一排格子：不许比容器宽，窄了每格等比收窄，高度不变。
 * 布局默认值放进 :where()：特异性降到 0，使用方按参考习惯写 gap-4 / items-end /
 * justify-center 的普通 class 就能盖掉，不用改走内联 style。
 */
:where(.ef-otp) {
  display: flex;
  max-width: 100%;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
}

/* 尺寸档的间距也一样放进 :where()，使用方的 gap-* 才能盖掉 */
:where(.ef-otp--sm) { gap: 0.375rem; }
:where(.ef-otp--md) { gap: 0.5rem; }
:where(.ef-otp--lg) { gap: 0.5rem; }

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
  /* 组本身不带框；系统给容器描边时也不让它抢走格子的线 */
  :where(.ef-otp) { border: 0; }
  /*
   * 只有 sunken 的底边线换成 Highlight；outline 的 ::before 是 inset:-1px 的整框，
   * 铺底色会变成实心方块盖住字符，它的聚焦线只用边框表达。
   */
  .ef-otp--sunken .ef-otp__slot:focus-within::before { background: Highlight; }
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
