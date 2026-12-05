<script lang="ts">
/* 公开类型：和设计规范同名，使用方可以从主入口 import。 */
import type { InputHTMLAttributes } from "vue";

export type InputVariant = "sunken" | "outline";
export type InputSize = "sm" | "md" | "lg";
/*
 * 公开类型：组件自己的 props + 原生 <input> 的属性面。
 * 运行时只注册自有 props；原生属性不进 props，继续经 $attrs 落到里面的 <input>。
 * size / readonly 由组件自己接管，从原生属性里去掉。
 */
type InputNativeProps = Omit<InputHTMLAttributes, "size" | "readonly"> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

export interface InputOwnProps {
  /** sunken 凹陷底 + 一条底边线（默认），outline 四边描边。 */
  variant?: InputVariant;
  /** 32 / 40 / 56px 高。 */
  size?: InputSize;
  /** 错误态：底边线变红，右侧出现菱形图标。放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
  /**
   * 里面 <input> 的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部 input 用这个 prop 命名。
   */
  inputId?: string;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  /** 只读时是否仍显示底边线（默认不显示）。 */
  readonlyLine?: boolean;
  /** 非受控初始值；没有 v-model / 原生 value 时用它起手。 */
  defaultValue?: string | number;
}

/** 公开类型：自有 props + v-model + 原生 input 属性，方便 TSX / h() 使用。 */
export type InputProps = InputOwnProps &
  InputNativeProps & {
    /** v-model 的值。 */
    modelValue?: string | number;
  };
</script>

<script setup lang="ts">
/*
 * 单行输入框。
 *
 * 用法：
 *   <Input v-model="code" placeholder="例如 SEVENTH" />
 *   <Field label="代号" help="两到十二个字母。">
 *     <Input v-model="code" />
 *   </Field>
 *   <Input v-model="q" variant="outline" size="sm">
 *     <template #end>单位</template>
 *   </Input>
 *   <Input default-value="SEVENTH" id="codename" aria-label="代号" />
 *
 * class 给外框；style 与其余属性、v-model 给里面的 <input>。
 * 每个输入框都要有标签：放进 Field，或者自己传 aria-label。
 */
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  watch,
} from "vue";
import { StatusDanger } from "../../icons/StatusDanger";
import { useFieldControl } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<InputOwnProps>(), {
  variant: "sunken",
  size: "md",
  readonly: false,
  /* 保持 undefined，Field 的 required/disabled/invalid 才能传进来 */
  invalid: undefined,
  disabled: undefined,
  required: undefined,
});

const model = defineModel<string | number>();
const attrs = useAttrs();

const rootRef = ref<HTMLDivElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const startRef = ref<HTMLSpanElement | null>(null);
const endRef = ref<HTMLSpanElement | null>(null);
const blankStart = ref(false);
const blankEnd = ref(false);

/* 空白文本节点不算内容：:empty 抓不到它，留着会多出一份槽位内边距 */
function slotIsBlank(element: HTMLElement | null) {
  if (!element) return false;
  return !Array.from(element.childNodes).some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE &&
        (node.textContent ?? "").trim() !== ""),
  );
}

function syncBlankSlots() {
  blankStart.value = slotIsBlank(startRef.value);
  blankEnd.value = slotIsBlank(endRef.value);
}

let slotObserver: MutationObserver | undefined;

onMounted(() => {
  syncBlankSlots();
  /* 原生自定义元素的插槽可能晚于挂载到达，内容变化后重新量一次 */
  slotObserver = new MutationObserver(syncBlankSlots);
  if (rootRef.value) {
    slotObserver.observe(rootRef.value, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
});

onUpdated(syncBlankSlots);
onBeforeUnmount(() => slotObserver?.disconnect());

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

/*
 * 普通 Vue 用法里 id 落到内部 input（和参考一致）；自定义元素上 id 是宿主自己的，
 * 复制给内部 input 会出现重复 id，所以那边只认 inputId。
 */
const nativeId = computed(() => {
  if (isCustomElement) return undefined;
  return typeof attrs.id === "string" ? attrs.id : undefined;
});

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

const inputAttrs = computed(() => {
  const {
    class: _class,
    id: _id,
    value: _value,
    "aria-describedby": _describedBy,
    ...rest
  } = attrs;
  return rest;
});

const rootClasses = computed(() => [
  "ef-input",
  `ef-input--${props.variant}`,
  `ef-input--${props.size}`,
  {
    "is-invalid": control.invalid.value,
    "is-disabled": control.disabled.value,
    "is-readonly": props.readonly && !(props.readonlyLine ?? false),
  },
]);

/* 输入框内部不需要再声明一次 id；模板里用简化名 */
const inputId = computed(() => control.id.value);
const inputDisabled = computed(() => control.disabled.value);
const inputRequired = computed(() => control.required.value);
const inputInvalid = computed(() => control.invalid.value);

/* 没有 v-model 时：原生 value 优先于 defaultValue，只作为第一笔内容 */
const nativeValue =
  attrs.value === undefined || attrs.value === null
    ? undefined
    : String(attrs.value);
const inputValue = ref(
  String(model.value ?? nativeValue ?? props.defaultValue ?? ""),
);

/* 父级 v-model 换值（含清空）时同步到本地 */
watch(model, (next) => {
  if (next !== undefined) inputValue.value = String(next);
});

/* 里面直接用 v-model：中文组合输入由 Vue 的 v-model 指令收口 */
const value = computed({
  get: () => inputValue.value,
  set: (next: string) => {
    inputValue.value = next;
    model.value = next;
  },
});

/* 命令式 API（focus / select / setSelectionRange）都通过内部的 input 暴露 */
defineExpose({ input: inputRef });
</script>

<template>
  <div
    ref="rootRef"
    :class="[rootClasses, $attrs.class]"
    :data-variant="variant"
    :data-size="size"
    :data-invalid="inputInvalid ? '' : undefined"
  >
    <span
      ref="startRef"
      class="ef-input__start"
      :class="{ 'is-blank': blankStart }"
    ><slot name="start" /></span>

    <input
      ref="inputRef"
      v-bind="inputAttrs"
      v-model="value"
      :id="inputId"
      :disabled="inputDisabled"
      :required="inputRequired"
      :readonly="readonly"
      :aria-invalid="inputInvalid || undefined"
      :aria-describedby="control.describedBy.value"
      class="ef-input__element"
    />

    <StatusDanger
      v-if="inputInvalid"
      :size="size === 'sm' ? 14 : size === 'lg' ? 20 : 16"
      class="ef-input__invalid"
    />

    <span
      ref="endRef"
      class="ef-input__end"
      :class="{ 'is-blank': blankEnd }"
    ><slot name="end" /></span>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 外框：可聚焦的是里面的 input，焦点环画在外框上 */
.ef-input {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  color: var(--ef-ink);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;
}

.ef-input--sm { height: 2rem; font-size: var(--ef-text-sm); line-height: 1.4; }
.ef-input--md { height: 2.5rem; font-size: var(--ef-text-base); line-height: 1.6; }
.ef-input--lg { height: 3.5rem; font-size: var(--ef-text-lg); line-height: 1.2; }

/* sunken：凹陷底 + 2px 底边线 */
.ef-input--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

/* outline：四边 1px 描边，放在凹陷底色的区域里时用 */
.ef-input--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 聚焦线：从左往右擦出，300ms；收起 200ms */
.ef-input::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-input--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}

.ef-input--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}

