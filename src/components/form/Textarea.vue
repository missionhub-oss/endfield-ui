<script lang="ts">
/** 多行文本的两种画法：凹陷底 + 底边线，或四边描边。 */
export type TextareaVariant = "sunken" | "outline";

/*
 * 公开自有 props。运行时只注册这些字段；原生 <textarea> 属性继续经 $attrs
 * 落到里面的控件。不要写成 `interface TextareaOwnProps extends 导入的原生属性类型`：
 * @vue/compiler-sfc 会把整段运行时 props 丢掉（见 src/props-contract.test.ts）。
 */
export interface TextareaOwnProps {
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
  modelValue?: string | number;
  /** 受控值：没有 v-model 时使用；后续变化会同步进输入区，和参考的 value 对齐。 */
  value?: string | number;
  /** 非受控初始值；没有 v-model / value 时用它起手，并作为表单 reset 的默认值。 */
  defaultValue?: string | number;
  /**
   * 里面 <textarea> 的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部控件用这个 prop 命名。
   */
  textareaId?: string;
  /** 外部说明；和 Field 的 help / error 合并后写到 textarea 的 aria-describedby。 */
  ariaDescribedby?: string;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
}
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
 *   <Textarea :value="draft" />           // 没有 v-model 时 value 是受控值，后续变化会同步
 *   <Textarea id="note" ... />            // Vue：id 落到内部 textarea
 *   <ef-textarea textarea-id="note" ...>  // 原生：宿主 id 自己留着
 *
 * class 给外框；style 与其余属性给里面的 <textarea>。
 * 字数默认不显示；showCount 打开后，有 maxLength 时写成 “12 / 200”。
 * defaultValue 同时写成 DOM 默认值，带 <form> 的表单重置会回到它。
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  watch,
} from "vue";
import { useFieldControl } from "../../composables/useField";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TextareaOwnProps>(), {
  variant: "sunken",
  showCount: false,
  rows: 3,
  readonly: false,
  /* 保持 undefined，Field 的 required/disabled/invalid 才能传进来 */
  disabled: undefined,
  required: undefined,
  invalid: undefined,
});

const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const attrs = useAttrs();
const textareaEl = ref<HTMLTextAreaElement | null>(null);

/* isCE 只在原生自定义元素里为 true；宿主上的 id 属于宿主，不能复制给内部控件 */
const isCustomElement = useIsCustomElement();

/* 普通 Vue 用法里手写的 id 仍落到内部 textarea（和参考一致） */
const nativeId = computed(() =>
  isCustomElement ? undefined : typeof attrs.id === "string" ? attrs.id : undefined,
);

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，disabled / invalid 等动态传入才会跟着变。
 * textareaId / id 显式给出时优先于 Field 生成的 id（参考的 id prop 也是这个顺序）。
 */
