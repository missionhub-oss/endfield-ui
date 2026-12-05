<script lang="ts">
/*
 * Combobox：能打字的下拉。选项多到要找时用它；只有几项时用 Select。
 * 值只能是选项里有的——它不是“带建议的输入框”。
 *
 * 用法：
 *   <Combobox v-model="station" :items="stations" placeholder="输入站名或编号" />
 *   <Field label="站点"><Combobox v-model="station" :items="stations" /></Field>
 *   <Combobox v-model="picked" multiple :items="stationGroups" />
 *   <Combobox :items="results" :filter="false" :loading="pending" @input-value-change="search" />
 *
 * 选项的值是字符串；label 既是显示文字，也是本地检索的对象。
 * keywords 只参与检索，不显示：编号、缩写、旧称放这里。
 */
export type ComboboxSize = "sm" | "md" | "lg";
export type ComboboxVariant = "sunken" | "outline";
export type ComboboxPanelVariant = "plain" | "strong";

export type ComboboxOption = {
  value: string;
  label: string;
  keywords?: readonly string[];
  disabled?: boolean;
};

export type ComboboxOptionGroup = {
  label: string;
  items: readonly ComboboxOption[];
};

type ComboboxBaseProps = {
  /** 选项，或者 { label, items } 的分组。分组和不分组不要混着传。 */
  items: readonly ComboboxOption[] | readonly ComboboxOptionGroup[];
  placeholder?: string;
  name?: string;
  variant?: ComboboxVariant;
  size?: ComboboxSize;
  panelVariant?: ComboboxPanelVariant;
  emptyText?: string;
  loading?: boolean;
  loadingText?: string;
  /** 关掉本地筛选：items 给什么就显示什么，配合 input-value-change 做远程检索。 */
  filter?: boolean;
  clearLabel?: string;
  toggleLabel?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  /**
   * 里面 <input> 的 id。不要叫 `id`：自定义元素上 `id` 是原生属性，
   * Vue 会警告 prop 冲突，宿主和内部 input 还会共用一个 id。
   */
  inputId?: string;
};

export type ComboboxSingleProps = ComboboxBaseProps & {
  multiple?: false;
  /** 清除之后是 null。 */
  modelValue?: string | null;
  defaultValue?: string | null;
};

export type ComboboxMultipleProps = ComboboxBaseProps & {
  /** 可以选多项：值是数组，已选项在框里排成小块。 */
  multiple: true;
  modelValue?: string[];
  defaultValue?: string[];
  /** 小块上删除叉的可访问名称，默认“移除某某”。 */
  removeLabel?: (label: string) => string;
};

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;
</script>

<script setup lang="ts">
/*
 * 组合框：一个能打字的下拉。选项多到要找时用它；只有几项时用 Select。
 * 值只能是选项里有的——它不是“带建议的输入框”。
 *
 * 用法：
 *   <Combobox v-model="station" :items="stations" placeholder="输入站名或编号" />
 *   <Field label="站点"><Combobox v-model="station" :items="stations" /></Field>
 *   <Combobox v-model="picked" multiple :items="stationGroups" />
 *   <Combobox :items="results" :filter="false" :loading="pending" @input-value-change="search" />
 *
 * 搜索、焦点、键盘、定位、typeahead 都交给 reka-ui 的 Combobox。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch } from "vue";
import {
  ComboboxAnchor,
  ComboboxCancel,
  ComboboxContent,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
} from "reka-ui";
import { Close } from "../../icons/Close";
import { Check } from "../../icons/Check";
import { StatusDanger } from "../../icons/StatusDanger";
import { TriangleRight } from "../../icons/TriangleRight";
import { useFieldControl } from "../../composables/useField";
import { useControllableState } from "../../composables/useControllableState";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    items: readonly ComboboxOption[] | readonly ComboboxOptionGroup[];
    placeholder?: string;
    name?: string;
    variant?: ComboboxVariant;
    size?: ComboboxSize;
    panelVariant?: ComboboxPanelVariant;
    emptyText?: string;
    loading?: boolean;
    loadingText?: string;
    filter?: boolean;
    clearLabel?: string;
    toggleLabel?: string;
    invalid?: boolean;
    disabled?: boolean;
    required?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    multiple?: boolean;
    modelValue?: string | string[] | null;
    defaultValue?: string | string[] | null;
    removeLabel?: (label: string) => string;
    inputId?: string;
  }>(),
  {
    variant: "sunken",
    size: "md",
    panelVariant: "plain",
    emptyText: "没有匹配的选项",
    loading: false,
    loadingText: "正在查找…",
    filter: true,
    clearLabel: "清除",
    toggleLabel: "展开选项",
    multiple: false,
    /* 没传时保持 undefined，才能分辨“显式 false”和“没管”，Field 的状态才接得进来 */
    open: undefined,
    invalid: undefined,
    disabled: undefined,
    required: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string | string[] | null];
  "update:open": [open: boolean];
  "input-value-change": [text: string];
}>();

const attrs = useAttrs();

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，disabled / invalid 等直接传的值挂载后才会跟着变。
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

