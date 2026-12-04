<script lang="ts">
/*
 * 日期选择：一个字段，点开是一块带月历的面板。值是 `YYYY-MM-DD` 的字符串。
 * 触发器是按钮，不能打字——要打字用原生的 `<Input type="date">`。
 *
 * 用法：
 *   <DatePicker v-model="day" aria-label="发车日期" today="2026-10-09" />
 *   <Field label="发车日期"><DatePicker v-model="day" /></Field>
 *   <DatePicker v-model="day" name="depart" variant="outline" size="lg" />
 *
 * 每个日期选择都要有标签：放进 Field，或者自己传 aria-label。
 * 选一段用 DateRangePicker。
 */

export type DatePickerSize = "sm" | "md" | "lg";
export type DatePickerVariant = "sunken" | "outline";

export type DatePickerProps = {
  /** 选中的那一天；没选是 `null`。 */
  modelValue?: string | null;
  defaultValue?: string | null;
  /** 没选时显示的提示。 */
  placeholder?: string;
  /** 表单字段名：选中的值（`YYYY-MM-DD`）会随表单提交。 */
  name?: string;
  /** sunken 凹陷底 + 一条底边线（默认），outline 四边描边。 */
  variant?: DatePickerVariant;
  /** 32 / 40 / 56px 高。 */
  size?: DatePickerSize;
  /** 日期怎么写。默认 `2026.10.09`。 */
  format?: (date: string) => string;
  /** 错误态。放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
  disabled?: boolean;
  /** 必填：面板里没有“清除”。 */
  required?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  /** 面板的可访问名称。 */
  panelLabel?: string;
  todayLabel?: string;
  clearLabel?: string;
  id?: string;
  /** 能选的最早一天。 */
  min?: string;
  /** 能选的最晚一天。 */
  max?: string;
  /** 返回真的日子不可选。 */
  isDateDisabled?: (date: string) => boolean;
  weekStartsOn?: 0 | 1;
  locale?: string;
  /** 哪一天算“今天”。默认取本地时间。 */
  today?: string;
};
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, watch } from "vue";
import {
  PopoverAnchor,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from "reka-ui";
import Calendar, { type DateRange } from "./Calendar.vue";
import { StatusDanger } from "../../icons/StatusDanger";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { clampDate, today as localToday } from "../../lib/date";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DatePickerProps>(), {
  defaultValue: null,
  placeholder: "选择日期",
  variant: "sunken",
  size: "md",
  invalid: undefined,
  disabled: undefined,
  required: undefined,
  open: undefined,
  defaultOpen: false,
  panelLabel: "选择日期",
  todayLabel: "今天",
  clearLabel: "清除",
});

const emit = defineEmits<{
  "update:modelValue": [value: string | null];
  "update:open": [open: boolean];
  change: [value: string | null];
}>();

const attrs = useAttrs();
const panelRef = ref<HTMLElement | null>(null);

/* 外框拿 class/style 与其余原生属性；aria-* 给里面的按钮 */
const fieldAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  const { ["aria-label"]: _label, ["aria-describedby"]: _describedBy, ...clean } = rest;
  return clean;
});

/* Field 提供 id / 禁用 / 必填 / 错误 / 描述；控件上显式传的优先 */
const field = useFieldContext();

const controlId = computed(() => props.id ?? field?.value.controlId);
const disabled = computed(() => props.disabled ?? field?.value.disabled ?? false);
const required = computed(() => props.required ?? field?.value.required ?? false);
const invalid = computed(() => props.invalid ?? field?.value.invalid ?? false);
const describedBy = computed(() => {
  const list = [attrs["aria-describedby"] as string | undefined, field?.value.describedBy];
  return list.filter(Boolean).join(" ") || undefined;
});

const [value, setValue] = useControllableState<string | null>({
  value: () => props.modelValue, // 父组件传了就是受控
  defaultValue: props.defaultValue,
  onChange: (next) => emit("update:modelValue", next),
});

const [open, setOpen] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: props.defaultOpen,
  onChange: (next) => emit("update:open", next),
});

/* 默认写成 2026.10.09；format 只负责“怎么写”，不参与日期计算 */
const dottedDate = (date: string) => date.replaceAll("-", ".");
const formatter = computed(() => props.format ?? dottedDate);
const ariaLabel = computed(() => attrs["aria-label"] as string | undefined);
const display = computed(() =>
  value.value === null ? null : formatter.value(value.value),
);