const control = useFieldControl({
  get id() {
    return props.textareaId ?? nativeId.value;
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
    /*
     * 原生自定义元素会把 attribute 名 camelize 成 ariadescribedby；
     * 声明了 ariaDescribedby prop 后它从 props 进来，两个落点都读一遍兜底。
     */
    const direct =
      props.ariaDescribedby ??
      (attrs["aria-describedby"] as string | undefined) ??
      (attrs.ariadescribedby as string | undefined);
    return direct;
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

/* 初值优先级与参考一致：v-model > value > defaultValue；数字统一转成字符串 */
const innerValue = ref(
  String(props.modelValue ?? props.value ?? props.defaultValue ?? ""),
);

/* 父级 v-model 换值（含清空）时同步到本地，字数才会跟着变 */
watch(
  () => props.modelValue,
  (next) => {
    if (next === undefined) return;
    innerValue.value = String(next);
  },
);

/* 受控 value（含原生 setAttribute('value')）后来变化也要同步，不能只读初值 */
watch(
  () => props.value,
  (next) => {
    if (next === undefined || props.modelValue !== undefined) return;
    innerValue.value = String(next);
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

/*
 * textarea 的 DOM 默认值来自它的文本内容，不是 attribute；v-model 只写当前值，
 * 所以 defaultValue 要单独写到元素上，带 <form> 的重置才能回到预填内容。
 */
function applyDefaultValue() {
  const el = textareaEl.value;
  if (!el) return;
  const next = String(props.defaultValue ?? "");
  if (el.defaultValue === next) return;
  el.defaultValue = next;
  /* 有些实现写默认值时会顺带改当前值；当前内容以 innerValue 为准，写回去 */
  el.value = innerValue.value;
}

let resetForm: HTMLFormElement | null = null;
let resetTimer: ReturnType<typeof setTimeout> | undefined;

function readAfterReset() {
  const el = textareaEl.value;
  if (!el || el.value === innerValue.value) return;
  innerValue.value = el.value;
  /* v-model 父级也要知道内容被表单重置了，否则它的值会停在重置前 */
  emit("update:modelValue", el.value);
}

/*
 * reset 事件派发时浏览器还没恢复默认值；先排一个微任务，
 * 再用宏任务兜底（部分实现把恢复动作放在事件默认行为之后）。
 */
function syncAfterReset() {
  queueMicrotask(readAfterReset);
  clearTimeout(resetTimer);
  resetTimer = setTimeout(readAfterReset, 0);
}

function syncFormResetListener() {
  const form = textareaEl.value?.form ?? null;
  if (form === resetForm) return;
  resetForm?.removeEventListener("reset", syncAfterReset);
  resetForm = form;
  resetForm?.addEventListener("reset", syncAfterReset);
}

onMounted(() => {
  applyDefaultValue();
  /* 表单可能在挂载后才关联控件；挂载时按当时的结果挂一次监听 */
  syncFormResetListener();
});

/* form 属性 / DOM 位置可能后来才变，更新时轻量核对一次；没变直接返回 */
onUpdated(syncFormResetListener);

onBeforeUnmount(() => {
  resetForm?.removeEventListener("reset", syncAfterReset);
  resetForm = null;
  clearTimeout(resetTimer);
  resetTimer = undefined;
});

/* defaultValue 后来变化时重写默认值；不传时清空，与参考的 defaultValue 语义一致 */
watch(
  () => props.defaultValue,
  () => applyDefaultValue(),
);

/* 外框拿 class；id 由 :id 统一绑定，value / maxlength / aria-describedby 也各有显式落点 */
const textareaAttrs = computed(() => {
  const {
    class: _class,
    id: _id,
    value: _value,
    maxlength: _maxlength,
    "aria-describedby": _describedBy,
    ariadescribedby: _describedByCamel,
    ...rest
  } = attrs;
  return rest;
});

const length = computed(() => value.value.length);
const hasCount = computed(() => props.showCount);

/* 父组件拿到的 ref 对着里面的 textarea，可以 focus / select / 选中范围 */
const exposedApi = {
  textarea: textareaEl,
  focus: (options?: FocusOptions) => textareaEl.value?.focus(options),
  blur: () => textareaEl.value?.blur(),
  select: () => textareaEl.value?.select(),
  setSelectionRange: (
    start: number,
    end: number,
    direction?: "forward" | "backward" | "none",
  ) => textareaEl.value?.setSelectionRange(start, end, direction),
};

/*
 * 参考的 ref 直接是 <textarea>。Vue 的 expose 不能交裸元素（命令要留着），
 * 所以补一层只读转发：ref.value.scrollHeight / selectionStart / value 照常读，
 * 元素方法绑定回元素本身，避免原生方法丢了 this。
 */
type TextareaExpose = typeof exposedApi &
  Pick<
    HTMLTextAreaElement,
    | "value"
    | "defaultValue"
    | "textLength"
    | "selectionStart"
    | "selectionEnd"
    | "selectionDirection"
    | "scrollHeight"
    | "scrollTop"
    | "scrollWidth"
    | "form"
    | "validity"
  >;

const exposed = new Proxy(exposedApi, {
  get(target, key, receiver) {
    if (Reflect.has(target, key)) return Reflect.get(target, key, receiver);
    const el = textareaEl.value;
    if (!el || typeof key === "symbol") return undefined;
    const next = Reflect.get(el, key);
    return typeof next === "function" ? next.bind(el) : next;
  },
  /* ref.value.value = "…" 要真的改内容并同步 v-model，不能只落在包装对象上 */
  set(target, key, next, receiver) {
    if (Reflect.has(target, key) || key === "textarea" || typeof key === "symbol") {
      return Reflect.set(target, key, next, receiver);
    }
    if (key === "value") {
      value.value = String(next ?? "");
      return true;
    }
    const el = textareaEl.value;
    if (!el) return false;
    Reflect.set(el, key, next);
    return true;
  },
  /* Vue 的 exposeProxy 先用 `key in exposed` 判断，元素字段也要在 has 里认 */
  has(target, key) {
    if (Reflect.has(target, key)) return true;
    const el = textareaEl.value;
    if (!el || typeof key === "symbol") return false;
    return key in el;
  },
}) as TextareaExpose;

defineExpose(exposed);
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
  line-height: var(--ef-text-base--line-height);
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
  font-feature-settings: "tnum" 1;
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