const [model, setModel] = useControllableState<string | string[] | null>({
  value: () => props.modelValue,
  defaultValue:
    props.defaultValue ?? (props.multiple ? ([] as string[]) : null),
  onChange: (next) => emit("update:modelValue", next),
});

/* 开关也自己拿着：多选“打了字再选”时要把面板关掉，和 Reka UI 的组合框一致 */
const [openState, setOpen] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

/* 只记用户真的打进来的字；程序回填的选项文字（单选）不算检索词 */
const searchText = ref("");

/* 分组与不分组的识别只看第一项有没有 items */
const grouped = computed(
  () =>
    props.items.length > 0 &&
    typeof props.items[0] === "object" &&
    props.items[0] !== null &&
    "items" in props.items[0],
);

const groups = computed<readonly ComboboxOptionGroup[]>(() =>
  grouped.value ? (props.items as readonly ComboboxOptionGroup[]) : [],
);

const allOptions = computed<ComboboxOption[]>(() =>
  grouped.value
    ? groups.value.flatMap((group) => [...group.items])
    : [...(props.items as readonly ComboboxOption[])],
);

/* 本地检索：文字、别名各自匹配；不分大小写，也把重音和全半角折掉 */
function fold(text: string) {
  return text
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function matches(option: ComboboxOption, query: string) {
  const needle = fold(query.trim());
  if (needle === "") return true;
  return (
    fold(option.label).includes(needle) ||
    (option.keywords ?? []).some((keyword) => fold(keyword).includes(needle))
  );
}

const visibleOptions = computed<ComboboxOption[]>(() => {
  const query = searchText.value.trim();
  if (!props.filter || query === "") return allOptions.value;
  return allOptions.value.filter((option) => matches(option, query));
});

const visibleGroups = computed<ComboboxOptionGroup[]>(() => {
  const query = searchText.value.trim();
  return groups.value
    .map((group) => ({
      label: group.label,
      items:
        !props.filter || query === ""
          ? [...group.items]
          : group.items.filter((option) => matches(option, query)),
    }))
    .filter((group) => group.items.length > 0);
});

const isEmpty = computed(() => visibleOptions.value.length === 0);

/* 远程检索时这一批 items 可能不含已选项；见过的选项一直留着，值才找得到文字 */
const seen = ref(new Map<string, ComboboxOption>());

watch(
  allOptions,
  (options) => {
    const next = new Map(seen.value);
    for (const option of options) next.set(option.value, option);
    seen.value = next;
  },
  { immediate: true, deep: true },
);

const selectedValues = computed<string[]>(() => {
  if (props.multiple) return Array.isArray(model.value) ? model.value : [];
  return typeof model.value === "string" && model.value !== ""
    ? [model.value]
    : [];
});

const selectedOptions = computed<ComboboxOption[]>(() =>
  selectedValues.value.flatMap((value) => {
    const option = seen.value.get(value);
    return option ? [option] : [];
  }),
);

const singleOption = computed(() =>
  props.multiple ? undefined : selectedOptions.value[0],
);

const hasSelection = computed(() =>
  props.multiple
    ? selectedOptions.value.length > 0
    : model.value !== null && model.value !== "",
);

/* Reka 的多选值是选项对象数组；对外只交字符串 */
const rootModel = computed<ComboboxOption | ComboboxOption[] | undefined>(() =>
  props.multiple ? selectedOptions.value : singleOption.value,
);

const removeLabel = computed(
  () => props.removeLabel ?? ((label: string) => `移除${label}`),
);

function remember(option: ComboboxOption) {
  if (seen.value.get(option.value) === option) return;
  const next = new Map(seen.value);
  next.set(option.value, option);
  seen.value = next;
}

function onModelUpdate(
  next: ComboboxOption | ComboboxOption[] | null | undefined,
) {
  if (props.multiple) {
    const list = Array.isArray(next) ? next : [];
    const typed = searchText.value.trim() !== "";
    for (const option of list) remember(option);
    setModel(list.map((option) => option.value));
    // 打了字才关：没打字直接勾选时面板继续开着，方便连着选
    if (typed) {
      // 让 Reka 也把输入框的检索词清掉，否则下一批选项还按旧字筛
      resetInputText();
      searchText.value = "";
      emit("input-value-change", "");
      setOpen(false);
    }
    return;
  }
  if (next && !Array.isArray(next)) {
    remember(next);
    setModel(next.value);
    // 输入框回填选项文字，和参考一样也通知一次
    emit("input-value-change", next.label);
    return;
  }
  searchText.value = "";
  setModel(null);
  emit("input-value-change", "");
}

function remove(value: string) {
  setModel(selectedValues.value.filter((item) => item !== value));
}

function getInput() {
  return (
    boxRef.value?.querySelector<HTMLInputElement>("input[role='combobox']") ??
    null
  );
}

/* 组字期间和程序性清空时，输入事件不能当成用户检索 */
let composing = false;
let resettingInput = false;

/*
 * 把输入框的显示值同步清空：只改 DOM 不够，Reka 内部还存着旧文字，
 * 下一次渲染会把旧值写回去，必须补一个 input 事件让它自己更新。
 */
function resetInputText() {
  const input = getInput();
  if (!input) return;
  resettingInput = true;
  input.value = "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  resettingInput = false;
}

/* 单选把文字删空 = 清掉值；参考的 ComboboxInput 就是这么做的 */
function clearSingleValue() {
  if (props.multiple) return;
  if (model.value === null || model.value === "") return;
  setModel(null);
}

/* 清空：检索词、显示值一起清；面板保持打开，焦点回到输入框。
 * 值交给 Reka 的 Cancel 处理（reset-model-value-on-clear），这里不再写一次，
 * 否则一次点击会发两次 update:modelValue。 */
function clearSelection() {
  if (control.disabled.value) return;
  searchText.value = "";
  emit("input-value-change", "");
  nextTick(() => {
    const input = getInput();
    if (!input) return;
    // 面板开着时 Reka 不会重放首选项文字，补一次 input 让内部值同步为空；
    // 关着时不能补，否则会把面板打开
    if (openState.value) resetInputText();
    input.focus();
  });
}

function chipElements() {
  return Array.from(
    boxRef.value?.querySelectorAll<HTMLElement>(".ef-combobox__chip") ?? [],
  );
}

function focusChip(index: number) {
  const list = chipElements();
  const target = list[Math.max(0, Math.min(index, list.length - 1))];
  target?.focus();
}

/* 方向键按元素的实际书写方向：RTL 下左右对调 */
function isRtl(element: HTMLElement) {
  const dir = element.closest<HTMLElement>("[dir]")?.getAttribute("dir");
  if (dir) return dir.toLowerCase() === "rtl";
  return getComputedStyle(element).direction === "rtl";
}

/* 输入框空着时退格删最后一个；光标在最前时按书写方向走进小块 */
function onInputKeydown(event: KeyboardEvent) {
  if (control.disabled.value) return;
  const input = event.target as HTMLInputElement;
  // 面板关着时按 Esc：参考会清掉输入文字和值
  if (event.key === "Escape" && !openState.value) {
    if (input.value === "" && !hasSelection.value) return;
    event.preventDefault();
    event.stopPropagation();
    searchText.value = "";
    setModel(props.multiple ? [] : null);
    emit("input-value-change", "");
    input.value = "";
    return;
  }
  if (!props.multiple) return;
  if (selectedValues.value.length === 0) return;
  if (event.key === "Backspace" && input.value === "") {
    event.preventDefault();
    remove(selectedValues.value[selectedValues.value.length - 1]!);
    return;
  }
  const previousKey = isRtl(input) ? "ArrowRight" : "ArrowLeft";
  if (
    event.key === previousKey &&
    (input.selectionStart ?? 0) === 0 &&
    (input.selectionEnd ?? 0) === 0
  ) {
    event.preventDefault();
    focusChip(selectedOptions.value.length - 1);
  }
}

/* 小块之间用左右方向键走，退格 / Delete 删掉当前块，其余按键交回输入框 */
function onChipKeydown(event: KeyboardEvent, index: number) {
  if (control.disabled.value || event.target !== event.currentTarget) return;
  const chip = event.currentTarget as HTMLElement;
  const rtl = isRtl(chip);
  const previousKey = rtl ? "ArrowRight" : "ArrowLeft";
  const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
  const last = selectedOptions.value.length - 1;
  if (event.key === previousKey) {
    event.preventDefault();
    if (index > 0) focusChip(index - 1);
    else focusInput();
    return;
  }
  if (event.key === nextKey) {
    event.preventDefault();
    if (index < last) focusChip(index + 1);
    else focusInput();
    return;
  }
  if (event.key === "Backspace" || event.key === "Delete") {
    event.preventDefault();
    remove(selectedOptions.value[index]!.value);
    nextTick(() => {
      const remaining = chipElements();
      if (remaining.length === 0) focusInput();
      else remaining[Math.min(index, remaining.length - 1)]?.focus();
    });
    return;
  }
  // Enter / 空格不提交表单；↑ / ↓ 打开列表；可打印字符直接回输入框接着打
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    event.stopPropagation();
    focusInput();
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
    nextTick(focusInput);
    return;
  }
  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    focusInput();
  }
}