const fallbackToday = localToday();
const todayDate = computed(() => props.today ?? fallbackToday);
const todayUnavailable = computed(
  () =>
    clampDate(todayDate.value, props.min, props.max) !== todayDate.value ||
    (props.isDateDisabled?.(todayDate.value) ?? false),
);

const iconSize = computed(() => (props.size === "sm" ? 14 : props.size === "lg" ? 20 : 16));

const classes = computed(() => [
  "ef-date-field",
  `ef-date-field--${props.variant}`,
  `ef-date-field--${props.size}`,
  {
    "is-invalid": invalid.value,
    "is-disabled": disabled.value,
  },
]);

function pick(next: string | null) {
  setValue(next);
  emit("change", next); // 包括清除时的 null
  setOpen(false); // 选一天就关；清除也关
}

/* 月历的 change 也可能是区间；单日字段只接字符串 */
function onCalendarChange(next: string | DateRange) {
  if (typeof next === "string") pick(next);
}

/* 面板落位到外框而不是按钮：否则差出一条边线的宽度 */
function patchPanelLabel() {
  const panel = panelRef.value?.closest<HTMLElement>('[role="dialog"]');
  if (!panel) return;
  // Reka 默认用触发按钮当 aria-labelledby；这里换成面板自己的名称
  panel.removeAttribute("aria-labelledby");
  panel.setAttribute("aria-label", props.panelLabel);
}

/* 打开时焦点落在月历里能被 Tab 停到的那一天：选中的，没选时是今天 */
function onOpenAutoFocus(event: Event) {
  event.preventDefault();
  void (async () => {
    await nextTick();
    patchPanelLabel();
    panelRef.value
      ?.querySelector<HTMLElement>('[data-date][tabindex="0"]')
      ?.focus();
  })();
}

watch(open, async (next) => {
  if (!next) return;
  await nextTick();
  patchPanelLabel();
});
</script>

<template>
  <PopoverRoot :open="open" @update:open="setOpen">
    <PopoverAnchor as-child>
      <div
        v-bind="fieldAttrs"
        :class="[attrs.class, classes]"
        :style="attrs.style"
        :data-variant="variant"
        :data-size="size"
        :data-invalid="invalid ? '' : undefined"
      >
        <PopoverTrigger as-child>
          <button
            :id="controlId"
            type="button"
            :disabled="disabled"
            :aria-label="ariaLabel"
            :aria-invalid="invalid || undefined"
            :aria-required="required || undefined"
            :aria-describedby="describedBy"
            class="ef-date-field__trigger"
          >
            <span v-if="display === null" class="ef-date-field__placeholder">
              <slot name="placeholder">{{ placeholder }}</slot>
            </span>
            <span v-else class="ef-date-field__value">{{ display }}</span>

            <StatusDanger
              v-if="invalid"
              :size="iconSize"
              class="ef-date-field__invalid"
            />
            <CalendarIcon
              :size="iconSize"
              class="ef-date-field__icon"
              :class="{ 'is-disabled': disabled }"
            />
          </button>
        </PopoverTrigger>

        <!-- 表单提交用；禁用时浏览器不提交它 -->
        <input
          v-if="name !== undefined"
          type="hidden"
          :name="name"
          :value="value ?? ''"
          :disabled="disabled"
        />
      </div>
    </PopoverAnchor>

    <PopoverPortal>
      <PopoverContent
        side="bottom"
        align="start"
        :side-offset="4"
        class="ef-date-panel"
        @open-auto-focus="onOpenAutoFocus"
      >
        <div ref="panelRef" class="ef-date-panel__body">
          <Calendar
            :model-value="value"
            :min="min"
            :max="max"
            :is-date-disabled="isDateDisabled"
            :week-starts-on="weekStartsOn"
            :locale="locale"
            :today="today"
            @change="onCalendarChange"
          />

          <div class="ef-date-panel__footer">
            <button
              type="button"
              :disabled="todayUnavailable"
              class="ef-date-panel__action"
              @click="pick(todayDate)"
            >
              {{ todayLabel }}
            </button>
            <button
              v-if="!required"
              type="button"
              :disabled="value === null"
              class="ef-date-panel__action"
              @click="pick(null)"
            >
              {{ clearLabel }}
            </button>
          </div>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 外框：和输入框同一套画法 -------------------------------------- */

