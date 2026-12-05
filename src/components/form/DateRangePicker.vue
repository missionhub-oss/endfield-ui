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

/*
 * 运行时 props 只认本地字面量类型：写 `interface X extends 导入类型` + 自有字段，
 * 编译器会整份丢掉运行时声明（Input.vue 踩过）。所以公开类型拆成“自有”+“合并”两层。
 */
export type DateRangePickerOwnProps = {
  /** 选中的那一段，两头都包含；没选是 `null`。 */
  modelValue?: DateRange | null;
  defaultValue?: DateRange | null;
  /** 没选时显示的提示；可以给一段标记。 */
  placeholder?: string | VNode;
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
  /** 面板底下那句提示；可以给一段标记。 */
  hint?: string | VNode;
  clearLabel?: string;
  /** 读屏在两端那两天的名称后面听到的词。 */
  startLabel?: string;
  endLabel?: string;
  /**
   * 触发按钮的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部按钮用这个 prop 命名。
   */
  inputId?: string;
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

/** 公开类型：自有 props + 原生 `id`，方便 TSX / h() 使用；`id` 落到触发按钮。 */
export type DateRangePickerProps = DateRangePickerOwnProps & {
  id?: string;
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
import { useIsCustomElement } from "../../composables/useIsCustomElement";
import { useOverlayScope } from "../overlay/overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DateRangePickerOwnProps>(), {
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
/*
 * 根主题不抄到面板上：只在触发处有局部 data-theme 时才写。
 * 不写就继续继承 <html>，面板开着时切亮 / 暗也会跟着走。
 */
const hasLocalTheme = ref(false);
function syncScope() {
  sync();
  const themed = boxRef.value?.closest<HTMLElement>("[data-theme]") ?? null;
  hasLocalTheme.value = !!themed && themed !== document.documentElement;
}

defineExpose({
  /** 触发按钮本身，可以测量或从外面把焦点放上去。 */
  trigger: triggerEl,
  focus: () => triggerEl.value?.focus(),
});

/* format / placeholder / hint 都可以给一段标记：这一层只负责把节点放回原位 */
const RenderedNode = defineComponent({
  name: "EfDateRangeNode",
  props: {
    node: {
      type: [String, Object] as PropType<string | VNode>,
      required: true,
    },
  },
  setup: (nodeProps) => () => nodeProps.node,
});

/*
 * 外框拿 class/style 与其余原生属性；aria-* 与 id 给里面的按钮。
 * 原生自定义元素会把多词 aria-* 变成 ariaLabel / ariaDescribedby，
 * 两种写法都从外框摘掉，否则会落在装饰 div 上、按钮反而没名字。
 * id 同理：Vue 入口从 $attrs 取，自定义元素上宿主自己要用，只认 inputId。
 */
const fieldAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    id: _id,
    ["aria-label"]: _label,
    ["aria-describedby"]: _describedBy,
    ariaLabel: _ceLabel,
    ariaDescribedby: _ceDescribedBy,
    ...clean
  } = attrs;
  return clean;
});

const field = useFieldContext();
const isCustomElement = useIsCustomElement();

/*
 * 普通 Vue 里 id 落到内部按钮；自定义元素上 id 是宿主自己的，
 * 复制给按钮会出现重复 id，所以那边只认 inputId。
 */
const nativeId = computed(() =>
  isCustomElement ? undefined : typeof attrs.id === "string" ? attrs.id : undefined,
);
const controlId = computed(
  () => props.inputId ?? nativeId.value ?? field?.value.controlId,
);

const disabled = computed(() => props.disabled ?? field?.value.disabled ?? false);
const required = computed(() => props.required ?? field?.value.required ?? false);
const invalid = computed(() => props.invalid ?? field?.value.invalid ?? false);
const explicitDescribedBy = computed(
  () => (attrs["aria-describedby"] ?? attrs.ariaDescribedby) as string | undefined,
);
const describedBy = computed(() => {
  const list = [explicitDescribedBy.value, field?.value.describedBy];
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
const formatter = computed<(date: string) => string | VNode>(() => props.format ?? dottedDate);
/* 原生自定义元素上 aria-label 在宿主上，Vue 也会把多词属性驼峰化 */
const ariaLabel = computed(
  () => (attrs["aria-label"] ?? attrs.ariaLabel) as string | undefined,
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

/* 面板里能按 Tab 到达的元素；和 Reka 一样排掉禁用、隐藏和 inert */
const TABBABLE = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "object",
  "embed",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function tabStops(root: ParentNode, exclude?: HTMLElement | null): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) => {
      if (exclude?.contains(element)) return false;
      if (element.tabIndex < 0 || element.closest("[inert]")) return false;
      const style = getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    },
  );
}

/*
 * Reka 的 FocusScope 无条件把 Tab 圈在面板里；参考是非模态：焦点可以移出去，
 * 移出去就关。先于面板根上的 FocusScope 拦下边界的那一次 Tab。
 */
function onPanelKeydown(event: KeyboardEvent) {
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
  const panel = panelRef.value;
  if (!panel) return;
  const stops = tabStops(panel);
  if (stops.length === 0) return;
  const active = document.activeElement as HTMLElement | null;
  const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
  if (active !== edge) return;

  event.preventDefault();
  event.stopPropagation();
  // 面板 Teleport 到 body 末尾，默认 Tab 会落到浏览器界面上；手动接到触发按钮前后
  const page = tabStops(document.body, panel);
  const index = triggerEl.value ? page.indexOf(triggerEl.value) : -1;
  const next = index >= 0 ? page[index + (event.shiftKey ? -1 : 1)] : undefined;
  (next ?? triggerEl.value)?.focus();
  setOpen(false);
}

