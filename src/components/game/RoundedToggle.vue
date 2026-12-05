<script lang="ts">
import type { HTMLAttributes } from "vue";

/* 公开类型：选项结构与组件属性。 */
export type RoundedToggleOption = {
  value: string;
  label: string;
  disabled?: boolean;
  /** 传字符时直接画在圆形图标片里；传 true 时用 #option-icon 插槽。 */
  icon?: string | true;
  /** 只给读屏的选项名；标签里只有图标时用。 */
  "aria-label"?: string;
};

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type RoundedToggleOwnProps = {
  options: readonly RoundedToggleOption[];
  modelValue?: string | null;
  defaultValue?: string | null;
  /** 没有传 ariaLabel 时，用它当单选组的可访问名称。 */
  label?: string;
  ariaLabel?: string;
  /** 带 name 时，选中的值随表单提交。 */
  name?: string;
  /** 把控件关联到外部 form 的 id。 */
  form?: string;
  required?: boolean;
  disabled?: boolean;
};

/*
 * 公开类型：连同原生 <div> 的属性一起接受，id / style / aria-* / 事件都有补全。
 * data-* 不在 Vue 的 HTMLAttributes 里，单独补一个模板字符串索引。
 */
export type RoundedToggleProps = RoundedToggleOwnProps &
  Omit<HTMLAttributes, "defaultValue" | "onChange"> & {
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 游戏里的圆角分段选择。
 *
 * 用法：
 *   <RoundedToggle
 *     aria-label="显示模式"
 *     :options="[{ value: 'map', label: '地图' }]"
 *     default-value="map"
 *     @value-change="onChange"
 *   />
 *
 *   <RoundedToggle v-model="view" :options="views" />
 *
 * 槽位：
 *   #option-icon   每个选项的图标；拿到 { option, checked }
 *   #option-label  自定义选项文字；优先于 option.label
 *
 * 一组 role=radio 的原生按钮；方向键移动即选中，Home / End 到两端。
 * 在 Field 里自动接 label / help / error / disabled / required；
 * 传 name / form 时由隐藏的原生 radio 负责表单提交与必填校验。
 * 选中片是单独的圆角块，切换时按设计规范的弹簧走 650ms。
 */
import { computed, ref, useAttrs, type ComponentPublicInstance } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";
import { useSpringHighlight } from "./useSpringHighlight";
import { roundedGroupTarget } from "./roundedGroupKeyboard";

defineOptions({ inheritAttrs: false });

/* Boolean prop 的 default 必须显式写成 undefined：否则 Vue 会把未传当成 false，
   `??` 永远短路，Field 的 disabled / required 就传不进来。 */
const props = withDefaults(defineProps<RoundedToggleOwnProps>(), {
  defaultValue: null,
  required: undefined,
  disabled: undefined,
});

const attrs = useAttrs();

/* Field 里没显式传值就继承；显式 false 也要能压过 Field 的 true */
const fieldRef = useFieldContext();
const field = computed(() => fieldRef?.value);
const isDisabled = computed(
  () => props.disabled ?? field.value?.disabled ?? false,
);
const isRequired = computed(
  () => props.required ?? field.value?.required ?? false,
);
const labelledBy = computed(() => {
  const external = attrs["aria-labelledby"];
  if (typeof external === "string" && external) return external;
  return field.value && !field.value.group ? field.value.labelId : undefined;
});
const accessibleLabel = computed(() => {
  const external = attrs["aria-label"];
  return (
    (typeof external === "string" ? external : undefined) ??
    props.ariaLabel ??
    props.label
  );
});
const nativeInvalid = computed(() => {
  const raw = attrs["aria-invalid"];
  if (raw === "" || raw === "true" || raw === true) return true;
  if (raw === "false" || raw === false) return false;
  return undefined;
});
const isInvalid = computed(
  () => Boolean(field.value?.invalid) || nativeInvalid.value === true,
);
const describedBy = computed(() => {
  const external = attrs["aria-describedby"];
  if (typeof external === "string" && external) return external;
  return field.value?.describedBy;
});
const ariaRequired = computed(() => {
  if (isRequired.value) return true;
  const raw = attrs["aria-required"];
  return raw === "" || raw === "true" || raw === true ? true : undefined;
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  valueChange: [value: string];
}>();

const [current, setCurrent] = useControllableState<string | null>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? null,
  onChange: (next) => {
    if (next === null) return;
    emit("update:modelValue", next);
    emit("valueChange", next);
  },
});

