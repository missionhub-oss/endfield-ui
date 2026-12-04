<script lang="ts">
/*
 * 日期范围：一个字段，点开是一块带月历的面板，点两下选出起止两天。
 * 值是 `[起, 止]`，两头都包含；结束日选完面板才关。
 *
 * 用法：
 *   <DateRangePicker v-model="range" aria-label="发车日期" />
 *   <Field label="检修窗口"><DateRangePicker v-model="range" /></Field>
 *   <DateRangePicker v-model="range" start-name="from" end-name="to" />
 *
 * 每个字段都要有标签：放进 Field，或者自己传 aria-label。
 */

import type { VNode } from "vue";
import type { DateRange } from "./Calendar.vue";

export type DateRangePickerSize = "sm" | "md" | "lg";
export type DateRangePickerVariant = "sunken" | "outline";

export type DateRangePickerProps = {
  /** 选中的那一段，两头都包含；没选是 `null`。 */
  modelValue?: DateRange | null;
  defaultValue?: DateRange | null;
  /** 没选时显示的提示。 */
  placeholder?: string;
  /** 表单字段名：起始日和结束日各一个。 */
  startName?: string;
  endName?: string;
  /** sunken 凹陷底 + 一条底边线（默认），outline 四边描边。 */
  variant?: DateRangePickerVariant;
  /** 32 / 40 / 56px 高。 */
  size?: DateRangePickerSize;
  /** 每个日期怎么写，可以返回一段标记。默认 `2026.10.09`。 */
  format?: (date: string) => string | VNode;
  /** 错误态。放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
  disabled?: boolean;
  /** 必填：面板里没有“清除”。 */
  required?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  /** 面板的可访问名称。 */
  panelLabel?: string;
  /** 面板底下那句提示。 */
  hint?: string;
  clearLabel?: string;
  /** 读屏在两端那两天的名称后面听到的词。 */
  startLabel?: string;
  endLabel?: string;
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
import {
  computed,
  defineComponent,
  nextTick,
  ref,
  useAttrs,
  watch,
  type PropType,
} from "vue";
import {
  PopoverAnchor,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from "reka-ui";
import Calendar from "./Calendar.vue";
import { StatusDanger } from "../../icons/StatusDanger";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";
import { useOverlayScope } from "../overlay/overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DateRangePickerProps>(), {
  defaultValue: null,
  placeholder: "选择起止日期",
  variant: "sunken",
  size: "md",
  invalid: undefined,
  disabled: undefined,
  required: undefined,
  open: undefined,
  defaultOpen: false,
  panelLabel: "选择起止日期",
  hint: "先选起始日，再选结束日",
  clearLabel: "清除",
});

const emit = defineEmits<{
  "update:modelValue": [value: DateRange | null];
  "update:open": [open: boolean];
  change: [value: DateRange | null];
}>();

const attrs = useAttrs();
const panelRef = ref<HTMLElement | null>(null);
const boxRef = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);

/* 浮层挂在 body 下，把外框所在的局部主题和符号方案一起带过去 */
const { theme, choice, sync } = useOverlayScope(boxRef);

defineExpose({
  /** 触发按钮本身，可以测量或从外面把焦点放上去。 */
  trigger: triggerEl,
  focus: () => triggerEl.value?.focus(),
});

/* format 可以给一段标记：这一层只负责把返回的节点放回触发按钮里 */
const FormattedDate = defineComponent({
  name: "EfDateRangeFormattedDate",
  props: {
    node: {
      type: [String, Object] as PropType<string | VNode>,
      required: true,
    },
  },
  setup: (nodeProps) => () => nodeProps.node,
});

const fieldAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  const { ["aria-label"]: _label, ["aria-describedby"]: _describedBy, ...clean } = rest;
  return clean;
});

const field = useFieldContext();

const controlId = computed(() => props.id ?? field?.value.controlId);
const disabled = computed(() => props.disabled ?? field?.value.disabled ?? false);
const required = computed(() => props.required ?? field?.value.required ?? false);
const invalid = computed(() => props.invalid ?? field?.value.invalid ?? false);
const describedBy = computed(() => {
  const list = [attrs["aria-describedby"] as string | undefined, field?.value.describedBy];
  return list.filter(Boolean).join(" ") || undefined;
});