/* 鼠标点小块上的删除叉，删完把焦点还给输入框 */
function removeChip(value: string) {
  if (control.disabled.value) return;
  remove(value);
  nextTick(focusInput);
}

function optionText(option: ComboboxOption) {
  return [option.label, ...(option.keywords ?? [])].join(" ");
}

/* 单选输入框显示的永远是选项的文字，不是内部对象 */
function displayOption(value: unknown) {
  if (!value || typeof value !== "object") return "";
  return (value as ComboboxOption).label ?? "";
}

function onSearchInput(event: Event) {
  // 组字期间输入框里是拼音，不能拿去筛选项，等 compositionend 再更新
  if (composing) return;
  const text = (event.target as HTMLInputElement).value;
  searchText.value = text;
  if (resettingInput) return;
  emit("input-value-change", text);
  if (text === "") clearSingleValue();
}

/* 中文 IME 组字期间先不筛，等 compositionend 再更新检索词 */
function onCompositionStart() {
  composing = true;
}

function onCompositionEnd(event: CompositionEvent) {
  composing = false;
  const text = (event.target as HTMLInputElement).value;
  searchText.value = text;
  emit("input-value-change", text);
  if (text === "") clearSingleValue();
}

const sameOption = (a: ComboboxOption, b: ComboboxOption) =>
  a.value === b.value;

