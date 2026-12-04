<script lang="ts">
/* 公开类型：选项结构和下拉属性。 */
export type RoundedSelectOption<T extends string = string> = {
  value: T;
  label: string;
  disabled?: boolean;
  /** 不进入面板，也不参与键盘导航。 */
  hidden?: boolean;
  /** 行首的短字符；传 true 时用 #option-left 插槽。 */
  left?: string | true;
  /** 行尾的短字符；传 true 时用 #option-right 插槽。 */
  right?: string | true;
  /** 标签不是纯文字时，给键盘查找用的文字。 */
  textValue?: string;
};

export type RoundedSelectProps<T extends string = string> = {
  options: readonly RoundedSelectOption<T>[];
  modelValue?: T | null;
  defaultValue?: T | null;
  placeholder?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  id?: string;
  ariaLabel?: string;
};
</script>

<script setup lang="ts" generic="T extends string = string">
/*
 * 圆角下拉选择：胶囊触发器 + 半覆盖的灰色面板。
 *
 * 用法：
 *   <RoundedSelect
 *     aria-label="地区"
 *     :options="[{ value: 'valley', label: '四号谷地' }]"
 *     default-value="valley"
 *     @value-change="onChange"
 *   />
 *
 *   <RoundedSelect v-model="region" :options="regions" placeholder="请选择" />
 *
 * 槽位：
 *   #option-left   行首内容，拿到 { option, selected }
 *   #option-label  自定义标签文字
 *   #option-right  行尾内容
 *
 * 焦点、键盘、定位由 reka-ui Select 负责；面板挂在 body 下，
 * 顶部与触发器下半部重叠，触发器在面板里用一块镜像继续显示。
 */
import { computed, ref, useAttrs, watch } from "vue";
import {
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldControl } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RoundedSelectProps<T>>(), {
  modelValue: undefined,
  open: undefined,
  disabled: undefined,
  required: undefined,
  invalid: undefined,
  defaultValue: null,
  defaultOpen: false,
  placeholder: "",
});

const emit = defineEmits<{
  "update:modelValue": [value: T];
  "update:open": [value: boolean];
  valueChange: [value: T];
  openChange: [value: boolean];
}>();

const attrs = useAttrs();

const {
  id,
  disabled,
  required,
  invalid: fieldInvalid,
  describedBy,
} = useFieldControl({
  id: props.id,
  disabled: props.disabled,
  required: props.required,
  invalid: props.invalid,
});

const invalid = computed(
  () =>
    fieldInvalid.value ||
    attrs["aria-invalid"] === "true" ||
    attrs["aria-invalid"] === true,
);

/* class / style 给外框；其余原生属性落到触发器上 */
const containerAttrs = computed(() => ({
  class: attrs.class,
  style: attrs.style,
}));

const triggerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    "aria-describedby": _describedBy,
    "aria-invalid": _invalid,
    ...rest
  } = attrs;
  return rest;
});

const mergedDescribedBy = computed(() => {
  const external = attrs["aria-describedby"];
  return (
    [describedBy.value, typeof external === "string" ? external : undefined]
      .filter(Boolean)
      .join(" ") || undefined
  );
});

const [current, setCurrent] = useControllableState<T | null>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? null,
  onChange: (next) => {
    if (next === null) return;
    emit("update:modelValue", next);
    emit("valueChange", next);
  },
});

const [expanded, setExpanded] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => {
    emit("update:open", next);
    emit("openChange", next);
  },
});

/* 禁用时收起；受控模式下交给使用方自己关 */
watch([disabled, expanded], () => {
  if (disabled.value && expanded.value && props.open === undefined) {
    setExpanded(false);
  }
});

const hovered = ref(false);
const pressed = ref(false);

const visibleOptions = computed(() =>
  props.options.filter((option) => !option.hidden),
);

const selectedOption = computed(() =>
  props.options.find((option) => option.value === current.value),
);

const currentLabel = computed(
  () => selectedOption.value?.label ?? props.placeholder ?? "",
);