.ef-date-field {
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

.ef-date-field--sm { height: 2rem; font-size: var(--ef-text-sm); }
.ef-date-field--md { height: 2.5rem; font-size: var(--ef-text-base); }
.ef-date-field--lg { height: 3.5rem; font-size: var(--ef-text-lg); }

.ef-date-field--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}
.ef-date-field--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 聚焦线：从左往右擦出，300ms；收起 200ms。打开浮层时也画上 */
.ef-date-field::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-date-field--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}
.ef-date-field--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}
.ef-date-field:focus-within::before,
.ef-date-field:has([data-state="open"])::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

.ef-date-field--sunken:hover:not(:focus-within):not(:has([data-state="open"])) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-date-field--outline:hover:not(:focus-within):not(:has([data-state="open"])) {
  border-color: var(--ef-ink-secondary);
}

.ef-date-field.is-invalid { border-color: var(--ef-danger); }

.ef-date-field.is-disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}
.ef-date-field.is-disabled::before { display: none; }

/* --- 按钮与里面的字 ------------------------------------------------ */

.ef-date-field__trigger {
  display: flex;
  height: 100%;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  border: 0;
  background: transparent;
  padding-inline: 0.75rem;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: default;
  outline: none;
}
.ef-date-field__trigger:disabled { cursor: not-allowed; }

.ef-date-field__placeholder {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ef-ink-tertiary);
}

.ef-date-field__value {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-date-field__icon {
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
}
.ef-date-field__invalid {
  flex-shrink: 0;
  color: var(--ef-danger);
}
.ef-date-field.is-disabled .ef-date-field__icon { color: var(--ef-ink-disabled); }

/* 高对比模式：<svg> 上的颜色系统不换，写明系统色 */
@media (forced-colors: active) {
  .ef-date-field__icon { color: ButtonText; }
  .ef-date-field.is-disabled .ef-date-field__icon { color: GrayText; }
  .ef-date-field__invalid { color: CanvasText; }
}

/* --- 浮层面板 ------------------------------------------------------ */

/*
 * 面板根是 reka-ui 的组件根，Teleport 到 body 后拿不到本组件的 scoped 标记；
 * 所以这一层用 :global，里面的 body / footer 仍然走 scoped。
 */
:global(.ef-date-panel) {
  position: relative;
  z-index: var(--ef-z-overlay);
  min-width: 10rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  padding: 0.5rem;
  color: var(--ef-ink);
  outline: none;
  box-shadow: var(--ef-shadow-sm);
  animation: ef-date-panel-in var(--ef-duration-base) var(--ef-ease-exit);
}
:global(.ef-date-panel[data-state="closed"]) {
  animation: ef-date-panel-out var(--ef-duration-fast) var(--ef-ease-standard);
}

/* 顶上一条半宽的行动色细条，带一个朝下的小三角；展开时从 0 伸到一半宽 */
:global(.ef-date-panel::before) {
  content: "";
  position: absolute;
  top: -1px;
  left: -1px;
  z-index: 1;
  width: 50%;
  height: 7px;
  transform-origin: left;
  background: var(--ef-action);
  clip-path: polygon(0 0, 100% 0, 100% 3px, 36px 3px, 32px 100%, 28px 3px, 0 3px);
  animation: ef-date-panel-mark var(--ef-duration-base) var(--ef-ease-exit);
}

@keyframes ef-date-panel-in {
  from {
    opacity: 0;
    translate: 0 4px;
  }
}
@keyframes ef-date-panel-out {
  to {
    opacity: 0;
  }
}
@keyframes ef-date-panel-mark {
  from {
    scale: 0 1;
  }
}

.ef-date-panel__body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.ef-date-panel__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--ef-line);
  padding-top: 0.5rem;
}

.ef-date-panel__action {
  border: 0;
  background: transparent;
  padding: 0.25rem 0.5rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
  @include focus-ring;

  &:hover:not(:disabled) { color: var(--ef-ink-secondary); }
  &:disabled {
    color: var(--ef-ink-disabled);
    text-decoration: none;
    cursor: not-allowed;
  }
}

@media (forced-colors: active) {
  .ef-date-panel::before { display: none; }
}
</style>