const boxAttrs = computed(() => ({ class: attrs.class, style: attrs.style }));

/* aria-label、data-* 给输入框；class / style 给外框 */
const inputAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    id: _id,
    "aria-describedby": _describedBy,
    ...rest
  } = attrs;
  return rest;
});

const boxRef = ref<HTMLElement>();
const panelTheme = ref<string>();
const panelChoice = ref<string>();

/* 浮层被 Teleport 到 body，抄声明处的主题时先把 inverse 解析成实际的亮 / 暗 */
function syncPanelScope() {
  const root = document.documentElement;
  const themed = boxRef.value?.closest<HTMLElement>("[data-theme]") ?? null;
  const inverted = themed?.dataset.theme === "inverse";
  let base = themed;
  while (base?.dataset.theme === "inverse") {
    base = base.parentElement?.closest<HTMLElement>("[data-theme]") ?? null;
  }
  const baseTheme = (base ?? root).dataset.theme === "dark" ? "dark" : "light";
  const theme = inverted
    ? baseTheme === "dark"
      ? "light"
      : "dark"
    : baseTheme;
  panelTheme.value = inverted || (themed && themed !== root) ? theme : undefined;

  const choice = boxRef.value?.closest<HTMLElement>("[data-choice]");
  panelChoice.value =
    choice && choice !== root ? choice.dataset.choice : undefined;
}

onMounted(syncPanelScope);

/* 面板每次打开都重新抄一次：受控 open 打开时也要拿到当前位置的主题和菱形开关 */
watch(openState, (open) => {
  if (open) syncPanelScope();
});

/*
 * 参考用 triggerStateAttributesMapping 给输入框写 data-popup-side。
 * Reka 把方向落在面板根上，这里抄回来，从参考迁过来的 CSS 才能选中。
 */
const panelRef = ref<{ $el?: HTMLElement } | null>(null);
const panelSide = ref<string>();
let sideObserver: MutationObserver | undefined;

function panelElement() {
  const el = panelRef.value?.$el;
  return el instanceof HTMLElement ? el : null;
}

function syncPanelSide() {
  panelSide.value = panelElement()?.dataset.side;
}

/* 面板可能翻转方向：只在打开期间盯 data-side 的变化 */
function watchPanelSide() {
  sideObserver?.disconnect();
  sideObserver = undefined;
  const panel = panelElement();
  syncPanelSide();
  if (!panel) return;
  sideObserver = new MutationObserver(syncPanelSide);
  sideObserver.observe(panel, {
    attributes: true,
    attributeFilter: ["data-side"],
  });
}

watch(openState, (open) => {
  if (open) nextTick(watchPanelSide);
  else {
    sideObserver?.disconnect();
    sideObserver = undefined;
    panelSide.value = undefined;
  }
});

onBeforeUnmount(() => sideObserver?.disconnect());

const panelThemeAttr = computed(() =>
  props.panelVariant === "strong" ? "dark" : panelTheme.value,
);

function onOpenUpdate(next: boolean) {
  setOpen(next);
  if (!next) searchText.value = "";
}

function focusInput() {
  boxRef.value
    ?.querySelector<HTMLInputElement>("input[role='combobox']")
    ?.focus();
}

function onChipsMouseDown(event: MouseEvent) {
  const target = event.target as HTMLElement;
  if (target.closest("button, input")) return;
  event.preventDefault();
  const chip = target.closest<HTMLElement>(".ef-combobox__chip");
  if (chip && !control.disabled.value) chip.focus();
  else focusInput();
}

const iconSize = computed(() =>
  props.size === "sm" ? 14 : props.size === "lg" ? 20 : 16,
);

/* 命令式聚焦/测量输入框：Reka 的 ComboboxInput 不透传实例，直接给真实元素 */
defineExpose({ input: computed(() => getInput()) });
</script>