const [value, setValue] = useControllableState<DateRange | null>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => emit("update:modelValue", next),
});

const [open, setOpen] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: props.defaultOpen,
  onChange: (next) => emit("update:open", next),
});

/* 每个日期默认写成 2026.10.09；起止是同一天时外面只写一个 */
const dottedDate = (date: string) => date.replaceAll("-", ".");
const formatter = computed(() => props.format ?? dottedDate);
const ariaLabel = computed(() => attrs["aria-label"] as string | undefined);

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

function pick(next: DateRange | null) {
  setValue(next);
  emit("change", next);
  setOpen(false); // 只有一段选完（或清除）才关
}

/* 月历的 change 可能是单日字符串；范围字段只接 [起, 止] */
function onCalendarChange(next: string | DateRange) {
  if (typeof next !== "string") pick(next);
}

function patchPanelLabel() {
  const panel = panelRef.value?.closest<HTMLElement>('[role="dialog"]');
  if (!panel) return;
  panel.removeAttribute("aria-labelledby");
  panel.setAttribute("aria-label", props.panelLabel);
}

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

watch(open, (next) => {
  if (next) sync();
});

/* 面板名称跟着 panelLabel 改：打开时补一次，打开中换文案也立刻更新 */
watch([open, () => props.panelLabel], async ([next]) => {
  if (!next) return;
  await nextTick();
  patchPanelLabel();
});
</script>

<template>
  <PopoverRoot :open="open" @update:open="setOpen">
    <PopoverAnchor as-child>
      <div
        ref="boxRef"
        v-bind="fieldAttrs"
        :class="[attrs.class, classes]"
        :style="attrs.style"
        :data-variant="variant"
        :data-size="size"
        :data-invalid="invalid ? '' : undefined"
      >
        <PopoverTrigger as-child>
          <button
            ref="triggerEl"
            :id="controlId"
            type="button"
            :disabled="disabled"
            :aria-label="ariaLabel"
            :aria-invalid="invalid || undefined"
            :aria-required="required || undefined"
            :aria-describedby="describedBy"
            class="ef-date-field__trigger"
          >
            <span v-if="value === null" class="ef-date-field__placeholder">
              <slot name="placeholder">{{ placeholder }}</slot>
            </span>
            <span v-else-if="value[0] === value[1]" class="ef-date-field__value">
              <FormattedDate :node="formatter(value[0])" />
            </span>
            <span v-else class="ef-date-field__value">
              <span><FormattedDate :node="formatter(value[0])" /></span>
              <span class="ef-date-field__dash" aria-hidden="true">–</span>
              <span class="ef-date-field__sr">至</span>
              <span><FormattedDate :node="formatter(value[1])" /></span>
            </span>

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

        <input
          v-if="startName !== undefined"
          type="hidden"
          :name="startName"
          :value="value?.[0] ?? ''"
          :disabled="disabled"
        />
        <input
          v-if="endName !== undefined"
          type="hidden"
          :name="endName"
          :value="value?.[1] ?? ''"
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
        :aria-label="panelLabel"
        :data-theme="theme"
        :data-choice="choice"
        @open-auto-focus="onOpenAutoFocus"
      >
        <div ref="panelRef" class="ef-date-panel__body">
          <Calendar
            range
            :model-value="value"
            :min="min"
            :max="max"
            :is-date-disabled="isDateDisabled"
            :week-starts-on="weekStartsOn"
            :locale="locale"
            :today="today"
            :start-label="startLabel"
            :end-label="endLabel"
            @change="onCalendarChange"
          />

          <div class="ef-date-panel__footer ef-date-panel__footer--range">
            <p class="ef-date-panel__hint">
              <slot name="hint">{{ hint }}</slot>
            </p>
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

/* 错误和禁用态不响应悬停：状态边线不能被 hover 的深一档盖掉 */
.ef-date-field--sunken:not(.is-invalid):not(.is-disabled):hover:not(:focus-within):not(:has([data-state="open"])) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-date-field--outline:not(.is-invalid):not(.is-disabled):hover:not(:focus-within):not(:has([data-state="open"])) {
  border-color: var(--ef-ink-secondary);
}

