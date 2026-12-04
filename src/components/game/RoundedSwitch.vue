<script lang="ts">
/* 公开类型：布尔开关的属性。 */
export type RoundedSwitchProps = {
  modelValue?: boolean;
  defaultValue?: boolean;
  /** 左格文字，默认 ON。 */
  onText?: string;
  /** 右格文字，默认 OFF。 */
  offText?: string;
  /** 没有传 ariaLabel 时，用它当开关的可访问名称。 */
  label?: string;
  ariaLabel?: string;
  /** 带 name 时提交 "true" 或 "false"。 */
  name?: string;
  required?: boolean;
  disabled?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 游戏里的 ON / OFF 文字开关。
 *
 * 用法：
 *   <RoundedSwitch aria-label="自动同步" default-value />
 *   <RoundedSwitch v-model="sync" aria-label="自动同步" on-text="开启" off-text="关闭" />
 *
 * 外观与 RoundedToggle 同源：深灰轨道、浅色选中片、两格等宽。
 * 选中时片在左（ON），关闭时在右（OFF）；片宽 50% + 0.5em，两片叠接。
 * 语义是一组布尔单选，不是两个独立开关；方向键与 Home / End 同分段选择。
 */
import { computed, ref, type ComponentPublicInstance } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useSpringHighlight } from "./useSpringHighlight";
import { roundedGroupTarget } from "./roundedGroupKeyboard";

const props = withDefaults(defineProps<RoundedSwitchProps>(), {
  modelValue: undefined,
  defaultValue: false,
  onText: "ON",
  offText: "OFF",
  required: false,
  disabled: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  checkedChange: [checked: boolean];
}>();

const [checked, setChecked] = useControllableState<boolean>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? false,
  onChange: (next) => {
    emit("update:modelValue", next);
    emit("checkedChange", next);
  },
});

const target = computed(() =>
  checked.value ? "translateX(0%)" : "translateX(calc(100% - 1em))",
);
const highlight = useSpringHighlight(target);

const buttons = ref<(HTMLButtonElement | null)[]>([]);
const labels = computed(() => [props.onText, props.offText]);

function setButton(node: Element | ComponentPublicInstance | null, index: number) {
  buttons.value[index] = node instanceof HTMLButtonElement ? node : null;
}

const activeIndex = computed(() => {
  if (props.disabled) return -1;
  return checked.value ? 0 : 1;
});

function tabIndexFor(index: number) {
  return index === activeIndex.value ? 0 : -1;
}

function selectAt(index: number, focus = false) {
  if (props.disabled) return;
  const next = index === 0;
  if (checked.value !== next) setChecked(next);
  if (focus) buttons.value[index]?.focus();
}

function onKeydown(event: KeyboardEvent, index: number) {
  const next = roundedGroupTarget(event, index, 2, () => !props.disabled);
  if (next !== null) selectAt(next, true);
}
</script>

<template>
  <div
    class="ef-rounded-switch"
    role="radiogroup"
    :aria-label="ariaLabel ?? label"
    :aria-required="required || undefined"
    :data-disabled="disabled ? '' : undefined"
  >
    <span
      ref="highlight"
      class="ef-rounded-switch__highlight"
      aria-hidden="true"
      :style="{ transform: target }"
    />

    <button
      v-for="(text, index) in labels"
      :key="index"
      :ref="(node) => setButton(node, index)"
      type="button"
      role="radio"
      class="ef-rounded-switch__option"
      :disabled="disabled"
      :tabindex="tabIndexFor(index)"
      :aria-checked="checked === (index === 0)"
      :data-checked="checked === (index === 0) ? '' : undefined"
      @click="selectAt(index)"
      @keydown="onKeydown($event, index)"
    >
      <span>{{ text }}</span>
    </button>

    <input
      v-if="name"
      type="hidden"
      :name="name"
      :value="checked ? 'true' : 'false'"
    />
  </div>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-rounded-switch {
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

/* 片比一半多 0.5em，两块圆片在中间叠接，和设计规范一致 */
.ef-rounded-switch__highlight {
  position: absolute;
  inset: 0 auto 0 0;
  z-index: 1;
  width: calc(50% + 0.5em);
  height: 100%;
  border-radius: 9999px;
  background: var(--ef-game-surface);
  box-shadow: 0 0 3px #0006;
  pointer-events: none;
  transition-property: none;
}

.ef-rounded-switch__option {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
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

.ef-rounded-switch__option[data-checked] {
  color: var(--ef-game-ink-soft);
}

.ef-rounded-switch__option:is([disabled], [aria-disabled="true"]) {
  cursor: not-allowed;
}

.ef-rounded-switch__option:focus-visible {
  z-index: 3;
  outline: 2px solid var(--ef-game-focus);
  outline-offset: 2px;
}

.ef-rounded-switch__option > span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (forced-colors: active) {
  .ef-rounded-switch {
    border: 1px solid ButtonText;
    background: Canvas;
    box-shadow: none;
  }

  .ef-rounded-switch__highlight {
    background: Highlight;
    box-shadow: none;
    forced-color-adjust: none;
  }

  .ef-rounded-switch__option {
    color: ButtonText;
  }

  .ef-rounded-switch__option[data-checked] {
    color: HighlightText;
    forced-color-adjust: none;
  }

  .ef-rounded-switch__option:is([disabled], [aria-disabled="true"]) {
    color: GrayText;
  }

  .ef-rounded-switch__option:focus-visible {
    outline-color: Highlight;
  }
}
</style>