<template>
  <ComboboxRoot
    :model-value="rootModel"
    :open="openState"
    :multiple="multiple"
    :disabled="control.disabled.value"
    :required="control.required.value"
    :by="sameOption"
    ignore-filter
    :open-on-click="true"
    :loop="true"
    :reset-model-value-on-clear="true"
    @update:model-value="onModelUpdate"
    @update:open="onOpenUpdate"
  >
    <ComboboxAnchor as-child>
      <div
        ref="boxRef"
        v-bind="boxAttrs"
        class="ef-combobox__box"
        :class="[
          `ef-combobox__box--${variant}`,
          `ef-combobox__box--${size}`,
          { 'is-multiple': multiple },
        ]"
        :data-variant="variant"
        :data-size="size"
        :data-invalid="control.invalid.value ? '' : undefined"
        :data-disabled="control.disabled.value ? '' : undefined"
      >
        <!-- 多选：已选项排成小块，输入框跟在最后一块后面换行 -->
        <div
          v-if="multiple"
          class="ef-combobox__chips"
          @mousedown="onChipsMouseDown"
        >
          <span
            v-for="(option, index) in selectedOptions"
            :key="option.value"
            class="ef-combobox__chip"
            tabindex="-1"
            :aria-label="option.label"
            :data-disabled="control.disabled.value ? '' : undefined"
            @keydown="onChipKeydown($event, index)"
          >
            <span class="ef-combobox__chip-label">{{ option.label }}</span>
            <button
              type="button"
              class="ef-combobox__chip-remove"
              tabindex="-1"
              :aria-label="removeLabel(option.label)"
              :disabled="control.disabled.value"
              @mousedown.prevent
              @click="removeChip(option.value)"
            >
              <Close :size="12" />
            </button>
          </span>

          <ComboboxInput
            v-bind="inputAttrs"
            :id="control.id.value"
            :placeholder="selectedOptions.length ? undefined : placeholder"
            :display-value="displayOption"
            :aria-invalid="control.invalid.value || undefined"
            :aria-describedby="control.describedBy.value"
            :aria-required="control.required.value || undefined"
            aria-haspopup="listbox"
            :data-popup-open="openState ? '' : undefined"
            :data-popup-side="openState ? panelSide : undefined"
            :data-list-empty="openState && isEmpty ? '' : undefined"
            spellcheck="false"
            autocorrect="off"
            autocapitalize="none"
            class="ef-combobox__input ef-combobox__input--multiple"
            @input="onSearchInput"
            @compositionstart="onCompositionStart"
            @compositionend="onCompositionEnd"
            @keydown="onInputKeydown"
          />
        </div>

        <!-- 单选：输入框占满整行 -->
        <ComboboxInput
          v-else
          v-bind="inputAttrs"
          :id="control.id.value"
          :placeholder="placeholder"
          :display-value="displayOption"
          :aria-invalid="control.invalid.value || undefined"
          :aria-describedby="control.describedBy.value"
          :aria-required="control.required.value || undefined"
          aria-haspopup="listbox"
          :data-popup-open="openState ? '' : undefined"
          :data-popup-side="openState ? panelSide : undefined"
          :data-list-empty="openState && isEmpty ? '' : undefined"
          spellcheck="false"
          autocorrect="off"
          autocapitalize="none"
          class="ef-combobox__input ef-combobox__input--single"
          @input="onSearchInput"
          @compositionstart="onCompositionStart"
          @compositionend="onCompositionEnd"
          @keydown="onInputKeydown"
        />

        <div class="ef-combobox__actions">
          <StatusDanger
            v-if="control.invalid.value"
            :size="iconSize"
            class="ef-combobox__invalid"
          />

          <ComboboxCancel
            v-if="hasSelection"
            :aria-label="clearLabel"
            :disabled="control.disabled.value"
            class="ef-combobox__action ef-combobox__clear"
            @mousedown.prevent
            @click="clearSelection"
          >
            <Close :size="iconSize - 2" />
          </ComboboxCancel>

          <ComboboxTrigger
            :aria-label="toggleLabel"
            class="ef-combobox__action ef-combobox__trigger"
          >
            <span class="ef-combobox__chevron">
              <TriangleRight :size="iconSize - 4" />
            </span>
          </ComboboxTrigger>
        </div>
      </div>
    </ComboboxAnchor>

    <ComboboxPortal>
      <ComboboxContent
        ref="panelRef"
        class="ef-combobox__panel"
        :data-theme="panelThemeAttr"
        :data-variant="panelVariant"
        :data-choice="panelChoice"
        :aria-busy="loading || undefined"
        position="popper"
        side="bottom"
        align="start"
        :side-offset="4"
        :body-lock="false"
      >
        <!-- 读屏的状态区常驻：没有内容时不占位置，只在有字时给内边距 -->
        <div
          class="ef-combobox__status"
          :class="{ 'has-content': loading }"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <template v-if="loading">
            <span class="ef-combobox__spinner" aria-hidden="true" />
            <span>{{ loadingText }}</span>
          </template>
        </div>

        <!-- 一个都没匹配上：这条说明不是选项，不进入方向键 -->
        <div
          class="ef-combobox__empty"
          :class="{ 'has-content': !loading && isEmpty }"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {{ loading ? "" : isEmpty ? emptyText : "" }}
        </div>

        <div
          class="ef-combobox__viewport"
          role="presentation"
        >
          <template v-if="grouped">
            <ComboboxGroup
              v-for="group in visibleGroups"
              :key="group.label"
              class="ef-combobox__group"
            >
              <ComboboxLabel class="ef-combobox__group-label">
                {{ group.label }}
              </ComboboxLabel>

              <ComboboxItem
                v-for="option in group.items"
                :key="option.value"
                v-slot="{ selected }"
                :value="option"
                :disabled="option.disabled"
                :text-value="optionText(option)"
                class="ef-combobox__item"
                :class="{ 'is-multiple': multiple, 'is-strong': panelVariant === 'strong' }"
              >
                <span
                  v-if="multiple"
                  class="ef-combobox__check"
                  :data-checked="selected ? '' : undefined"
                  aria-hidden="true"
                >
                  <span class="ef-combobox__check-box">
                    <Check v-if="selected" :size="10" :stroke-width="4" />
                  </span>
                </span>
                <span class="ef-combobox__item-text">{{ option.label }}</span>
              </ComboboxItem>
            </ComboboxGroup>
          </template>

          <template v-else>
            <ComboboxItem
              v-for="option in visibleOptions"
              :key="option.value"
              v-slot="{ selected }"
              :value="option"
              :disabled="option.disabled"
              :text-value="optionText(option)"
              class="ef-combobox__item"
              :class="{ 'is-multiple': multiple, 'is-strong': panelVariant === 'strong' }"
            >
              <span
                v-if="multiple"
                class="ef-combobox__check"
                :data-checked="selected ? '' : undefined"
                aria-hidden="true"
              >
                <span class="ef-combobox__check-box">
                  <Check v-if="selected" :size="10" :stroke-width="4" />
                </span>
              </span>
              <span class="ef-combobox__item-text">{{ option.label }}</span>
            </ComboboxItem>
          </template>
        </div>
      </ComboboxContent>
    </ComboboxPortal>

    <!-- 值随表单提交：单选一个真控件（同时承担 required 约束），多选每个值一份 -->
    <template v-if="multiple">
      <input
        v-for="value in selectedValues"
        :key="value"
        type="hidden"
        :name="name"
        :value="value"
        :disabled="control.disabled.value"
      />
    </template>

    <!-- 单选：参考始终有一个视觉隐藏的 text 控件，required 靠它生效 -->
    <input
      v-else
      type="text"
      tabindex="-1"
      aria-hidden="true"
      class="ef-combobox__form-value"
      :name="name"
      :value="selectedValues[0] ?? ''"
      :required="control.required.value"
      :disabled="control.disabled.value"
    />
  </ComboboxRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 外框：与 Input.vue 同一套数值 -------------------------------- */
