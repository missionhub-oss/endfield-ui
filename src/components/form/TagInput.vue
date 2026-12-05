<script lang="ts">
/*
 * TagInput 的公开类型。
 *
 * 没加成的原因只有三种：已经有了、到了上限、没过 validate。
 * labels 里是读屏听到的句子；演示里把 onReject 翻成可见的状态条。
 */
import type { InputHTMLAttributes } from "vue";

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

export type TagInputOwnProps = {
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
  /** 原生 HTML 的小写写法；与 readOnly 等价。 */
  readonly?: boolean;
  required?: boolean;
  removeLabel?: (tag: string) => string;
  labels?: Partial<TagInputLabels>;
  /** 里面 <input> 的 id。别用 `id`：自定义元素上会和宿主撞 id。 */
  inputId?: string;
  placeholder?: string;
};

/* 其余原生 input 属性原样给里面的 <input>，类型上也接上 */
export type TagInputProps = TagInputOwnProps &
  Omit<
    InputHTMLAttributes,
    | keyof TagInputOwnProps
    | "defaultValue"
    | "max"
    | "size"
    | "type"
    | "value"
    | "readonly"
  >;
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
 * class 给外框，style 与其余属性给里面的 input；里面的 input 用 inputId 命名。
 * ref 拿到的是组件实例：命令式操作用 ref.value.input，或 ref.value.focus / blur / select。
 */
