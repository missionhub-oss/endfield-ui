<script lang="ts">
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

export type RoundedToggleProps = {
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
import { computed, ref, type ComponentPublicInstance } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";
import { useSpringHighlight } from "./useSpringHighlight";
import { roundedGroupTarget } from "./roundedGroupKeyboard";

const props = withDefaults(defineProps<RoundedToggleProps>(), {
  defaultValue: null,
});

/* Field 里没显式传值就继承；显式 false 也要能压过 Field 的 true */
const fieldRef = useFieldContext();
const field = computed(() => fieldRef?.value);
const isDisabled = computed(
  () => props.disabled ?? field.value?.disabled ?? false,
);
const isRequired = computed(
  () => props.required ?? field.value?.required ?? false,
);
const labelledBy = computed(() =>
  field.value && !field.value.group ? field.value.labelId : undefined,
);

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

function onKeydown(event: KeyboardEvent, index: number) {
  const next = roundedGroupTarget(
    event,
    index,
    props.options.length,
    isEnabled,
  );
  if (next !== null) selectAt(next, true);
}
</script>

<template>
  <div
    class="ef-rounded-toggle"
    role="radiogroup"
    :aria-label="ariaLabel ?? label"
    :aria-labelledby="labelledBy"
    :aria-describedby="field?.describedBy"
    :aria-invalid="field?.invalid || undefined"
    :aria-required="isRequired || undefined"
    :aria-disabled="isDisabled || undefined"
    :data-disabled="isDisabled ? '' : undefined"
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
      @click="selectAt(index)"
      @keydown="onKeydown($event, index)"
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

    <!-- 原生 radio 只负责表单值、必填校验和 form 关联；键盘与可见状态走上面的按钮 -->
    <template v-if="name">
      <input
        v-for="option in options"
        :key="`input-${option.value}`"
        class="ef-rounded-toggle__input"
        type="radio"
        :name="name"
        :form="form || undefined"
        :value="option.value"
        :checked="current === option.value"
        :disabled="isDisabled || option.disabled"
        :required="isRequired"
        tabindex="-1"
        aria-hidden="true"
      />
    </template>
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
  outline: 2px solid var(--ef-game-focus);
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