.ef-combobox__box {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  color: var(--ef-ink);
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;
}

/* 单选定高；多选只定最小高度，小块多了换行 */
.ef-combobox__box--sm {
  height: 2rem;
  min-height: 2rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
}
.ef-combobox__box--md {
  height: 2.5rem;
  min-height: 2.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
}
.ef-combobox__box--lg {
  height: 3.5rem;
  min-height: 3.5rem;
  font-size: var(--ef-text-lg);
  line-height: 1.2;
}
.ef-combobox__box.is-multiple {
  height: auto;
}

.ef-combobox__box--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

.ef-combobox__box--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 聚焦线：打开或输入框聚焦时从左擦出 */
.ef-combobox__box::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-combobox__box--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}

.ef-combobox__box--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}

.ef-combobox__box:focus-within::before,
.ef-combobox__box:has(.ef-combobox__trigger[data-state="open"])::before,
.ef-combobox__box:has(.ef-combobox__input[aria-expanded="true"])::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

.ef-combobox__box--sunken:hover:not(:focus-within):not([data-invalid]):not([data-disabled]) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-combobox__box--outline:hover:not(:focus-within):not([data-invalid]):not([data-disabled]) {
  border-color: var(--ef-ink-secondary);
}

/* 错误态不画聚焦墨线，红边在聚焦期间也留着 */
.ef-combobox__box[data-invalid] { border-color: var(--ef-danger); }
.ef-combobox__box[data-invalid]::before { display: none; }

.ef-combobox__box[data-disabled] {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}
.ef-combobox__box[data-disabled]::before { display: none; }

/* --- 输入框 -------------------------------------------------------- */
.ef-combobox__input {
  min-width: 0;
  flex: 1;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  outline: none;
}

.ef-combobox__input::placeholder { color: var(--ef-ink-tertiary); }
.ef-combobox__input:disabled { cursor: not-allowed; }
.ef-combobox__input:disabled::placeholder { color: var(--ef-ink-disabled); }

.ef-combobox__input--single {
  height: 100%;
  padding: 0 0.5rem 0 0.75rem;
}

.ef-combobox__input--multiple {
  min-width: 3rem;
  flex: 1 1 3rem;
  padding-inline: 0.25rem;
}

.ef-combobox__box--sm .ef-combobox__input--multiple { height: 1.25rem; }
.ef-combobox__box--md .ef-combobox__input--multiple { height: 1.5rem; }
.ef-combobox__box--lg .ef-combobox__input--multiple { height: 2rem; }

/* --- 多选的小块 ---------------------------------------------------- */
.ef-combobox__chips {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0 0.25rem 0.5rem;
}

.ef-combobox__chip {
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
  @include focus-ring-inset;

  @media (forced-colors: active) {
    border: 1px solid ButtonText;
  }
}

.ef-combobox__box--sm .ef-combobox__chip { height: 1.25rem; font-size: var(--ef-text-xs); }
.ef-combobox__box--lg .ef-combobox__chip { height: 2rem; font-size: var(--ef-text-base); }