const buttons = ref<(HTMLButtonElement | null)[]>([]);

function setButton(node: Element | ComponentPublicInstance | null, index: number) {
  buttons.value[index] = node instanceof HTMLButtonElement ? node : null;
}

const currentIndex = computed(() =>
  props.options.findIndex((option) => option.value === current.value),
);

const target = computed(() =>
  currentIndex.value >= 0 ? `translateX(${currentIndex.value * 100}%)` : null,
);

const highlight = useSpringHighlight(target);

const highlightStyle = computed(() => ({
  width: props.options.length ? `${100 / props.options.length}%` : "0%",
  transform: target.value ?? undefined,
}));

/* Tab 只进当前项；没有选中或当前项禁用时，进第一个可用项 */
const activeIndex = computed(() => {
  if (isDisabled.value) return -1;
  const index = currentIndex.value;
  const option = index >= 0 ? props.options[index] : undefined;
  if (option && !option.disabled) return index;
  return props.options.findIndex((item) => !item.disabled);
});

function tabIndexFor(index: number) {
  return index === activeIndex.value ? 0 : -1;
}

function isEnabled(index: number) {
  const option = props.options[index];
  return !isDisabled.value && Boolean(option) && !option?.disabled;
}

function selectAt(index: number, focus = false) {
  const option = props.options[index];
  if (!option || !isEnabled(index)) return;
  if (current.value !== option.value) setCurrent(option.value);
  if (focus) buttons.value[index]?.focus();
}

/*
 * 参考实现先跑使用方的 onKeyDown，再用 defaultPrevented 决定要不要兜边界。
 * 所以键盘处理放在组根上：事件从按钮冒泡上来时，外部 handler 已经先跑过。
 */
function onRootKeydown(event: KeyboardEvent) {
  const external = attrs.onKeydown as
    | ((event: KeyboardEvent) => void)
    | ((event: KeyboardEvent) => void)[]
    | undefined;
  if (Array.isArray(external)) external.forEach((handler) => handler(event));
  else external?.(event);

  if (event.defaultPrevented) return;

  /* 事件可能从选项里的插槽节点冒上来，先找回所在的按钮 */
  const target =
    event.target instanceof Element
      ? event.target.closest("[data-rounded-option]")
      : null;
  const index = buttons.value.findIndex((button) => button === target);
  if (index < 0) return;

  /* 参考只允许 Space / 点击激活，Enter 不改变选中值 */
  if (event.key === "Enter") {
    event.preventDefault();
    return;
  }

  const next = roundedGroupTarget(
    event,
    index,
    props.options.length,
    isEnabled,
  );
  if (next !== null) selectAt(next, true);
}

/* 原生校验把焦点放到隐藏 radio 上时，转回对应的可见按钮 */
function focusOption(index: number) {
  buttons.value[index]?.focus();
}

