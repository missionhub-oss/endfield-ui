<script lang="ts">
/*
 * Select 的公开类型。
 *
 * label 和 placeholder 可以是文字、组件或任意节点：图标、富文本都能直接进来，
 * 触发器会按原样渲染。触发器在面板没打开时也要靠 items 找到当前项。
 */
import type { Component, FunctionalComponent, VNodeChild } from "vue";

export type SelectSize = "sm" | "md" | "lg";
export type SelectVariant = "sunken" | "outline";
export type SelectPanelVariant = "plain" | "strong";

export type SelectOption = {
  value: string;
  label: VNodeChild | Component;
  disabled?: boolean;
};

type SelectBaseProps = {
  /** 全部选项。自定义面板时也要传，触发器靠它显示当前项。 */
  items: readonly SelectOption[];
  /** 什么都没选时显示的文字、节点或组件。 */
  placeholder?: VNodeChild | Component;
  /** 写在当前值前面的字段名，工具条里省掉单独的一行标签；同时是缺省的可访问名称。 */
  inlineLabel?: string;
  /** 表单字段名：选中的值随表单提交。 */
  name?: string;
  variant?: SelectVariant;
  size?: SelectSize;
  panelVariant?: SelectPanelVariant;
  /** 错误态：底边线变红，右侧出现菱形图标。放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  id?: string;
};

export type SelectSingleProps = SelectBaseProps & {
  multiple?: false;
  modelValue?: string | null;
  defaultValue?: string | null;
};

export type SelectMultipleProps = SelectBaseProps & {
  /** 可以选多项：值是数组，选项行首多一个小方格，选了不关面板。 */
  multiple: true;
  modelValue?: string[];
  defaultValue?: string[];
};

export type SelectProps = SelectSingleProps | SelectMultipleProps;
</script>

<script setup lang="ts">
/*
 * 下拉选择：触发器复用输入框的画法，面板落在它下方。
 *
 * 用法：
 *   <Select v-model="region" :items="regions" placeholder="请选择" aria-label="地区" />
 *   <Field label="地区"><Select v-model="region" :items="regions" /></Field>
 *   <Select v-model="region" inline-label="地区" :items="regions" />
 *   <Select v-model="picked" multiple :items="channels">
 *     <template #value="{ selected }">已选 {{ selected.length }} 项</template>
 *   </Select>
 *
 * 选项只有两三个、又该一眼看到时，用页签或单选按钮，不用它。
 * 需要自己分组时把默认内容换成 SelectGroup / SelectItem / SelectSeparator。
 * 需要测量或聚焦触发按钮时，组件实例暴露 `trigger`（真实的 button 元素）。
 */
import {
  Fragment,
  computed,
  h,
  isVNode,
  onBeforeUnmount,
  provide,
  ref,
  useAttrs,
  type ComponentPublicInstance,
} from "vue";
import {
  SelectContent,
  SelectIcon,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
} from "reka-ui";
import { StatusDanger } from "../../icons/StatusDanger";
import { TriangleRight } from "../../icons/TriangleRight";
import { useFieldControl } from "../../composables/useField";
import { useControllableState } from "../../composables/useControllableState";
import { useCustomElementHost } from "../../composables/useSlotTextFallback";
import { useHostSelectItems } from "../../web-select-bridge";
import { elementOf, useOverlayScope } from "../overlay/overlay-style";
import SelectItem, {
  SELECT_MULTIPLE_KEY,
  SELECT_PANEL_KEY,
} from "./SelectItem.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    items: readonly SelectOption[];
    placeholder?: VNodeChild | Component;
    inlineLabel?: string;
    name?: string;
    variant?: SelectVariant;
    size?: SelectSize;
    panelVariant?: SelectPanelVariant;
    invalid?: boolean;
    disabled?: boolean;
    required?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    multiple?: boolean;
    /** 单选是字符串，多选是字符串数组；清空后单选为 null。 */
    modelValue?: string | string[] | null;
    defaultValue?: string | string[] | null;
    id?: string;
  }>(),
  {
    variant: "sunken",
    size: "md",
    panelVariant: "plain",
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
}>();

const attrs = useAttrs();
const control = useFieldControl({
  id: props.id,
  disabled: props.disabled,
  required: props.required,
  invalid: props.invalid,
  describedBy: attrs["aria-describedby"] as string | undefined,
});