/* 打开时把面板主题从触发处抄过来；局部主题才写到面板上，根主题继续继承 */
watch(open, (next) => {
  if (next) syncScope();
});
/* 触发外框在挂载后才出现；defaultOpen 不经过 open 的 watch */
watch(
  boxRef,
  (element) => {
    if (open.value && element) syncScope();
  },
  { flush: "post" },
);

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
            :data-popup-open="open ? '' : undefined"
            :data-pressed="open ? '' : undefined"
            :data-disabled="disabled ? '' : undefined"
            class="ef-date-field__trigger"
          >
            <span v-if="value === null" class="ef-date-field__placeholder">
              <slot name="placeholder">
                <RenderedNode :node="placeholder" />
              </slot>
            </span>
            <span v-else-if="value[0] === value[1]" class="ef-date-field__value">
              <RenderedNode :node="formatter(value[0])" />
            </span>
            <span v-else class="ef-date-field__value">
              <span><RenderedNode :node="formatter(value[0])" /></span>
              <span class="ef-date-field__dash" aria-hidden="true">–</span>
              <span class="ef-date-field__sr">至</span>
              <span><RenderedNode :node="formatter(value[1])" /></span>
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
        class="ef-date-panel ef-date-panel--date-range"
        :aria-label="panelLabel"
        :data-theme="hasLocalTheme ? theme : undefined"
        :data-choice="choice"
        @open-auto-focus="onOpenAutoFocus"
      >
        <div
          ref="panelRef"
          class="ef-date-panel__body"
          @keydown.capture="onPanelKeydown"
        >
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
              <slot name="hint">
                <RenderedNode :node="hint" />
              </slot>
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
.ef-date-field:has([data-popup-open])::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

/* 错误和禁用态不响应悬停：状态边线不能被 hover 的深一档盖掉 */
.ef-date-field--sunken:not(.is-invalid):not(.is-disabled):hover:not(:focus-within):not(:has([data-popup-open])) {
  border-bottom-color: var(--ef-ink-secondary);
}
.ef-date-field--outline:not(.is-invalid):not(.is-disabled):hover:not(:focus-within):not(:has([data-popup-open])) {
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

/*
 * 动效只认本组件的修饰类：和 DatePicker 共用 .ef-date-panel 时，
 * 谁的规则都不能把对方的开关折返行为盖掉。
 */
:global(.ef-date-panel.ef-date-panel--date-range) {
  --ef-date-panel-shift-x: 0px;
  --ef-date-panel-shift-y: 0px;

  /* 淡入 200ms、位移 300ms；用过渡而不是关键帧，开关到一半反向时不跳回起点 */
  opacity: 1;
  translate: 0 0;
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);
}

/* 从触发它的那一侧进来 4px：在下方时向上起步，上方时向下，左右同理 */
:global(.ef-date-panel.ef-date-panel--date-range[data-side="top"]) {
  --ef-date-panel-shift-y: var(--ef-motion-shift);
}
:global(.ef-date-panel.ef-date-panel--date-range[data-side="bottom"]) {
  --ef-date-panel-shift-y: calc(var(--ef-motion-shift) * -1);
}
:global(.ef-date-panel.ef-date-panel--date-range[data-side="left"]) {
  --ef-date-panel-shift-x: var(--ef-motion-shift);
}
:global(.ef-date-panel.ef-date-panel--date-range[data-side="right"]) {
  --ef-date-panel-shift-x: calc(var(--ef-motion-shift) * -1);
}
:global(.ef-date-panel.ef-date-panel--date-range[data-side="inline-start"]) {
  --ef-date-panel-shift-x: var(--ef-motion-shift);
}
:global(.ef-date-panel.ef-date-panel--date-range[data-side="inline-end"]) {
  --ef-date-panel-shift-x: calc(var(--ef-motion-shift) * -1);
}

:global(.ef-date-panel.ef-date-panel--date-range[data-state="open"]) {
  animation: none;
}
:global(.ef-date-panel.ef-date-panel--date-range[data-state="closed"]) {
  opacity: 0;
  /* Presence 只等 animationend；这条动画不可见，只负责把退场留在 DOM 里 */
  animation: ef-date-range-panel-hold var(--ef-duration-fast) linear both;
}

/* 顶上一条半宽的行动色细条，带一个朝下的小三角；进场从 0 伸到一半宽 */
:global(.ef-date-panel.ef-date-panel--date-range::before) {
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
  scale: 1 1;
  animation: none;
  transition: scale var(--ef-duration-base) var(--ef-ease-exit);
}

/* 元素挂上时的起点：淡入 + 从触发处那一侧挪 4px；细条同时从 0 伸出来 */
@starting-style {
  :global(.ef-date-panel.ef-date-panel--date-range) {
    opacity: 0;
    translate: var(--ef-date-panel-shift-x) var(--ef-date-panel-shift-y);
  }
  :global(.ef-date-panel.ef-date-panel--date-range::before) {
    scale: 0 1;
  }
}

@keyframes ef-date-range-panel-hold {
  from {
    outline-color: transparent;
  }
  to {
    outline-color: currentColor;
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
  :global(.ef-date-panel.ef-date-panel--date-range::before) { display: none; }
  /* 禁用的翻月钮和 IconButton 一样走灰字色，别比图标还亮 */
  :global(.ef-date-panel.ef-date-panel--date-range) .ef-date-panel__body :deep(.ef-calendar__nav:disabled) {
    border-color: GrayText;
  }
}
</style>