import {
  computed,
  onMounted,
  onUnmounted,
  onUpdated,
  ref,
  useAttrs,
  useId,
  watch,
} from "vue";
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
    readonly?: boolean;
    required?: boolean;
    removeLabel?: (tag: string) => string;
    labels?: Partial<TagInputLabels>;
    inputId?: string;
    placeholder?: string;
  }>(),
  {
    variant: "sunken",
    size: "md",
    separators: () => [",", "，"],
    commitOnBlur: true,
    readOnly: false,
    /* 原生小写写法不设默认，交给 readOnly 决定 */
    readonly: undefined,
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

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，挂载后切换 disabled / invalid / required
 * 或换 inputId / aria-describedby 才会跟着变。
 */
const control = useFieldControl({
  get id() {
    return props.inputId;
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

const [tags, setTags] = useControllableState<string[]>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? [],
  onChange: (next) => emit("update:modelValue", next),
});

/* --- 退场与补位：删掉的小块先留着把淡出走完 ---------------------- */

type TagEntry = { key: string; leaving: boolean };
type Place = { left: number; top: number; width: number; height: number };

/** 一排里超过这么多项就不补位：量不过来，也看不清谁去了哪 */
const FLIP_LIMIT = 50;

const entries = ref<TagEntry[]>([]);
const addedKeys = ref<ReadonlySet<string>>(new Set());
let knownKeys: string[] = [];
let addedInitialised = false;

const sameKeys = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((key, index) => key === b[index]);

/**
 * 现在的那几项按现在的顺序；走着的插回它原来挨着的那一项后面。
 * `keep` 是这一次新走的要不要留——整批换掉时不留。
 */
function mergeEntries(
  before: readonly TagEntry[],
  keys: readonly string[],
  keep: boolean,
): TagEntry[] {
  const now = new Set(keys);
  const result: TagEntry[] = keys.map((key) => ({ key, leaving: false }));
  let anchor: string | null = null;
  for (const entry of before) {
    if (now.has(entry.key)) {
      anchor = entry.key;
      continue;
    }
    if (!entry.leaving && !keep) continue;
    const at = anchor === null ? -1 : result.findIndex((item) => item.key === anchor);
    result.splice(at + 1, 0, { key: entry.key, leaving: true });
    anchor = entry.key;
  }
  return result;
}

watch(
  tags,
  (next, previous) => {
    if (sameKeys(previous ?? [], next)) return;
    const before = previous ?? [];
    // 同时有加进来的：这是“换了一批”，旧的直接换，不留在那里收
    const grew = next.some((key) => !before.includes(key));
    entries.value = mergeEntries(
      entries.value,
      next,
      next.length < FLIP_LIMIT && !grew,
    );
  },
  { immediate: true, flush: "sync" },
);

/* 后来加进来的淡入；一开始就在的不在载入时播一遍 */
watch(
  tags,
  (next) => {
    if (!addedInitialised) {
      addedInitialised = true;
      knownKeys = [...next];
      return;
    }
    const before = new Set(knownKeys);
    const previous = addedKeys.value;
    addedKeys.value = new Set(
      next.filter((key) => !before.has(key) || previous.has(key)),
    );
    knownKeys = [...next];
  },
  { immediate: true, flush: "sync" },
);

const PIN = ["left", "top", "width", "height"] as const;
const HELD = [...PIN, "display"] as const;
const pinned = new WeakSet<HTMLElement>();
const seen = new Map<HTMLElement, Place>();
const leaveWaiters = new Map<string, () => void>();
let containerHeight = 0;
let settle: (() => void) | null = null;
let resizeObserver: ResizeObserver | undefined;

const px = (value: number) => `${Math.round(value * 100) / 100}px`;

/** 元素眼下挂着的位移：补位滑到一半时不是 0 */
function flight(node: Element): [number, number] {
  const value = getComputedStyle(node).translate;
  if (!value || value === "none") return [0, 0];
  const [x = 0, y = 0] = value
    .split(" ")
    .map((part) => Number.parseFloat(part) || 0);
  return [x, y];
}

/** 把写上去的内联样式撤干净 */
function unset(node: HTMLElement, names: readonly string[]) {
  for (const name of names) node.style.removeProperty(name);
  if (node.getAttribute("style") === "") node.removeAttribute("style");
}

const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity; // 循环动画等不到头，不等

/** 等元素上正在跑的、有尽头的过渡与动画走完；没有就当场调 */
function afterMotion(node: Element | null, done: () => void): () => void {
  let live = true;
  const finish = () => {
    if (live) done();
  };
  const running =
    typeof node?.getAnimations === "function" ? node.getAnimations().filter(ends) : [];
  if (running.length === 0) {
    finish();
  } else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(finish);
  }
  return () => {
    live = false;
  };
}

/**
 * 量一遍、记下来。这一次有一项刚走，就补位：走的钉在原处，
 * 其余挪了地方的先摆回旧位置再撤掉——撤的那一下滑回原位；
 * 容器因此变矮了的话，高度也从原来的收到新的。
 */
function arrange(node: HTMLElement) {
  const items = [...node.children] as HTMLElement[];
  const leaving = (item: Element) => item.hasAttribute("data-leaving");
  // 走到一半又回来了的：往它上面写过的撤掉
  for (const item of items) {
    if (leaving(item) || !pinned.has(item)) continue;
    pinned.delete(item);
    unset(item, HELD);
  }

  const box = node.getBoundingClientRect();
  // 量不到或者项太多：不做，刚走的也不留，照旧直接消失
  if (
    box.width === 0 ||
    box.height === 0 ||
    items.filter((item) => !leaving(item)).length > FLIP_LIMIT
  ) {
    seen.clear();
    containerHeight = 0;
    for (const item of items) {
      if (!leaving(item) || pinned.has(item)) continue;
      pinned.add(item);
      item.style.setProperty("display", "none");
    }
    return;
  }

  // 祖先带缩放时，量到的矩形是放大过的：折回排版的尺寸
  const laid = Number.parseFloat(getComputedStyle(node).width);
  const scale = laid > 0 ? box.width / laid : 1;

  // 先全部量完再动手写
  const gone: [HTMLElement, Place | undefined][] = [];
  const moved: [HTMLElement, number, number][] = [];
  const next: [HTMLElement, Place][] = [];
  for (const item of items) {
    const before = seen.get(item);
    if (leaving(item)) {
      if (!pinned.has(item)) gone.push([item, before]);
      continue;
    }
    const rect = item.getBoundingClientRect();
    const [x, y] = flight(item);
    const place = {
      left:
        (rect.left - box.left) / scale - node.clientLeft + node.scrollLeft - x,
      top: (rect.top - box.top) / scale - node.clientTop + node.scrollTop - y,
      width: rect.width / scale,
      height: rect.height / scale,
    };
    next.push([item, place]);
    if (!before) continue;
    // 眼前的位置离新的排版位置有多远
    const dx = before.left + x - place.left;
    const dy = before.top + y - place.top;
    if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) moved.push([item, dx, dy]);
  }
  seen.clear();
  for (const [item, place] of next) seen.set(item, place);

  // 容器眼前有多高。高度正收到一半时，量到的就是收到一半的那个数
  const tall = box.height / scale;
  const shrinking = settle !== null;
  const from = shrinking ? tall : containerHeight;
  if (!shrinking) containerHeight = tall;

  // 只在有一项刚走的那一次补位
  if (gone.length === 0) return;

  for (const [item, place] of gone) {
    pinned.add(item);
    if (place) {
      for (const name of PIN) item.style.setProperty(name, px(place[name]));
    } else {
      // 没记过它的位置（刚加进来就走了）：钉不住，不留在画面上
      item.style.setProperty("display", "none");
    }
  }

  // 少了一行，容器就矮了：高度也跟着收，后面的内容不会跳一下
  settle?.();
  settle = null;
  node.style.setProperty("transition", "none");
  node.style.removeProperty("min-height");
  const to = node.getBoundingClientRect().height / scale;
  containerHeight = to;
  const shrink = from - to >= 0.5;
  if (shrink) node.style.setProperty("min-height", px(from));

  for (const [item, dx, dy] of moved) {
    item.style.setProperty("transition", "none");
    item.style.setProperty("translate", `${px(dx)} ${px(dy)}`);
  }
  // 让“还在旧位置上”这一下落定，再撤掉：撤的那一下由过渡滑回原位
  node.getBoundingClientRect();
  for (const [item] of moved) unset(item, ["transition", "translate"]);
  node.style.removeProperty("transition");
  if (shrink) {
    node.style.setProperty("min-height", px(to));
    settle = afterMotion(node, () => {
      settle = null;
      unset(node, ["min-height"]);
    });
  } else {
    unset(node, ["min-height"]);
  }
}

