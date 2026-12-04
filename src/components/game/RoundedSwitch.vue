<script lang="ts">
import type { VNodeChild } from "vue";

/* 公开类型：布尔开关的属性。 */
export type RoundedSwitchProps = {
  modelValue?: boolean;
  defaultValue?: boolean;
  /** 左格内容，默认 ON；#on 插槽优先。 */
  onText?: VNodeChild;
  /** 右格内容，默认 OFF；#off 插槽优先。 */
  offText?: VNodeChild;
  /** 没有传 ariaLabel 时，用它当开关的可访问名称。 */
  label?: string;
  ariaLabel?: string;
  /** 带 name 时提交 "true" 或 "false"；禁用时不提交。 */
  name?: string;
  /** 外部表单 id；开关不在 <form> 里时用。 */
  form?: string;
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
 *   <Field label="自动同步" help="只同步这台设备。">
 *     <RoundedSwitch v-model="sync" />
 *   </Field>
 *
 * 槽位：
 *   #on   左格内容，默认 onText
 *   #off  右格内容，默认 offText
 *
 * 外观与 RoundedToggle 同源：深灰轨道、浅色选中片、两格等宽。
 * 选中时片在左（ON），关闭时在右（OFF）；片宽 50% + 0.5em，两片叠接。
 * 语义是一组布尔单选，不是两个独立开关；方向键与 Home / End 同分段选择。
 * 在 Field 里自动继承标签、描述、错误态、禁用和必填。
 */
import { computed, ref, useAttrs, type ComponentPublicInstance } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext, useFieldControl } from "../../composables/useField";
import { useSpringHighlight } from "./useSpringHighlight";
import { roundedGroupTarget } from "./roundedGroupKeyboard";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RoundedSwitchProps>(), {
  modelValue: undefined,
  defaultValue: false,
  onText: "ON",
  offText: "OFF",
  required: undefined,
  disabled: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  checkedChange: [checked: boolean];
}>();

const attrs = useAttrs();
const field = useFieldContext();
/* 传 getter 而不是 props 的快照：useFieldControl 里的 computed 每次求值
   都会重读 props，运行期切换 disabled / required 才会一路传到模板。 */
const {
  disabled,
  required,
  invalid: fieldInvalid,
  describedBy: fieldDescribedBy,
} = useFieldControl({
  get disabled() {
    return props.disabled;
  },
  get required() {
    return props.required;
  },
});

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

const root = ref<HTMLDivElement | null>(null);
const buttons = ref<(HTMLButtonElement | null)[]>([]);
const optionSlots = ["on", "off"] as const;

function setButton(node: Element | ComponentPublicInstance | null, index: number) {
  buttons.value[index] = node instanceof HTMLButtonElement ? node : null;
}

const activeIndex = computed(() => {
  if (disabled.value) return -1;
  return checked.value ? 0 : 1;
});

function tabIndexFor(index: number) {
  return index === activeIndex.value ? 0 : -1;
}

function selectAt(index: number, focus = false) {
  if (disabled.value) return;
  const next = index === 0;
  if (checked.value !== next) setChecked(next);
  if (focus) buttons.value[index]?.focus();
}

/* 方向键在选项上先处理；Home / End 留给根节点，使用方的 keydown 才能拦 */
function onOptionKeydown(event: KeyboardEvent, index: number) {
  if (event.key === "Home" || event.key === "End") return;
  const next = roundedGroupTarget(event, index, 2, () => !disabled.value);
  if (next !== null) selectAt(next, true);
}

/* 参考实现先跑使用方的 onKeyDown，再用 defaultPrevented 决定要不要兜边界 */
function onRootKeydown(event: KeyboardEvent) {
  const external = attrs.onKeydown as
    | ((event: KeyboardEvent) => void)
    | ((event: KeyboardEvent) => void)[]
    | undefined;
  if (Array.isArray(external)) external.forEach((handler) => handler(event));
  else external?.(event);

  if (event.defaultPrevented) return;
  if (event.key !== "Home" && event.key !== "End") return;
  const next = roundedGroupTarget(
    event,
    checked.value ? 0 : 1,
    2,
    () => !disabled.value,
  );
  if (next !== null) selectAt(next, true);
}

/* 富内容走插槽；onText / offText 仍可放节点，用函数组件原样画出来 */
const OnContent = () => props.onText;
const OffContent = () => props.offText;

const nativeInvalid = computed(() => {
  const raw = attrs["aria-invalid"];
  if (raw === "" || raw === "true" || raw === true) return true;
  if (raw === "false" || raw === false) return false;
  return undefined;
});

const invalid = computed(
  () => fieldInvalid.value || nativeInvalid.value === true,
);

const ariaRequired = computed(() => {
  if (required.value) return true;
  const raw = attrs["aria-required"];
  return raw === "" || raw === "true" || raw === true ? true : undefined;
});

const describedBy = computed(() => {
  const external = attrs["aria-describedby"];
  return (
    [typeof external === "string" ? external : undefined, fieldDescribedBy.value]
      .filter(Boolean)
      .join(" ") || undefined
  );
});

const labelledBy = computed(() => {
  const external = attrs["aria-labelledby"];
  if (typeof external === "string" && external) return external;
  /* group 模式由 fieldset / legend 命名，内部单选组不再重复挂标签 */
  if (field?.value.group) return undefined;
  return field?.value.labelId;
});

const accessibleLabel = computed(() => {
  const external = attrs["aria-label"];
  return (
    (typeof external === "string" ? external : undefined) ??
    props.ariaLabel ??
    props.label
  );
});

/* 去掉 keydown，避免根节点合并监听后和手动调用重一遍 */
const rootAttrs = computed(() => {
  const { onKeydown: _onKeydown, ...rest } = attrs;
  return rest;
});

defineExpose({
  el: root,
  focus: () => buttons.value[activeIndex.value]?.focus(),
  blur: () => buttons.value[activeIndex.value]?.blur(),
});
</script>

<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    class="ef-rounded-switch"
    role="radiogroup"
    :aria-label="accessibleLabel"
    :aria-labelledby="labelledBy"
    :aria-describedby="describedBy"
    :aria-invalid="invalid || undefined"
    :aria-required="ariaRequired || undefined"
    :data-disabled="disabled ? '' : undefined"
    @keydown="onRootKeydown"
  >
    <span
      ref="highlight"
      class="ef-rounded-switch__highlight"
      aria-hidden="true"
      :style="{ transform: target }"
    />

    <button
      v-for="(slotName, index) in optionSlots"
      :key="slotName"
      :ref="(node) => setButton(node, index)"
      type="button"
      role="radio"
      class="ef-rounded-switch__option"
      data-rounded-option=""
      :disabled="disabled"
      :tabindex="tabIndexFor(index)"
      :aria-checked="checked === (index === 0)"
      :data-checked="checked === (index === 0) ? '' : undefined"
      @click="selectAt(index)"
      @keydown="onOptionKeydown($event, index)"
    >
      <span>
        <slot :name="slotName">
          <component :is="index === 0 ? OnContent : OffContent" />
        </slot>
      </span>
    </button>

    <input
      v-if="name"
      type="hidden"
      :name="name"
      :form="form"
      :value="checked ? 'true' : 'false'"
      :disabled="disabled || undefined"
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