/*
 * 原生自定义元素的选项回退：宿主里写 <ef-select-item value="x">文字</ef-select-item>
 * 时（items prop 没传、运行时为 undefined），从宿主插槽里折算一份选项。
 * Vue 入口宿主为 null，items prop 的必填语义不变。
 */
const hostItems = useHostSelectItems();

/* 渲染统一读这一份：prop 传了以 prop 为准，原生子元素只作兜底 */
const renderItems = computed<readonly SelectOption[]>(
  () => props.items ?? hostItems.value ?? [],
);

/* 受控 / 非受控共用；单选空值是 null，多选空值是 [] */
/*
 * 原生入口的初值回退：<ef-select value="ridge"> 是原生 <select> 的习惯
 * 写法；组件的 model prop 是 modelValue，CE 下没传时用宿主 value 起点。
 * 起点固定：受控回写（web-host）仍按 modelValue 走，这里只补首值。
 */
const host = useCustomElementHost();
const initialModel =
  props.defaultValue ??
  props.modelValue ??
  host?.getAttribute("value") ??
  null;

const [model, setModel] = useControllableState<string | string[] | null>({
  value: () => props.modelValue,
  defaultValue: props.multiple
    ? (Array.isArray(initialModel) ? initialModel : ([] as string[]))
    : initialModel,
  onChange: (next) => emit("update:modelValue", next),
});

/*
 * 打开状态自己记一份：Field 的 <label for> 只给触发器补一个合成 click，
 * Reka 只在 pointerdown / 键盘路径里打开面板，合成 click 只聚焦。
 * 组件要知道“现在是不是已经开着”，才能在这个 click 里补上打开。
 */
const [openState, setOpenState] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

const selectedValues = computed<string[]>(() => {
  if (props.multiple) return Array.isArray(model.value) ? model.value : [];
  return typeof model.value === "string" && model.value !== ""
    ? [model.value]
    : [];
});

/* 触发器按 items 的顺序显示，和后端返回的顺序无关 */
const selectedOptions = computed(() =>
  renderItems.value.filter((item) => selectedValues.value.includes(item.value)),
);

const singleOption = computed(() =>
  props.multiple ? undefined : selectedOptions.value[0],
);

/* 文字直接输出；组件、VNode 或数组都按原样渲染，不产生额外 DOM */
const LabelContent: FunctionalComponent<{
  content: VNodeChild | Component;
}> = ({ content }) => {
  if (typeof content === "function") return h(content);
  if (isVNode(content)) return content;
  if (content && typeof content === "object" && !Array.isArray(content)) {
    return h(content as Component);
  }
  return Array.isArray(content) ? h(Fragment, null, content) : content;
};

/* Reka 单选要 string 或 undefined，多选要数组 */
const rootModel = computed<string | string[] | undefined>(() =>
  props.multiple
    ? selectedValues.value
    : typeof model.value === "string" && model.value !== ""
      ? model.value
      : undefined,
);

/* class / style 给外框，其余属性（aria-label、data-*）给触发器 */
const boxAttrs = computed(() => ({
  class: attrs.class,
  style: attrs.style,
}));

const triggerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    "aria-describedby": _describedBy,
    ...rest
  } = attrs;
  /* combobox 不从内容取名字；行内标签顶上，使用方写的 aria-label 优先 */
  return props.inlineLabel ? { "aria-label": props.inlineLabel, ...rest } : rest;
});

const boxRef = ref<HTMLElement | null>(null);
const triggerRef = ref<ComponentPublicInstance | null>(null);

/* 浮层到 body 下会离开局部主题/符号开关；每次打开前按触发器所在位置重新取 */
const anchor = computed(() => boxRef.value);
const {
  theme: panelTheme,
  choice: panelChoice,
  sync: syncPanelScope,
} = useOverlayScope(anchor);

/* 外部测量或聚焦触发按钮时用真正的 button，而不是组件实例 */
defineExpose({ trigger: computed(() => elementOf(triggerRef.value)) });

const panelThemeAttr = computed(() =>
  props.panelVariant === "strong" ? "dark" : panelTheme.value,
);

/*
 * 打开动作统一走这里：先把触发处的主题带给面板，再改状态。
 * 面板的打开状态由组件接管（和 Combobox 一样），Field 标签的合成 click
 * 才有地方补上“打开”。
 */
function requestOpen(next: boolean) {
  if (next) syncPanelScope();
  setOpenState(next);
}