.ef-input:focus-within::before,
.ef-input:has([data-popup-open])::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

/* 悬停只属于可编辑的正常态：错误 / 禁用 / 只读各有自己的边线 */
.ef-input--sunken:hover:not(:focus-within):not(.is-invalid):not(.is-disabled):not(.is-readonly) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-input--outline:hover:not(:focus-within):not(.is-invalid):not(.is-disabled):not(.is-readonly) {
  border-color: var(--ef-ink-secondary);
}

/* 只读：没有底和线，尺寸不变；写在错误 / 禁用之前，后两者仍能覆盖 */
.ef-input.is-readonly {
  border-color: transparent;
  background: transparent;
}

/* 错误：底线变红；聚焦线不画，只留焦点环 */
.ef-input.is-invalid { border-color: var(--ef-danger); }

/* 禁用 */
.ef-input.is-disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}

/* 不可编辑的状态都不画那条“正在输入”的墨线 */
.ef-input.is-invalid::before,
.ef-input.is-disabled::before,
.ef-input.is-readonly::before { display: none; }

.ef-input__element {
  min-width: 0;
  flex: 1;
  height: 100%;
  border: 0 solid;
  /* 与参考的 outline-none 对齐：宽度沿用 UA 的 3px，样式明确为 none，不画出来 */
  outline: 3px none currentColor;
  background: transparent;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  color: inherit;
}
.ef-input__element::placeholder { color: var(--ef-ink-tertiary); }
.ef-input__element:disabled { cursor: not-allowed; }
.ef-input__element:disabled::placeholder { color: var(--ef-ink-disabled); }

.ef-input__start,
.ef-input__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  color: var(--ef-ink-secondary);
}

/* 空槽位不占位置；空白文本节点由脚本补 is-blank，晚到的原生插槽也算 */
.ef-input__start:empty,
.ef-input__end:empty,
.ef-input__start.is-blank,
.ef-input__end.is-blank {
  display: none;
}

.ef-input__start { padding-left: 0.75rem; }
.ef-input__end {
  padding-right: 0.75rem;
  font-size: var(--ef-text-sm);
}
/* 参考只在错误态给 end 加 8px 左间距，正常态由 input 的 pr-2 提供 */
.ef-input.is-invalid .ef-input__end:not(:empty):not(.is-blank) { padding-left: 0.5rem; }

.ef-input__invalid {
  flex-shrink: 0;
  margin-right: 0.75rem;
  color: var(--ef-danger);
}
/* 右侧还有内容时，把右边距让给 end 的 padding */
.ef-input__invalid:has(+ .ef-input__end:not(:empty):not(.is-blank)) { margin-right: 0; }

/* 有左/右内容时，输入框对应的留白收窄；没有就回到默认的 12px */
.ef-input:has(.ef-input__start:not(:empty):not(.is-blank)) .ef-input__element {
  padding-left: 0.5rem;
}
.ef-input:has(.ef-input__end:not(:empty):not(.is-blank)) .ef-input__element,
.ef-input:has(.ef-input__invalid) .ef-input__element {
  padding-right: 0.5rem;
}

@media (forced-colors: active) {
  /* 只读的透明边线会被系统显形；写成页面色，和可编辑的框区分开 */
  .ef-input.is-readonly:not(.is-disabled):not(.is-invalid) { border-color: Canvas; }
  /* 只有 sunken 的底边线换成 Highlight；outline 的 ::before 只有边框，铺底会盖住输入区 */
  .ef-input--sunken:focus-within::before { background: Highlight; }
  .ef-input__element:disabled { color: GrayText; }
  .ef-input__invalid { color: CanvasText; }
}
</style>