.ef-date-field.is-invalid { border-color: var(--ef-danger); }

/* 错误字段聚焦时只剩焦点环：墨线会正好盖住 danger 底线，参考也不画 */
.ef-date-field.is-invalid::before { display: none; }

.ef-date-field.is-disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}
.ef-date-field.is-disabled::before { display: none; }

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

.ef-date-field__dash {
  margin-inline: 0.375rem;
  color: var(--ef-ink-tertiary);
}

.ef-date-field__sr { @include sr-only; }

.ef-date-field__icon {
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
}
.ef-date-field__invalid {
  flex-shrink: 0;
  color: var(--ef-danger);
}
.ef-date-field.is-disabled .ef-date-field__icon { color: var(--ef-ink-disabled); }

@media (forced-colors: active) {
  .ef-date-field__icon { color: ButtonText; }
  .ef-date-field.is-disabled .ef-date-field__icon { color: GrayText; }
  .ef-date-field__invalid { color: CanvasText; }
  /* 系统会把 --ef-ink 擦成 Canvas；聚焦底线要写明系统高亮色才留得住 */
  .ef-date-field--sunken::before { background: Highlight; }
}

/* 面板根是 reka-ui 的组件根，Teleport 到 body 后拿不到 scoped 标记 */
:global(.ef-date-panel) {
  --ef-date-panel-shift-x: 0px;
  --ef-date-panel-shift-y: 0px;

  position: relative;
  z-index: var(--ef-z-overlay);
  min-width: 10rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  padding: 0.5rem;
  color: var(--ef-ink);
  outline: none;
  box-shadow: var(--ef-shadow-sm);
}

/* 从触发它的那一侧进来 4px：在下方时向上起步，上方时向下，左右同理 */
:global(.ef-date-panel[data-side="top"]) { --ef-date-panel-shift-y: var(--ef-motion-shift); }
:global(.ef-date-panel[data-side="bottom"]) { --ef-date-panel-shift-y: calc(var(--ef-motion-shift) * -1); }
:global(.ef-date-panel[data-side="left"]) { --ef-date-panel-shift-x: var(--ef-motion-shift); }
:global(.ef-date-panel[data-side="right"]) { --ef-date-panel-shift-x: calc(var(--ef-motion-shift) * -1); }
:global(.ef-date-panel[data-side="inline-start"]) { --ef-date-panel-shift-x: var(--ef-motion-shift); }
:global(.ef-date-panel[data-side="inline-end"]) { --ef-date-panel-shift-x: calc(var(--ef-motion-shift) * -1); }

/* 淡入 200ms；位移 300ms，和顶上的黄条同一拍；退场只淡出 */
:global(.ef-date-panel[data-state="open"]) {
  animation:
    ef-date-panel-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
    ef-date-panel-shift-in var(--ef-duration-base) var(--ef-ease-exit);
}
:global(.ef-date-panel[data-state="closed"]) {
  animation: ef-date-panel-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
}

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

@keyframes ef-date-panel-fade-in {
  from {
    opacity: 0;
  }
}
@keyframes ef-date-panel-fade-out {
  to {
    opacity: 0;
  }
}
@keyframes ef-date-panel-shift-in {
  from {
    translate: var(--ef-date-panel-shift-x) var(--ef-date-panel-shift-y);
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
.ef-date-panel__footer--range { gap: 0.75rem; }

.ef-date-panel__hint {
  padding-inline: 0.5rem;
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  color: var(--ef-ink-secondary);
}

.ef-date-panel__action {
  border: 0;
  background: transparent;
  padding: 0.25rem 0.5rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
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
  :global(.ef-date-panel::before) { display: none; }
  /* 禁用的翻月钮和 IconButton 一样走灰字色，别比图标还亮 */
  :global(.ef-date-panel) .ef-date-panel__body :deep(.ef-calendar__nav:disabled) {
    border-color: GrayText;
  }
}
</style>