/* 多选时 Reka 给数组；单选给字符串 */
function onModelUpdate(next: string | string[] | undefined) {
  if (props.multiple) {
    setModel(Array.isArray(next) ? [...next] : []);
    return;
  }
  setModel(typeof next === "string" && next !== "" ? next : null);
}

function onOpenUpdate(next: boolean) {
  requestOpen(next);
}

/*
 * 点 Field 的 <label for> 时，浏览器只给按钮补一个 click，不经过 pointerdown；
 * Reka 的打开路径只看 pointerdown / 键盘，合成 click 只会聚焦。
 * 面板没开时在这里补一次打开。
 *
 * 指针按下会先经过 pointerdown（Reka 已经处理过开关），紧随其后的 click
 * 不能再改状态，否则“再点一次收起”会被重新打开。标记在 click 里消费；
 * 指针拖出触发器（不会产生 click）时在 pointerleave 清掉，避免吃掉
 * 下一次标签点击。
 */
let pointerPressed = false;

function onTriggerPointerDown(event: PointerEvent) {
  /* 触屏在 pointerup 打开，不产生 click；和 Reka 一样只记鼠标路径 */
  if (event.pointerType === "touch") return;
  if (event.button !== 0 || event.ctrlKey) return;
  pointerPressed = true;
}

function onTriggerPointerLeave() {
  pointerPressed = false;
}

function onTriggerClick(event: MouseEvent) {
  if (event.defaultPrevented) return;
  if (pointerPressed) {
    pointerPressed = false;
    return;
  }
  if (control.disabled.value || openState.value) return;
  requestOpen(true);
}

/*
 * 方向键 / Home / End 自己走一遍：Reka 的集合会过滤掉禁用项，
 * 而参考允许停在被禁用的选项上听读屏播报。集合按 DOM 顺序取全部 option，
 * 同一条路径也保证自定义面板（分组、分隔线）顺序正确。
 */
const NAV_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

/*
 * typeahead 的累积串；1 秒没有新字符就重新开始。
 * 必须按组件实例存：模块级会让同一页面上的多个 Select 共用缓冲区，
 * 一个面板里打的字会带到另一个面板。
 */
let typeahead = "";
let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

onBeforeUnmount(() => {
  clearTimeout(typeaheadTimer);
  typeahead = "";
});

function resetTypeaheadSoon() {
  clearTimeout(typeaheadTimer);
  typeaheadTimer = setTimeout(() => {
    typeahead = "";
  }, 1000);
}

/*
 * 参考的 typeahead 只落在可用项上：键入“三”不会停在禁用的“三角洲”。
 * Reka 会停住，所以这里自己找；找不到就把事件截住，保持焦点不动。
 */
function onTypeahead(event: KeyboardEvent, options: HTMLElement[]) {
  if (event.key.length !== 1) return false;
  /* 空格是选中键，不当检索字符 */
  if (event.key === " ") return false;
  if (event.ctrlKey || event.altKey || event.metaKey) return false;

  typeahead += event.key;
  resetTypeaheadSoon();
  /* 连按同一个字符时回到单字符，和参考的“循环同首字”一致 */
  const repeated =
    typeahead.length > 1 && [...typeahead].every((char) => char === typeahead[0]);
  const search = repeated ? typeahead[0]! : typeahead;
  const enabled = options.filter(
    (option) => !option.hasAttribute("data-disabled"),
  );

  /* 不管有没有命中都不让 Reka 再跑一遍：它会把焦点落到禁用项上 */
  event.preventDefault();
  event.stopImmediatePropagation();
  if (enabled.length === 0) return true;

  const active = document.activeElement as HTMLElement | null;
  const start = active ? enabled.indexOf(active) : -1;
  const ordered = [...enabled.slice(start + 1), ...enabled.slice(0, start + 1)];
  /* 单字符时跳过当前项，否则焦点永远停在原地 */
  const candidates =
    search.length === 1 ? ordered.filter((option) => option !== active) : ordered;
  const match = candidates.find((option) =>
    (option.textContent ?? "").trim().toLowerCase().startsWith(search.toLowerCase()),
  );
  if (match) {
    match.focus();
    match.scrollIntoView?.({ block: "nearest" });
  }
  return true;
}