/** 走着的等一次：它身上的退场走完就拿掉；又加回来的就取消等待 */
function scheduleLeaves() {
  for (const [key, cancel] of [...leaveWaiters]) {
    const entry = entries.value.find((item) => item.key === key);
    if (!entry?.leaving) {
      cancel();
      leaveWaiters.delete(key);
    }
  }

  const leavingEntries = entries.value.filter((entry) => entry.leaving);
  const nodes = [
    ...(rowRef.value?.querySelectorAll<HTMLElement>("[data-leaving]") ?? []),
  ];
  for (const entry of leavingEntries) {
    if (leaveWaiters.has(entry.key)) continue;
    const node = nodes[leavingEntries.indexOf(entry)] ?? null;
    let finished = false;
    const cancel = afterMotion(node, () => {
      finished = true;
      leaveWaiters.delete(entry.key);
      entries.value = entries.value.filter(
        (item) => !(item.leaving && item.key === entry.key),
      );
    });
    if (!finished) leaveWaiters.set(entry.key, cancel);
  }
}

const labels = computed<TagInputLabels>(() => ({
  ...defaultLabels,
  ...props.labels,
}));

const summaryId = useId();
const inputRef = ref<HTMLInputElement>();
const boxRef = ref<HTMLElement>();
const rowRef = ref<HTMLElement>();
const text = ref("");
const flash = ref<string>();
const message = ref("");
/* 删掉一个之后焦点落到哪：等这一次渲染落地，再交给旁边那个 */
const pendingFocus = ref<number | "input" | null>(null);

const full = computed(
  () => props.max !== undefined && tags.value.length >= props.max,
);
/* readOnly 是组件写法，readonly 是原生 HTML 写法；两个都认 */
const isReadOnly = computed(() => props.readOnly || Boolean(props.readonly));
const editable = computed(
  () => !control.disabled.value && !isReadOnly.value,
);