function handleValueChange(next: unknown) {
  if (typeof next !== "string" || next === current.value) return;
  setCurrent(next as T);
}

function handleOpenChange(next: boolean) {
  if (next && disabled.value) return;
  setExpanded(next);
}

function onPointerDown(event: PointerEvent) {
  if (event.button === 0) pressed.value = true;
}

function onPointerEnter(event: PointerEvent) {
  hovered.value = event.pointerType !== "touch";
}
</script>

<template>
  <div
    v-bind="containerAttrs"
    class="ef-rounded-select"
    :data-invalid="invalid ? '' : undefined"
  >
    <SelectRoot
      :open="expanded"
      :model-value="current"
      :name="name"
      :required="required"
      :disabled="disabled"
      @update:model-value="handleValueChange"
      @update:open="handleOpenChange"
    >
      <SelectTrigger
        v-bind="triggerAttrs"
        :id="id"
        class="ef-rounded-select__trigger"
        :aria-label="ariaLabel"
        :aria-describedby="mergedDescribedBy"
        :aria-invalid="invalid || undefined"
        @pointerenter="onPointerEnter"
        @pointerleave="hovered = false; pressed = false"
        @pointerdown="onPointerDown"
        @pointerup="pressed = false"
        @pointercancel="pressed = false"
      >
        <SelectValue
          class="ef-rounded-select__value"
          :placeholder="placeholder"
        />
        <SelectIcon
          class="ef-rounded-select__chevron"
          :data-open="expanded ? '' : undefined"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 1024 1024"
            width="0.6em"
            height="0.6em"
            fill="currentColor"
          >
            <path
              d="M957.056 338.624C951.84 327.296 940.512 320 928 320H96c-12.512 0-23.84 7.296-29.088 18.624-5.216 11.36-3.328 24.704 4.768 34.208l416 485.344c6.08 7.104 14.944 11.2 24.288 11.2s18.208-4.096 24.288-11.2l416-485.344c8.096-9.472 9.952-22.88 4.768-34.208Z"
            />
          </svg>
        </SelectIcon>
      </SelectTrigger>

      <SelectPortal>
        <SelectContent
          as-child
          position="popper"
          side="bottom"
          align="start"
          :side-offset="-16"
          :collision-padding="8"
          :body-lock="false"
          :disable-outside-pointer-events="false"
        >
          <!-- as-child：面板本身就是 reka 的内容元素，data-state / data-side 都落在它上面 -->
          <div class="ef-rounded-select__panel">
            <!-- 触发器下半部被面板盖住，这里画一块镜像接回去 -->
            <span
              class="ef-rounded-select__mirror"
              aria-hidden="true"
              :data-hovered="hovered ? '' : undefined"
              :data-pressed="pressed ? '' : undefined"
              :data-invalid="invalid ? '' : undefined"
            >
              <span class="ef-rounded-select__value">{{ currentLabel }}</span>
              <span
                class="ef-rounded-select__chevron"
                :data-open="expanded ? '' : undefined"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 1024 1024"
                  width="0.6em"
                  height="0.6em"
                  fill="currentColor"
                >
                  <path
                    d="M957.056 338.624C951.84 327.296 940.512 320 928 320H96c-12.512 0-23.84 7.296-29.088 18.624-5.216 11.36-3.328 24.704 4.768 34.208l416 485.344c6.08 7.104 14.944 11.2 24.288 11.2s18.208-4.096 24.288-11.2l416-485.344c8.096-9.472 9.952-22.88 4.768-34.208Z"
                  />
                </svg>
              </span>
            </span>

            <SelectViewport class="ef-rounded-select__viewport">
            <SelectItem
              v-for="option in visibleOptions"
              :key="option.value"
              :value="option.value"
              :text-value="option.textValue ?? option.label"
              :disabled="option.disabled"
              class="ef-rounded-select__option"
            >
              <span
                v-if="option.left !== undefined"
                class="ef-rounded-select__left"
              >
                <slot
                  v-if="option.left === true"
                  name="option-left"
                  :option="option"
                  :selected="option.value === current"
                />
                <template v-else>{{ option.left }}</template>
              </span>

              <SelectItemText class="ef-rounded-select__label">
                <slot
                  name="option-label"
                  :option="option"
                  :selected="option.value === current"
                >{{ option.label }}</slot>
              </SelectItemText>

              <span
                v-if="option.right !== undefined"
                class="ef-rounded-select__right"
              >
                <slot
                  v-if="option.right === true"
                  name="option-right"
                  :option="option"
                  :selected="option.value === current"
                />
                <template v-else>{{ option.right }}</template>
              </span>

              <span class="ef-rounded-select__check">
                <SelectItemIndicator>
                  <svg
                    aria-hidden="true"
                    width="0.85em"
                    height="0.85em"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </SelectItemIndicator>
              </span>
            </SelectItem>
          </SelectViewport>
          </div>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </div>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-rounded-select {
  @include game-palette;

  position: relative;
  width: 100%;
  min-width: 0;
  color: var(--ef-game-ink-soft);
}