function onPanelKeydown(event: KeyboardEvent) {
  if (event.isComposing) return;
  const panel = event.currentTarget as HTMLElement | null;
  const options = Array.from(
    panel?.querySelectorAll<HTMLElement>('[role="option"]') ?? [],
  );
  if (options.length === 0) return;

  /* 字符键交给自己的 typeahead，不再让 Reka 把焦点送到禁用项上 */
  if (onTypeahead(event, options)) return;

  if (!NAV_KEYS.has(event.key)) return;
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const active = document.activeElement as HTMLElement | null;
  const index = active ? options.indexOf(active) : -1;
  let target: HTMLElement | undefined;
  if (event.key === "Home") target = options[0];
  else if (event.key === "End") target = options[options.length - 1];
  else if (event.key === "ArrowDown") {
    target = options[index + 1];
  } else {
    // 焦点不在任何选项上时，向上从最后一项开始，和参考一致
    target = index < 0 ? options[options.length - 1] : options[index - 1];
  }
  // 不让 Reka 的旧逻辑再跑一遍：它会在零延时里把焦点挪到下一个可用项
  event.preventDefault();
  event.stopImmediatePropagation();
  target?.focus();
  target?.scrollIntoView?.({ block: "nearest" });
}

/* --- 原生表单桥：name / required 交给 Reka 的隐藏 <select> ------------ */
/*
 * 参考把 name、required 原样传给 Base UI，由它渲染带 name/required 的隐藏
 * select：空值提交会被浏览器拦住，选中的值随表单提交，自动填充也能接回来。
 * hidden input 不参与约束校验，所以不能用它替代。
 */
provide(SELECT_MULTIPLE_KEY, computed(() => props.multiple));
provide(SELECT_PANEL_KEY, computed(() => props.panelVariant));
</script>

<template>
  <SelectRoot
    :model-value="rootModel"
    :open="openState"
    :name="name"
    :multiple="multiple"
    :required="control.required.value"
    :disabled="control.disabled.value"
    @update:model-value="onModelUpdate"
    @update:open="onOpenUpdate"
  >
    <div
      ref="boxRef"
      v-bind="boxAttrs"
      class="ef-select__box"
      :class="`ef-select__box--${variant} ef-select__box--${size}`"
      :data-variant="variant"
      :data-size="size"
      :data-invalid="control.invalid.value ? '' : undefined"
      :data-disabled="control.disabled.value ? '' : undefined"
    >
      <SelectTrigger
        ref="triggerRef"
        v-bind="triggerAttrs"
        :id="control.id.value"
        :aria-invalid="control.invalid.value || undefined"
        :aria-required="control.required.value || undefined"
        :aria-describedby="control.describedBy.value"
        class="ef-select__trigger"
        @pointerdown="onTriggerPointerDown"
        @pointerleave="onTriggerPointerLeave"
        @click="onTriggerClick"
      >
        <span class="ef-select__value">
          <span v-if="inlineLabel" class="ef-select__inline-label">{{ inlineLabel }}</span>
          <!--
            自定义值只在有选中项时顶替默认内容：空态统一走 placeholder，
            和参考只在 selected.length > 0 时调用 renderValue 一致。
          -->
          <slot
            v-if="selectedOptions.length > 0"
            name="value"
            :selected="selectedOptions"
          >
            <template v-if="multiple">
              <span class="ef-select__joined">
                <span class="ef-select__joined-labels">
                  <template
                    v-for="(option, index) in selectedOptions"
                    :key="option.value"
                  >
                    <template v-if="index > 0">、</template>
                    <LabelContent :content="option.label" />
                  </template>
                </span>
                <!-- 名字放不下会被截断，计数不会：至少知道一共选了几项 -->
                <span v-if="selectedOptions.length > 1" class="ef-select__count">
                  {{ selectedOptions.length }} 项
                </span>
              </span>
            </template>
            <span v-else-if="singleOption" class="ef-select__joined-labels">
              <LabelContent :content="singleOption.label" />
            </span>
          </slot>
          <span v-else class="ef-select__placeholder">
            <LabelContent :content="placeholder" />
          </span>
        </span>

        <StatusDanger
          v-if="control.invalid.value"
          :size="size === 'sm' ? 14 : size === 'lg' ? 20 : 16"
          class="ef-select__invalid"
        />

        <SelectIcon class="ef-select__icon">
          <TriangleRight :size="size === 'sm' ? 10 : size === 'lg' ? 16 : 12" />
        </SelectIcon>
      </SelectTrigger>
    </div>

    <SelectPortal>
      <SelectContent
        :reference="boxRef ?? undefined"
        class="ef-select__panel"
        :data-theme="panelThemeAttr"
        :data-variant="panelVariant"
        :data-choice="panelChoice"
        :aria-multiselectable="multiple ? 'true' : undefined"
        position="popper"
        side="bottom"
        align="start"
        :side-offset="4"
        @keydown="onPanelKeydown"
      >
        <!--
          不用 Reka 的 SelectViewport：它会注入 scrollbar-width:none 和
          ::-webkit-scrollbar{display:none}，长列表在 Chromium/Firefox 里看不到滚动条；
          它还把 x 轴强制成 hidden。这里只要一个能滚的普通容器。
        -->
        <div class="ef-select__viewport" role="presentation">
          <!-- 默认内容：slot 没给时才用 items 自动生成；给了就用调用方的分组结构 -->
          <slot>
            <SelectItem
              v-for="item in renderItems"
              :key="item.value"
              :value="item.value"
              :disabled="item.disabled"
            >
              <LabelContent :content="item.label" />
            </SelectItem>
          </slot>
        </div>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 触发器外框：与 Input.vue 同一套数值 ---------------------------- */