/* class 给外框；style 与其余属性原样给里面的 input（和参考一致） */
const boxAttrs = computed(() => ({ class: attrs.class }));

const inputAttrs = computed(() => {
  const {
    class: _class,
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
  // 同一个词还在闪：让第一次的 400ms 走完，不重新起算
  if (flash.value === tag) return;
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
  // 退场中的小块没有 data-tag：看到的只有还在的
  const buttons = boxRef.value?.querySelectorAll<HTMLButtonElement>(
    "[data-tag] button",
  );
  const button = buttons?.[Math.min(index, (buttons?.length ?? 1) - 1)];
  if (button) button.focus();
  else inputRef.value?.focus();
}

/** 这一次渲染已经落地：旁边那个小块才是“旁边那个”，当场交出去 */
function settleFocus() {
  const target = pendingFocus.value;
  if (target === null) return;
  pendingFocus.value = null;
  if (target === "input") inputRef.value?.focus();
  else focusChip(target);
}

function remove(index: number, focus: number | "input") {
  const tag = tags.value[index];
  if (tag === undefined) return;

  pendingFocus.value = focus;
  setTags(tags.value.filter((_, position) => position !== index));
  message.value = labels.value.removed(tag);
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
  // 使用方的处理器先跑：它拦下的这一次不再拆
  if (event.defaultPrevented || !editable.value) return;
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

/* 点框里空着的地方也是点输入框；只读时也一样，里面的字仍可选中 */
function onBoxMouseDown(event: MouseEvent) {
  if ((event.target as Element).closest("button, input")) return;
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

/* 每次 DOM 落地量一遍；删掉的那一块等它的退场走完再拿掉 */
onMounted(() => {
  const node = rowRef.value;
  if (node) arrange(node);
  if (!node || typeof ResizeObserver === "undefined") return;
  resizeObserver = new ResizeObserver(() => {
    if (rowRef.value) arrange(rowRef.value);
  });
  resizeObserver.observe(node);
});

onUpdated(() => {
  const node = rowRef.value;
  if (node) arrange(node);
  scheduleLeaves();
  settleFocus();
});

onUnmounted(() => {
  settle?.();
  settle = null;
  resizeObserver?.disconnect();
  for (const cancel of leaveWaiters.values()) cancel();
  leaveWaiters.clear();
});

/*
 * 父组件拿到的 ref 是组件实例，不是元素：里面的 <input> 在 .input 上，
 * 常用命令（focus / blur / select / setSelectionRange）直接转发过去。
 * 原生 <ef-tag-input> 上同样能用 el.input / el.focus(options)。
 */
defineExpose({
  input: inputRef,
  focus: (options?: FocusOptions) => inputRef.value?.focus(options),
  blur: () => inputRef.value?.blur(),
  select: () => inputRef.value?.select(),
  setSelectionRange: (
    start: number,
    end: number,
    direction?: "forward" | "backward" | "none",
  ) => inputRef.value?.setSelectionRange(start, end, direction),
});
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
    :data-readonly="isReadOnly ? '' : undefined"
    @mousedown="onBoxMouseDown"
  >
    <div ref="rowRef" class="ef-tag-input__row">
      <span
        v-for="entry in entries"
        :key="entry.key"
        :data-tag="entry.leaving ? undefined : ''"
        :data-leaving="entry.leaving ? '' : undefined"
        :data-flash="flash === entry.key && !entry.leaving ? '' : undefined"
        :aria-hidden="entry.leaving || undefined"
        :inert="entry.leaving || undefined"
        class="ef-tag-input__chip"
        :class="{
          'is-readonly': !editable,
          'is-entering': addedKeys.has(entry.key) && !entry.leaving,
        }"
      >
        <span class="ef-tag-input__chip-label">{{ entry.key }}</span>
        <button
          v-if="editable"
          type="button"
          tabindex="-1"
          class="ef-tag-input__chip-remove"
          :class="{ 'is-flash': flash === entry.key }"
          :aria-label="removeLabel(entry.key)"
          @click="removeOnClick($event, tags.indexOf(entry.key))"
          @keydown="onChipKeyDown($event, tags.indexOf(entry.key))"
        >
          <Close :size="12" />
        </button>
      </span>

      <input
        ref="inputRef"
        v-bind="inputAttrs"
        :id="control.id.value"
        type="text"
        :value="text"
        :disabled="control.disabled.value"
        :readonly="isReadOnly"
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
        data-count=""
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

    <template v-if="name !== undefined">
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
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;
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

/* 错误、禁用、只读时不画聚焦墨线：那时边线已经是别的意思 */
.ef-tag-input:not([data-disabled]):not([data-invalid]):not([data-readonly]):focus-within::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

.ef-tag-input--sunken:not([data-disabled]):not([data-invalid]):not([data-readonly]):hover:not(:focus-within) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-tag-input--outline:not([data-disabled]):not([data-invalid]):not([data-readonly]):hover:not(:focus-within) {
  border-color: var(--ef-ink-secondary);
}

/* 只读：没有底和线，尺寸不变 */
.ef-tag-input[data-readonly] {
  border-color: transparent;
  background: transparent;
}

/* 错误压过只读；禁用压过一切 */
.ef-tag-input[data-invalid]:not([data-disabled]) { border-color: var(--ef-danger); }

.ef-tag-input[data-disabled] {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}
.ef-tag-input[data-disabled]::before { display: none; }

/* --- 一行标签 + 输入框 --------------------------------------------- */
/* row 不设常驻 min-height：三档高度由外框撑起，单行才能跟着外框垂直居中；
   多行时 row 自己长高。收缩动画期间的内联 min-height 由 arrange() 临时写，
   align-content: flex-start 只在那一段让行靠上排，空出的高度留在底下。 */
.ef-tag-input__row {
  position: relative;
  isolation: isolate;
  display: flex;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
  /* 换行后各行靠上排；单行时这里没有余量，不会被这条规则顶偏 */
  align-content: flex-start;
  align-items: center;
  gap: 0.25rem;
  overflow-y: clip;
  padding: 0.25rem 0 0.25rem 0.5rem;
  /* 少了一行时由补位量着收高度 */
  transition: min-height var(--ef-duration-fast) var(--ef-ease-standard);
}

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
  transition: translate var(--ef-duration-fast) var(--ef-ease-standard);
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
  line-height: 1.4;
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);

  @media (forced-colors: active) {
    border: 1px solid ButtonText;
  }
}

.ef-tag-input--sm .ef-tag-input__chip {
  height: 1.25rem;
  font-size: var(--ef-text-xs);
  line-height: 1.25;
}
.ef-tag-input--lg .ef-tag-input__chip {
  height: 2rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
}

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
.ef-tag-input__chip.is-entering {
  animation: ef-fade-in var(--ef-duration-fast) var(--ef-ease-exit) both;
}

/* 走的那一块：脱离排版，钉在原处淡出；点不到、读屏也读不到 */
.ef-tag-input__chip[data-leaving] {
  position: absolute;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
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
  line-height: 1.25;
  color: var(--ef-ink-secondary);
  @include tabular;
}

.ef-tag-input__count.is-full { color: var(--ef-ink); }

.ef-tag-input__count.is-disabled { color: var(--ef-ink-disabled); }

.ef-tag-input__sr { @include sr-only; }

@media (forced-colors: active) {
  /* 只有 sunken 的聚焦线是一条铺满的底边；outline 的 ::before 是整圈边框，不能铺底 */
  .ef-tag-input--sunken:focus-within::before { background: Highlight; }
  /* 只读的透明边线会被系统重新画出来：写成页面色，和能填的区分开 */
  .ef-tag-input[data-readonly]:not([data-disabled]):not([data-invalid]) {
    border-color: Canvas;
  }
  .ef-tag-input__invalid { color: CanvasText; }
  .ef-tag-input[data-disabled] .ef-tag-input__chip {
    border-color: GrayText;
    color: GrayText;
  }
  .ef-tag-input__count.is-disabled { color: GrayText; }
  .ef-tag-input__chip[data-flash] {
    outline: 2px solid Highlight;
  }
}
</style>