.ef-combobox__chip-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 删除叉：和小块同高的方钮 */
.ef-combobox__chip-remove {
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

  &:hover:not(:disabled) {
    background: var(--ef-line);
    color: var(--ef-ink);
  }

  &:disabled { cursor: not-allowed; }

  @include focus-ring-inset;
}

.ef-combobox__chip[data-disabled] {
  color: var(--ef-ink-disabled);
}

.ef-combobox__chip[data-disabled] .ef-combobox__chip-remove {
  color: var(--ef-ink-disabled);
}

/* --- 右侧动作 ------------------------------------------------------ */
.ef-combobox__actions {
  display: flex;
  flex-shrink: 0;
  align-self: stretch;
  align-items: center;
}

.ef-combobox__invalid {
  flex-shrink: 0;
  color: var(--ef-danger);
}

.ef-combobox__action {
  display: flex;
  align-self: stretch;
  flex-shrink: 0;
  cursor: default;
  align-items: center;
  justify-content: center;
  border: 0;
  background: none;
  color: var(--ef-ink-secondary);

  &:hover:not(:disabled) { color: var(--ef-ink); }
  &:disabled { cursor: not-allowed; color: var(--ef-ink-disabled); }

  @include focus-ring-inset;
}

.ef-combobox__clear {
  width: 1.75rem;
}

.ef-combobox__trigger {
  width: 2rem;
  padding-right: 0.25rem;
}