.ef-rounded-select__trigger {
  position: relative;
  z-index: 1;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  width: 100%;
  min-height: 2rem;
  gap: 0.5rem;
  padding: 0.25rem 0.625rem 0.25rem 0.875rem;
  border: 0;
  border-radius: 9999px;
  background: var(--ef-game-surface);
  color: inherit;
  font: inherit;
  line-height: 1.5rem;
  text-align: left;
  cursor: default;
  box-shadow:
    0 4px 6px -1px rgb(0 0 0 / 10%),
    0 2px 4px -2px rgb(0 0 0 / 10%);
}

.ef-rounded-select__trigger:hover:not(:disabled) {
  background: var(--ef-game-surface-hover);
}

.ef-rounded-select__trigger:active:not(:disabled) {
  background: var(--ef-game-surface);
}

.ef-rounded-select__trigger:disabled {
  background: color-mix(in srgb, var(--ef-game-surface) 40%, transparent);
  color: var(--ef-game-ink-ghost);
  cursor: not-allowed;
  box-shadow: none;
}

.ef-rounded-select__trigger:focus-visible {
  outline: 2px solid var(--ef-game-focus);
  outline-offset: 2px;
}

.ef-rounded-select[data-invalid] .ef-rounded-select__trigger,
.ef-rounded-select__mirror[data-invalid] {
  outline: 2px solid var(--ef-game-red);
  outline-offset: 1px;
}

.ef-rounded-select__value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ef-rounded-select__chevron {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  transition: transform 300ms ease;
}

.ef-rounded-select__chevron[data-open] {
  transform: rotate(180deg);
}

/* --- 面板 --------------------------------------------------------- */

.ef-rounded-select__panel {
  @include game-palette;

  position: relative;
  z-index: var(--ef-z-overlay);
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  width: max-content;
  min-width: var(--reka-popper-anchor-width, 0);
  max-width: min(var(--reka-popper-available-width, 100vw), calc(100vw - 1rem));
  max-height: min(var(--reka-popper-available-height, 100vh), 16rem);
  padding-top: 22px;
  border-radius: 0 0 6px 6px;
  background: var(--ef-game-surface-panel);
  color: var(--ef-game-ink-soft);
  box-shadow:
    0 4px 6px -1px rgb(0 0 0 / 10%),
    0 2px 4px -2px rgb(0 0 0 / 10%);
  transform-origin: top;
}

.ef-rounded-select__panel[data-side="top"] {
  padding-top: 0;
  padding-bottom: 22px;
  border-radius: 6px 6px 0 0;
  transform-origin: bottom;
}

.ef-rounded-select__panel[data-state="open"] {
  animation: ef-rounded-select-open 150ms ease-out both;
}

.ef-rounded-select__panel[data-state="closed"] {
  animation: ef-rounded-select-close 150ms ease-out both;
}