/* 去掉 keydown，避免根节点合并监听后和手动调用重一遍 */
const rootAttrs = computed(() => {
  const { onKeydown: _onKeydown, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="rootAttrs"
    class="ef-rounded-toggle"
    role="radiogroup"
    :aria-label="accessibleLabel"
    :aria-labelledby="labelledBy"
    :aria-describedby="describedBy"
    :aria-invalid="isInvalid || undefined"
    :aria-required="ariaRequired || undefined"
    :aria-disabled="isDisabled || undefined"
    :data-disabled="isDisabled ? '' : undefined"
    :data-required="isRequired ? '' : undefined"
    @keydown="onRootKeydown"
  >
    <span
      ref="highlight"
      class="ef-rounded-toggle__highlight"
      aria-hidden="true"
      :hidden="currentIndex < 0"
      :style="highlightStyle"
    />

    <button
      v-for="(option, index) in options"
      :key="option.value"
      :ref="(node) => setButton(node, index)"
      type="button"
      role="radio"
      class="ef-rounded-toggle__option"
      data-rounded-option=""
      :disabled="isDisabled || option.disabled"
      :tabindex="tabIndexFor(index)"
      :aria-checked="current === option.value"
      :aria-label="option['aria-label']"
      :data-checked="current === option.value ? '' : undefined"
      :data-unchecked="current === option.value ? undefined : ''"
      :data-disabled="isDisabled || option.disabled ? '' : undefined"
      :data-required="isRequired ? '' : undefined"
      @click="selectAt(index)"
    >
      <span
        v-if="option.icon"
        class="ef-rounded-toggle__icon"
        aria-hidden="true"
      >
        <slot
          v-if="option.icon === true"
          name="option-icon"
          :option="option"
          :checked="current === option.value"
        />
        <template v-else>{{ option.icon }}</template>
      </span>
      <span class="ef-rounded-toggle__label">
        <slot
          name="option-label"
          :option="option"
          :checked="current === option.value"
        >{{ option.label }}</slot>
      </span>
    </button>

    <!--
      原生 radio 只负责表单值、必填校验和 form 关联；键盘与可见状态走上面的按钮。
      不带 name 时也渲染，保持参考实现的 DOM；但无名的 radio 在浏览器里各自成组，
      挂 required 会要求每一项都选中，所以原生 required 只在有 name 时出现，
      没有 name 的必填语义由组根的 aria-required 承担。
    -->
    <input
      v-for="(option, index) in options"
      :key="`input-${option.value}`"
      class="ef-rounded-toggle__input"
      type="radio"
      :name="name"
      :form="form || undefined"
      :value="option.value"
      :checked="current === option.value"
      :disabled="isDisabled || option.disabled"
      :required="isRequired && Boolean(name)"
      tabindex="-1"
      aria-hidden="true"
      @focus="focusOption(index)"
    />
  </div>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-rounded-toggle {
  @include game-palette;

  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 2rem;
  border-radius: 9999px;
  background: var(--ef-game-surface-track);
  box-shadow: 0 0 3px #0004;
  font-size: 1rem;
  line-height: 1.5rem;
  isolation: isolate;
}

.ef-rounded-toggle__highlight {
  position: absolute;
  inset: 0 auto 0 0;
  z-index: 1;
  height: 100%;
  border-radius: 9999px;
  background: var(--ef-game-surface);
  box-shadow: 0 0 3px #0006;
  pointer-events: none;
  transition-property: none;
}

.ef-rounded-toggle__highlight[hidden] {
  display: none;
}

.ef-rounded-toggle__option {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 0;
  min-height: 2rem;
  padding: 0.25rem 1rem;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: var(--ef-game-ink-faint);
  font: inherit;
  cursor: pointer;
}

.ef-rounded-toggle__option[data-checked] {
  color: var(--ef-game-ink-soft);
}

.ef-rounded-toggle__option:is([disabled], [aria-disabled="true"]) {
  cursor: not-allowed;
}

.ef-rounded-toggle__option:focus-visible {
  z-index: 3;
  outline: 2px solid var(--ef-focus, var(--ef-game-focus));
  outline-offset: 2px;
}

.ef-rounded-toggle__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-rounded-toggle__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  background: var(--ef-game-ink-soft);
}

/* 原生 radio 只供表单与校验，视觉上完全让位给按钮 */
.ef-rounded-toggle__input {
  @include game-sr-only;
}

@media (forced-colors: active) {
  .ef-rounded-toggle {
    border: 1px solid ButtonText;
    background: Canvas;
    box-shadow: none;
  }

  .ef-rounded-toggle__highlight {
    background: Highlight;
    box-shadow: none;
    forced-color-adjust: none;
  }

  .ef-rounded-toggle__option {
    color: ButtonText;
  }

  .ef-rounded-toggle__option[data-checked] {
    color: HighlightText;
    forced-color-adjust: none;
  }

  .ef-rounded-toggle__option:is([disabled], [aria-disabled="true"]) {
    color: GrayText;
  }

  .ef-rounded-toggle__option:focus-visible {
    outline-color: Highlight;
  }
}
</style>