.ef-combobox__chevron {
  display: flex;
  rotate: 90deg;
  transition: rotate var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-combobox__trigger[data-state="open"] .ef-combobox__chevron {
  rotate: -90deg;
}

.ef-combobox__box[data-disabled] .ef-combobox__action {
  color: var(--ef-ink-disabled);
}

/* --- 面板 ---------------------------------------------------------- */
.ef-combobox__panel {
  position: relative;
  z-index: var(--ef-z-overlay);
  min-width: var(--reka-popper-anchor-width, 10rem);
  max-width: var(--reka-popper-available-width, calc(100vw - 1rem));
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  padding-block: 0.25rem;
  color: var(--ef-ink);
  box-shadow: var(--ef-shadow-sm);
  outline: none;
  transform-origin: var(--reka-popper-transform-origin, top left);
  animation:
    ef-combobox-panel-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
    ef-combobox-panel-slide-in var(--ef-duration-base) var(--ef-ease-exit);
}

/* 从触发框所在的那一侧进来；退场只淡出，不往回缩 */
.ef-combobox__panel[data-side="bottom"] {
  --ef-combobox-enter-x: 0;
  --ef-combobox-enter-y: calc(var(--ef-motion-shift) * -1);
}
.ef-combobox__panel[data-side="top"] {
  --ef-combobox-enter-x: 0;
  --ef-combobox-enter-y: var(--ef-motion-shift);
}
.ef-combobox__panel[data-side="right"] {
  --ef-combobox-enter-x: calc(var(--ef-motion-shift) * -1);
  --ef-combobox-enter-y: 0;
}
.ef-combobox__panel[data-side="left"] {
  --ef-combobox-enter-x: var(--ef-motion-shift);
  --ef-combobox-enter-y: 0;
}
.ef-combobox__panel[data-side="inline-end"] {
  --ef-combobox-enter-x: calc(var(--ef-motion-shift) * -1);
  --ef-combobox-enter-y: 0;
}
.ef-combobox__panel[data-side="inline-start"] {
  --ef-combobox-enter-x: var(--ef-motion-shift);
  --ef-combobox-enter-y: 0;
}

.ef-combobox__panel[data-state="closed"] {
  animation: ef-combobox-panel-fade-out var(--ef-duration-fast) var(--ef-ease-standard)
    forwards;
}

.ef-combobox__panel::before {
  content: "";
  position: absolute;
  top: -1px;
  left: -1px;
  z-index: 1;
  width: 50%;
  height: 7px;
  pointer-events: none;
  background: var(--ef-action);
  transform-origin: left;
  clip-path: polygon(
    0 0,
    100% 0,
    100% 3px,
    36px 3px,
    32px 100%,
    28px 3px,
    0 3px
  );
  animation: ef-combobox-strip-in var(--ef-duration-base) var(--ef-ease-exit);
}

.ef-combobox__status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.ef-combobox__spinner {
  display: block;
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  background: currentColor;
  animation: ef-combobox-spin 1s linear infinite;
}

/* 只给表单用的隐藏控件：不参与布局和焦点 */
.ef-combobox__form-value {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

.ef-combobox__empty {
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.ef-combobox__status.has-content,
.ef-combobox__empty.has-content {
  padding: 0.5rem 0.75rem;
}

.ef-combobox__viewport {
  max-height: min(var(--reka-popper-available-height, 20rem), 20rem);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ef-combobox__group { display: block; }

.ef-combobox__group-label {
  display: block;
  padding: 0.5rem 0.75rem 0.25rem;
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  color: var(--ef-ink-tertiary);
}

/* 一行：至少 36px，左右 12px */
.ef-combobox__item {
  position: relative;
  display: flex;
  min-height: 2.25rem;
  line-height: 1.4;
  cursor: default;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  font-size: var(--ef-text-sm);
  user-select: none;
  @include focus-ring-inset;

  &[data-disabled] { color: var(--ef-ink-disabled); }

  &[data-highlighted] {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  }

  /* 单选当前项：浅底 + 左缘墨线 */
  &[data-state="checked"]:not(.is-multiple) {
    background: var(--ef-surface-muted);
    font-weight: 500;

    &::before {
      content: "";
      position: absolute;
      inset-block: 0;
      left: 0;
      width: 3px;
      background: var(--ef-ink);
    }
  }

  /* 当前项又被键盘走到：再深一档，否则看不出“移到了哪” */
  &[data-state="checked"][data-highlighted]:not(.is-multiple) {
    background: var(--ef-line);
  }

  /* 多选：选中只加粗，行首的小方格负责表达；悬停 / 键盘高亮照旧提亮 */
  &.is-multiple[data-state="checked"] {
    font-weight: 500;

    &::before { display: none; }
  }
}

.ef-combobox__item-text {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 多选小方格 */
.ef-combobox__check {
  display: flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.ef-combobox__check-box {
  display: flex;
  width: 1rem;
  height: 1rem;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  color: var(--ef-accent-ink-inverse);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-combobox__check[data-checked] .ef-combobox__check-box {
  border-color: var(--ef-surface-inverse);
  background: var(--ef-surface-inverse);
}

.ef-combobox__item[data-disabled] .ef-combobox__check-box {
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-disabled);
}

/* 菱形主题：方格缩到 12px 转 45°，已选是实心的，不画勾 */
[data-choice="diamond"] .ef-combobox__check-box {
  width: 0.75rem;
  height: 0.75rem;
  rotate: 45deg;
}

[data-choice="diamond"] .ef-combobox__check-box svg {
  display: none;
}

[data-choice="diamond"] .ef-combobox__item[data-disabled] .ef-combobox__check[data-checked] .ef-combobox__check-box {
  background: var(--ef-ink-disabled);
}

/* strong 面板：只有单选当前项是黄底墨字；其余项照旧只用轻微提亮 */
.ef-combobox__panel[data-variant="strong"] .ef-combobox__item[data-state="checked"]:not(.is-multiple):not([data-disabled]) {
  background: var(--ef-action);
  color: var(--ef-on-action);

  &::before { display: none; }

  &:focus-visible {
    outline-color: var(--ef-on-action);
    outline-offset: -4px;
  }
}

/* 被禁用后要压回灰字：参考的属性选择器优先级更高 */
.ef-combobox__panel[data-variant="strong"] .ef-combobox__item[data-state="checked"][data-disabled]:not(.is-multiple) {
  color: var(--ef-ink-disabled);
}

.ef-combobox__panel[data-variant="strong"] .ef-combobox__item[data-state="checked"][data-highlighted]:not(.is-multiple) {
  background: var(--ef-action-pressed);
}

@keyframes ef-combobox-panel-fade-in {
  from { opacity: 0; }
}

@keyframes ef-combobox-panel-slide-in {
  from {
    translate: var(--ef-combobox-enter-x, 0) var(--ef-combobox-enter-y, 0);
  }
}

@keyframes ef-combobox-panel-fade-out {
  to { opacity: 0; }
}

@keyframes ef-combobox-strip-in {
  from { scale: 0 1; }
}

@keyframes ef-combobox-spin {
  to { transform: rotate(1turn); }
}

@media (prefers-reduced-motion: reduce) {
  .ef-combobox__spinner {
    animation: none;
    rotate: 45deg;
  }
}

@media (forced-colors: active) {
  .ef-combobox__box--sunken::before { background: Highlight; }
  .ef-combobox__invalid { color: CanvasText; }
  .ef-combobox__panel::before { display: none; }
  /* 加载方块用 currentColor 会被系统底吞掉，写明系统文字色 */
  .ef-combobox__spinner { background: CanvasText; }

  /* 只有单选当前项画左缘的选中色条；多选靠行首方格表达 */
  .ef-combobox__panel[data-variant] .ef-combobox__item[data-state="checked"]:not(.is-multiple)::before {
    display: block;
    background: Highlight;
  }

  .ef-combobox__item[data-highlighted] {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }

  .ef-combobox__check[data-checked] .ef-combobox__check-box {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
  }

  .ef-combobox__item[data-disabled] .ef-combobox__check-box {
    border-color: GrayText;
    background: Canvas;
    color: GrayText;
  }

  [data-choice="diamond"] .ef-combobox__item[data-disabled] .ef-combobox__check[data-checked] .ef-combobox__check-box {
    background: GrayText;
  }

  .ef-combobox__item[data-disabled] { color: GrayText; }
  .ef-combobox__chip[data-disabled] {
    border-color: GrayText;
    color: GrayText;
  }
  .ef-combobox__chip[data-disabled] .ef-combobox__chip-remove {
    color: GrayText;
  }
}
</style>