.ef-select__box {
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

.ef-select__box--sm { height: 2rem; font-size: var(--ef-text-sm); line-height: 1.4; }
.ef-select__box--md { height: 2.5rem; font-size: var(--ef-text-base); line-height: 1.6; }
.ef-select__box--lg { height: 3.5rem; font-size: var(--ef-text-lg); line-height: 1.2; }

.ef-select__box--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

.ef-select__box--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 聚焦线：从左往右擦出 300ms，收起 200ms */
.ef-select__box::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-select__box--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}

.ef-select__box--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}

.ef-select__box:focus-within::before,
.ef-select__box:has(.ef-select__trigger[data-state="open"])::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

/* 悬停只在没有聚焦、错误和禁用时生效，否则会盖掉聚焦墨线或状态边线 */
.ef-select__box--sunken:hover:not(:focus-within):not([data-invalid]):not(
    [data-disabled]
  ) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-select__box--outline:hover:not(:focus-within):not([data-invalid]):not(
    [data-disabled]
  ) {
  border-color: var(--ef-ink-secondary);
}

.ef-select__box[data-invalid] { border-color: var(--ef-danger); }

.ef-select__box[data-disabled] {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}

/* 错误和禁用态不画聚焦墨线：状态边线自己说事 */
.ef-select__box[data-invalid]::before,
.ef-select__box[data-disabled]::before { display: none; }

/* --- 触发器内部 ---------------------------------------------------- */
.ef-select__trigger {
  display: flex;
  height: 100%;
  min-width: 0;
  flex: 1;
  cursor: default;
  align-items: center;
  gap: 0.5rem;
  border: 0;
  background: none;
  padding: 0 0.75rem;
  color: inherit;
  font: inherit;
  text-align: left;
  outline: none;
}

.ef-select__trigger:disabled { cursor: not-allowed; }

.ef-select__value {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  overflow: hidden;
}

.ef-select__inline-label {
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
}

.ef-select__joined {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
}

.ef-select__joined-labels {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-select__count {
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  @include tabular;
}

.ef-select__placeholder {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--ef-ink-tertiary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 禁用只压外框字色；占位与计数保持参考的层级（三级 / 二级墨色） */

.ef-select__invalid {
  flex-shrink: 0;
  color: var(--ef-danger);
}

.ef-select__icon {
  display: flex;
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
  rotate: 90deg;
  transition: rotate var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-select__trigger[data-state="open"] .ef-select__icon { rotate: -90deg; }
.ef-select__box[data-disabled] .ef-select__icon { color: var(--ef-ink-disabled); }

/* --- 面板内部：只保留滚动容器 -------------------------------------- */
/*
 * 面板外壳（边框、底色、阴影、黄条、进出场）在共享 _overlay-roots.scss：
 * Portal 把 popup 挪到 body 后，data-v 只落在 Popper 外层包装上，
 * 写在这里的 .ef-select__panel 规则不会命中。
 */
/* 选项多时在面板里滚，不把页面撑长；x 轴不裁，和参考的 List 一致 */
.ef-select__viewport {
  max-height: min(var(--reka-popper-available-height, 20rem), 20rem);
  overflow-x: visible;
  overflow-y: auto;
  overscroll-behavior: contain;
}

@media (forced-colors: active) {
  .ef-select__box:focus-within::before { background: Highlight; }
  .ef-select__invalid { color: CanvasText; }
}
</style>
