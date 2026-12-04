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
  SelectViewport,
} from "reka-ui";
import { StatusDanger } from "../../icons/StatusDanger";
import { TriangleRight } from "../../icons/TriangleRight";
import { useFieldControl } from "../../composables/useField";
import { useControllableState } from "../../composables/useControllableState";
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

/* 受控 / 非受控共用；单选空值是 null，多选空值是 [] */
const [model, setModel] = useControllableState<string | string[] | null>({
  value: () => props.modelValue,
  defaultValue:
    props.defaultValue ?? (props.multiple ? ([] as string[]) : null),
  onChange: (next) => emit("update:modelValue", next),
});

const selectedValues = computed<string[]>(() => {
  if (props.multiple) return Array.isArray(model.value) ? model.value : [];
  return typeof model.value === "string" && model.value !== ""
    ? [model.value]
    : [];
});

/* 触发器按 items 的顺序显示，和后端返回的顺序无关 */
const selectedOptions = computed(() =>
  props.items.filter((item) => selectedValues.value.includes(item.value)),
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
  return rest;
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

/* 多选时 Reka 给数组；单选给字符串 */
function onModelUpdate(next: string | string[] | undefined) {
  if (props.multiple) {
    setModel(Array.isArray(next) ? [...next] : []);
    return;
  }
  setModel(typeof next === "string" && next !== "" ? next : null);
}

function onOpenUpdate(next: boolean) {
  if (next) syncPanelScope();
  emit("update:open", next);
}

provide(SELECT_MULTIPLE_KEY, computed(() => props.multiple));
provide(SELECT_PANEL_KEY, computed(() => props.panelVariant));
</script>

<template>
  <SelectRoot
    :model-value="rootModel"
    :open="open"
    :default-open="defaultOpen"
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
      >
        <span class="ef-select__value">
          <slot name="value" :selected="selectedOptions">
            <template v-if="multiple">
              <span v-if="selectedOptions.length" class="ef-select__joined">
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
              <span v-else class="ef-select__placeholder">
                <LabelContent :content="placeholder" />
              </span>
            </template>
            <template v-else>
              <span v-if="singleOption" class="ef-select__joined-labels">
                <LabelContent :content="singleOption.label" />
              </span>
              <span v-else class="ef-select__placeholder">
                <LabelContent :content="placeholder" />
              </span>
            </template>
          </slot>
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
        class="ef-select__panel"
        :data-theme="panelThemeAttr"
        :data-variant="panelVariant"
        :data-choice="panelChoice"
        :aria-multiselectable="multiple ? 'true' : undefined"
        position="popper"
        side="bottom"
        align="start"
        :side-offset="4"
      >
        <SelectViewport class="ef-select__viewport">
          <!-- 默认内容：slot 没给时才用 items 自动生成；给了就用调用方的分组结构 -->
          <slot>
            <SelectItem
              v-for="item in items"
              :key="item.value"
              :value="item.value"
              :disabled="item.disabled"
            >
              <LabelContent :content="item.label" />
            </SelectItem>
          </slot>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>

    <!-- 表单真正读的是这些隐藏字段：值不依赖面板里的选项是否已注册 -->
    <template v-if="name">
      <input
        v-for="value in selectedValues"
        :key="value"
        type="hidden"
        :name="name"
        :value="value"
        :disabled="control.disabled.value"
      />
    </template>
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

  @media (forced-colors: active) {
    border: 1px solid Canvas;
  }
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

.ef-select__box[data-disabled] .ef-select__placeholder,
.ef-select__box[data-disabled] .ef-select__count {
  color: var(--ef-ink-disabled);
}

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

/* --- 面板：1px 边、柔光、左上角一截行动黄 -------------------------- */
.ef-select__panel {
  --ef-select-shift-x: 0px;
  --ef-select-shift-y: calc(var(--ef-motion-shift) * -1);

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
}

/* 面板在哪一侧，就从哪一侧挪过来 4px */
.ef-select__panel[data-side="top"] {
  --ef-select-shift-y: var(--ef-motion-shift);
}

.ef-select__panel[data-side="left"] {
  --ef-select-shift-x: var(--ef-motion-shift);
}

.ef-select__panel[data-side="right"] {
  --ef-select-shift-x: calc(var(--ef-motion-shift) * -1);
}

/* 进场：淡入 200ms；位移 300ms，和顶部黄条同一拍。退场只淡出 */
.ef-select__panel[data-state="open"] {
  animation:
    ef-select-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
    ef-select-shift-in var(--ef-duration-base) var(--ef-ease-exit);
}

.ef-select__panel[data-state="closed"] {
  animation: ef-select-fade-out var(--ef-duration-fast) var(--ef-ease-standard)
    forwards;
}

/* 一截 7px 高的黄条，末端切一刀；它是面板的记号，不是装饰边 */
.ef-select__panel::before {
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
}

/* 打开时从 0 伸到半宽；没有退场收回规则，面板直接淡出 */
.ef-select__panel[data-state="open"]::before {
  animation: ef-select-bar-in var(--ef-duration-base) var(--ef-ease-exit);
}

/* 选项多时在面板里滚，不把页面撑长 */
.ef-select__viewport {
  max-height: min(var(--reka-popper-available-height, 20rem), 20rem);
  overflow-y: auto;
  overscroll-behavior: contain;
}

@keyframes ef-select-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-select-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-select-shift-in {
  from {
    translate: var(--ef-select-shift-x) var(--ef-select-shift-y);
  }
}

@keyframes ef-select-bar-in {
  from {
    transform: scaleX(0);
  }
}

@media (forced-colors: active) {
  .ef-select__box:focus-within::before { background: Highlight; }
  .ef-select__invalid { color: CanvasText; }
  .ef-select__panel { border-color: CanvasText; }
  .ef-select__panel::before { display: none; }
}
</style>