@keyframes ef-rounded-select-open {
  from {
    opacity: 0;
    transform: scaleY(0);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

@keyframes ef-rounded-select-close {
  from {
    opacity: 1;
    transform: scaleY(1);
  }
  to {
    opacity: 0;
    transform: scaleY(0);
  }
}

/* 镜像触发器：盖住面板上沿，和上面的胶囊严丝合缝 */
.ef-rounded-select__mirror {
  position: absolute;
  top: -16px;
  left: 0;
  z-index: 2;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  width: var(--reka-popper-anchor-width, 100%);
  height: var(--reka-popper-anchor-height, 2rem);
  gap: 0.5rem;
  padding: 0.25rem 0.625rem 0.25rem 0.875rem;
  border-radius: 9999px;
  background: var(--ef-game-surface);
  color: var(--ef-game-ink-soft);
  font: inherit;
  line-height: 1.5rem;
  box-shadow:
    0 4px 6px -1px rgb(0 0 0 / 10%),
    0 2px 4px -2px rgb(0 0 0 / 10%);
  pointer-events: none;
}

.ef-rounded-select__panel[data-side="top"] .ef-rounded-select__mirror {
  top: auto;
  bottom: -16px;
}

.ef-rounded-select__mirror[data-hovered] {
  background: var(--ef-game-surface-hover);
}

.ef-rounded-select__mirror[data-pressed] {
  background: var(--ef-game-surface);
}

.ef-rounded-select__mirror .ef-rounded-select__value {
  flex: 1;
}

/* --- 选项与滚动 --------------------------------------------------- */

.ef-rounded-select__viewport {
  flex: 1;
  min-height: 0;
  overscroll-behavior: contain;
  border-radius: 0 0 6px 6px;
  outline: none;
}

/* reka 默认把滚动条藏掉；这里加回一条细轨 */
.ef-rounded-select__viewport[data-reka-select-viewport] {
  @include game-scrollbar;

  &::-webkit-scrollbar {
    display: block;
  }
}

.ef-rounded-select__option {
  position: relative;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  width: 100%;
  min-width: 0;
  padding: 0.375rem 0.25rem;
  font: inherit;
  line-height: 1.5rem;
  text-align: left;
  outline: none;
  cursor: default;
  user-select: none;
}

.ef-rounded-select__option[data-highlighted]:not(
    [data-state="checked"]
  ):not([data-disabled]) {
  background: var(--ef-game-surface-hover);
}

.ef-rounded-select__option[data-state="checked"]:not([data-disabled]) {
  background: var(--ef-game-surface-selected);
  color: #fff;
}

.ef-rounded-select__option[data-state="checked"]::before {
  position: absolute;
  top: 50%;
  left: 1.5px;
  width: 2.5px;
  height: 18px;
  border-radius: 9999px;
  background: #fff;
  transform: translateY(-50%);
  content: "";
}

.ef-rounded-select__option[data-disabled] {
  color: var(--ef-game-ink-ghost);
  cursor: not-allowed;
}

.ef-rounded-select__option:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.ef-rounded-select__label {
  flex: 1;
  min-width: 0;
  margin-inline: 0.5rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-rounded-select__left,
.ef-rounded-select__right {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

.ef-rounded-select__left {
  margin-left: 0.25rem;
}

.ef-rounded-select__right {
  margin-right: 0.25rem;
}

.ef-rounded-select__check {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1rem;
}

@media (prefers-reduced-motion: reduce) {
  .ef-rounded-select__chevron {
    transition: none;
  }

  .ef-rounded-select__panel {
    animation: none;
  }
}

@media (forced-colors: active) {
  .ef-rounded-select__trigger,
  .ef-rounded-select__panel,
  .ef-rounded-select__mirror {
    border: 1px solid ButtonText;
    background: Canvas;
    color: ButtonText;
    box-shadow: none;
  }

  .ef-rounded-select__trigger:disabled,
  .ef-rounded-select__option[data-disabled] {
    color: GrayText;
  }

  .ef-rounded-select__option[data-state="checked"]:not([data-disabled]) {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }

  .ef-rounded-select__option[data-state="checked"]::before {
    background: currentColor;
  }

  .ef-rounded-select__viewport[data-reka-select-viewport]::-webkit-scrollbar-thumb {
    background: ButtonText;
  }
}
</style>
