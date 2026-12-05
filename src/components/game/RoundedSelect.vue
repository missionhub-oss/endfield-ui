<script lang="ts">
/* 公开类型：选项结构和下拉属性。 */
export type RoundedSelectOption<T extends string = string> = {
  value: T;
  /** 纯文本标签；富内容用 #option-label 插槽（对应参考的 ReactNode）。 */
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

export type RoundedSelectClassNames = {
  container?: string;
  trigger?: string;
  option?: string;
  optionContainer?: string;
  optionScrollArea?: string;
};

export type RoundedSelectProps<T extends string = string> = {
  options: readonly RoundedSelectOption<T>[];
  modelValue?: T | null;
  defaultValue?: T | null;
  /** 纯文本占位；富内容用 #placeholder 插槽。 */
  placeholder?: string;
  name?: string;
  /** 关联到页面里的某个 form，和原生控件一样。 */
  form?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  id?: string;
  ariaLabel?: string;
  classNames?: RoundedSelectClassNames;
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
 *   <RoundedSelect form="mission" name="region" :options="regions" />
 *
 * 槽位：
 *   #option-left    行首内容，拿到 { option, selected }
 *   #option-label   自定义标签文字；触发器和镜像也用它，三处文案一致
 *   #option-right   行尾内容
 *   #placeholder    未选择时显示的内容
 *
 * Vue 写法与参考的 React API 对应关系：
 *   value / onValueChange → v-model / @value-change
 *   open / onOpenChange   → v-model:open / @open-change
 *   ReactNode 标签、left/right 函数 → 上面的槽位（插槽参数里带 selected）
 *   触发按钮 ref → defineExpose 的 trigger / focus
 *
 * 焦点、键盘、定位由 reka-ui Select 负责；面板挂在 body 下，
 * 顶部与触发器下半部重叠，触发器在面板里用一块镜像继续显示。
 *
 * 已知限制：
 *   1. reka Select 没有非模态开关（内部固定 useHideOthers + Tab preventDefault），
 *      打开面板时页面其余部分会被 aria-hidden，Tab 不能离开面板。
 *   2. 原生 <ef-rounded-select> 的 light DOM 下，面板里的 #option-* 槽位
 *      不会随动态面板重新分配；富内容请使用 Vue 入口或 left/right 字符串。
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  watch,
  type CSSProperties,
} from "vue";
import {
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";
import { usePortalScope } from "../../composables/usePortalScope";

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

const field = useFieldContext();

/*
 * 不用 useFieldControl 的值快照：它在 setup 时把 props 闭包进去，挂载后父级
 * 改 disabled / required / invalid / id 永远不会重读。这里每个都是 computed，
 * 运行期切换会一路传到触发器、面板和表单控件。
 */
const id = computed(() => props.id ?? field?.value.controlId);
const disabled = computed(() => props.disabled ?? field?.value.disabled ?? false);
const required = computed(() => props.required ?? field?.value.required ?? false);
const fieldInvalid = computed(() => props.invalid ?? field?.value.invalid ?? false);
const fieldDescribedBy = computed(() => field?.value.describedBy);

const invalid = computed(
  () =>
    fieldInvalid.value ||
    attrs["aria-invalid"] === "true" ||
    attrs["aria-invalid"] === true,
);

/* class / style 给外框；其余原生属性落到触发器上 */
const containerAttrs = computed(() => ({
  class: ["ef-rounded-select", attrs.class, props.classNames?.container],
  style: attrs.style as CSSProperties | undefined,
}));

const triggerClass = computed(() => [
  "ef-rounded-select__trigger",
  props.classNames?.trigger,
]);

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
    [fieldDescribedBy.value, typeof external === "string" ? external : undefined]
      .filter(Boolean)
      .join(" ") || undefined
  );
});

/* 面板在 body 下，Field 的 <label for> 指不到 listbox，用 label 的 id 补上名称；
   使用方直接写的 aria-labelledby 优先级更高，aria-label 已经覆盖时不再叠加 */
const listboxLabelledBy = computed(() => {
  if (props.ariaLabel) return undefined;
  const external = attrs["aria-labelledby"];
  if (typeof external === "string" && external) return external;
  return field?.value.labelId;
});

const listboxLabel = computed(() => {
  if (props.ariaLabel) return props.ariaLabel;
  const external = attrs["aria-label"];
  return typeof external === "string" ? external : undefined;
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

/* 参考实现的 popupOpen = expanded && !disabled：禁用时面板不显示，
   非受控状态同时收起，重新启用后不会自己弹回来。 */
const popupOpen = computed(() => expanded.value && !disabled.value);

watch(
  [disabled, expanded],
  () => {
    if (disabled.value && expanded.value && props.open === undefined) {
      setExpanded(false);
    }
  },
  { immediate: true },
);

const hovered = ref(false);
const pressed = ref(false);
const scrolling = ref(false);
const scrollbarHovered = ref(false);
let scrollTimer: number | undefined;

/* 滚动时让细轨淡入；面板里通常一直有焦点，focus-within 也会保持可见 */
function onScroll() {
  scrolling.value = true;
  if (scrollTimer !== undefined) window.clearTimeout(scrollTimer);
  scrollTimer = window.setTimeout(() => {
    scrolling.value = false;
  }, 600);
}

onBeforeUnmount(() => {
  if (scrollTimer !== undefined) window.clearTimeout(scrollTimer);
});

const visibleOptions = computed(() =>
  props.options.filter((option) => !option.hidden),
);

/* 标签从全部选项里找，hidden 的当前值也能在触发器上显示 */
const selectedOption = computed(() =>
  props.options.find((option) => option.value === current.value),
);

const currentLabel = computed(
  () => selectedOption.value?.label ?? props.placeholder ?? "",
);

const { anchorRef, portalRef } = usePortalScope();

const triggerEl = ref<HTMLElement | null>(null);
const nativeSelectEl = ref<HTMLSelectElement | null>(null);

/* <select> 的 value 依赖 option 已经渲染；Vue 挂载时属性写在子节点前面，
   所以挂载后和值/选项变化后再同步一次，表单一读就是当前值。 */
function syncNativeValue() {
  const el = nativeSelectEl.value;
  if (!el) return;
  const next = current.value ?? "";
  if (el.value !== next) el.value = next;
}

onMounted(syncNativeValue);

watch([current, () => props.options, () => props.name], syncNativeValue, {
  flush: "post",
});

/* reka 的浮层外面还有一层定位包装；它默认会挡住触发器下半部，
   这里只把包着本组件内容的那一层设成穿透，再交给 portalRef 抄主题。
   触发器由 reka 固定写到定位层的 aria-controls，同步改指真正的 listbox。 */
const contentEl = ref<HTMLElement | null>(null);

function syncListboxControls() {
  const content = contentEl.value;
  const listbox = content?.querySelector<HTMLElement>('[role="listbox"]');
  if (!content?.id || !listbox) return;
  listbox.id = `${content.id}-listbox`;
  triggerEl.value?.setAttribute("aria-controls", listbox.id);
}

/* 关闭时内容渲染在文档碎片里（给集合用），没有 id 也不该改触发器；
   打开后内容元素的 id 晚一拍才写入，等一个 tick 再同步。 */
function setPortal(node: unknown) {
  const el = node instanceof HTMLElement && node.isConnected ? node : null;
  contentEl.value = el;
  portalRef(el);
  if (el?.parentElement) el.parentElement.style.pointerEvents = "none";
  syncListboxControls();
}

watch(
  popupOpen,
  async (open) => {
    if (!open) {
      /* 面板卸载后 listbox 已不存在，不把触发器指向空 id */
      triggerEl.value?.removeAttribute("aria-controls");
      return;
    }
    await nextTick();
    syncListboxControls();
  },
  { flush: "post" },
);

function setAnchor(node: unknown) {
  const el =
    node instanceof Element
      ? node
      : ((node as { $el?: unknown } | null)?.$el as unknown);
  anchorRef(el instanceof Element ? el : null);
}

function setTriggerRef(node: unknown) {
  const el =
    node instanceof Element
      ? node
      : ((node as { $el?: unknown } | null)?.$el as unknown);
  triggerEl.value = el instanceof HTMLElement ? el : null;
}

function focusTrigger() {
  triggerEl.value?.focus();
}

defineExpose({ trigger: triggerEl, focus: focusTrigger });

function handleValueChange(next: unknown) {
  if (typeof next !== "string" || next === current.value) return;
  setCurrent(next as T);
}

/* 原生 select 只负责表单提交与浏览器校验；浏览器自动填充时也把值接回来 */
function handleNativeChange(event: Event) {
  const next = (event.target as HTMLSelectElement).value;
  if (next === "") {
    if (current.value !== null) setCurrent(null);
    return;
  }
  handleValueChange(next);
}

function handleOpenChange(next: boolean) {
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
    :ref="setAnchor"
    v-bind="containerAttrs"
    :data-invalid="invalid ? '' : undefined"
  >
    <SelectRoot
      :open="popupOpen"
      :model-value="current"
      :required="required"
      :disabled="disabled"
      @update:model-value="handleValueChange"
      @update:open="handleOpenChange"
    >
      <SelectTrigger
        :ref="setTriggerRef"
        v-bind="triggerAttrs"
        :id="id"
        :class="triggerClass"
        :aria-label="ariaLabel"
        :aria-describedby="mergedDescribedBy"
        :aria-invalid="invalid || undefined"
        @pointerenter="onPointerEnter"
        @pointerleave="hovered = false; pressed = false"
        @pointerdown="onPointerDown"
        @pointerup="pressed = false"
        @pointercancel="pressed = false"
      >
        <span class="ef-rounded-select__value">
          <slot
            v-if="selectedOption"
            name="option-label"
            :option="selectedOption"
            :selected="true"
          >{{ currentLabel }}</slot>
          <slot v-else name="placeholder">{{ placeholder }}</slot>
        </span>
        <SelectIcon
          class="ef-rounded-select__chevron"
          :data-open="popupOpen ? '' : undefined"
          :data-popup-open="popupOpen ? '' : undefined"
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
          <!-- as-child：面板本身就是 reka 的内容元素，data-state / data-side 都落在它上面；
               reka 会在这里写死 role="listbox"，这里改成 presentation，
               把 listbox 交给真正的滚动视口（参考实现也把 List 渲染在 Viewport 上） -->
          <div
            :ref="setPortal"
            role="presentation"
            class="ef-rounded-select__content ef-rounded-select-positioner"
          >
            <!-- 触发器下半部被面板盖住，这里画一块镜像接回去；
                 镜像不在缩放动画里，只随面板整体淡入淡出 -->
            <span
              class="ef-rounded-select__mirror"
              aria-hidden="true"
              :data-hovered="hovered ? '' : undefined"
              :data-pressed="pressed ? '' : undefined"
              :data-invalid="invalid ? '' : undefined"
              :class="classNames?.trigger"
            >
              <span class="ef-rounded-select__value">
                <slot
                  v-if="selectedOption"
                  name="option-label"
                  :option="selectedOption"
                  :selected="true"
                >{{ currentLabel }}</slot>
                <slot v-else name="placeholder">{{ placeholder }}</slot>
              </span>
              <span
                class="ef-rounded-select__chevron"
                :data-open="popupOpen ? '' : undefined"
                :data-popup-open="popupOpen ? '' : undefined"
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

            <div
              class="ef-rounded-select__panel ef-rounded-select-popup"
              :class="classNames?.optionContainer"
            >
              <ScrollAreaRoot
                type="auto"
                class="ef-rounded-select__scroll-area"
                :class="classNames?.optionScrollArea"
              >
                <ScrollAreaViewport
                  role="listbox"
                  :aria-label="listboxLabel"
                  :aria-labelledby="listboxLabelledBy"
                  class="ef-rounded-select__viewport ef-rounded-select-viewport"
                  @scroll="onScroll"
                >
                  <SelectItem
                    v-for="option in visibleOptions"
                    :key="option.value"
                    :value="option.value"
                    :text-value="option.textValue ?? option.label"
                    :disabled="disabled || option.disabled"
                    :data-selected="option.value === current ? '' : undefined"
                    :class="['ef-rounded-select__option', classNames?.option]"
                  >
                    <!-- 左右内容放在 ItemText 里，aria-labelledby 才能读全 -->
                    <SelectItemText class="ef-rounded-select__label">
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

                      <span class="ef-rounded-select__text">
                        <slot
                          name="option-label"
                          :option="option"
                          :selected="option.value === current"
                        >{{ option.label }}</slot>
                      </span>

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
                    </SelectItemText>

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
                </ScrollAreaViewport>

                <ScrollAreaScrollbar
                  orientation="vertical"
                  class="ef-rounded-select__scrollbar"
                  :data-hovering="scrollbarHovered ? '' : undefined"
                  :data-scrolling="scrolling ? '' : undefined"
                  @pointerenter="scrollbarHovered = true"
                  @pointerleave="scrollbarHovered = false"
                >
                  <ScrollAreaThumb class="ef-rounded-select__thumb" />
                </ScrollAreaScrollbar>
              </ScrollAreaRoot>
            </div>
          </div>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>

    <!--
      真实 <select> 负责表单提交与约束校验：required 在空值时能拦住提交，
      name/form 和原生控件一样关联表单；hidden 输入不参与校验，所以不能替代。
      视觉上裁剪到 1px，仍留在可访问树外，避免和触发器重复播报。
    -->
    <select
      v-if="name"
      ref="nativeSelectEl"
      class="ef-rounded-select__native"
      :name="name"
      :form="form"
      :required="required"
      :disabled="disabled"
      aria-hidden="true"
      tabindex="-1"
      @input="handleNativeChange"
      @change="handleNativeChange"
    >
      <option value="" :selected="current === null"></option>
      <option
        v-for="option in props.options"
        :key="option.value"
        :value="option.value"
        :disabled="option.disabled"
        :selected="option.value === current"
      >{{ option.textValue ?? option.label }}</option>
    </select>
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

/* 原生 select：只给表单和浏览器校验用，视觉上完全隐藏但保留可聚焦性，
   让 required 的校验气泡有落点。 */
.ef-rounded-select__native {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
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
  outline: 2px solid var(--ef-focus, #373537);
  outline-offset: 2px;
}

.ef-rounded-select[data-invalid] .ef-rounded-select__trigger,
.ef-rounded-select__mirror[data-invalid] {
  outline: 2px solid var(--ef-danger, #bd3636);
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

/* --- 浮层 --------------------------------------------------------- */

.ef-rounded-select__content {
  @include game-palette;

  position: relative;
  z-index: var(--ef-z-overlay);
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: var(--reka-popper-anchor-width, 0);
  max-width: min(var(--reka-popper-available-width, 100vw), calc(100vw - 1rem));
  max-height: min(var(--reka-popper-available-height, 100vh), 16rem);
  color: var(--ef-game-ink-soft);
  outline: none;
  /* 点击穿透到下面的真实触发器；只有滚动区接管指针 */
  pointer-events: none;
}

/* 根节点只是 Presence 的计时器：保持原样 150ms，让面板退场播完；
   真正的缩放与淡出在面板上用 transition 完成，中途反向会从当前值折返。 */
.ef-rounded-select__content[data-state="closed"] {
  animation: ef-rounded-select-hold 150ms linear both;
}

@keyframes ef-rounded-select-hold {
  from {
    opacity: 1;
  }

  to {
    opacity: 1;
  }
}

.ef-rounded-select__panel {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  box-sizing: border-box;
  width: max-content;
  min-width: var(--reka-popper-anchor-width, 0);
  max-width: min(var(--reka-popper-available-width, 100vw), calc(100vw - 1rem));
  min-height: 0;
  max-height: inherit;
  overflow: hidden;
  padding-top: 22px;
  border-radius: 0 0 6px 6px;
  background: var(--ef-game-surface-panel);
  color: var(--ef-game-ink-soft);
  box-shadow:
    0 4px 6px -1px rgb(0 0 0 / 10%),
    0 2px 4px -2px rgb(0 0 0 / 10%);
  opacity: 1;
  transform: scaleY(1);
  transform-origin: top;
  transition:
    transform 150ms ease-out,
    opacity 150ms ease-out;
  pointer-events: none;
}

.ef-rounded-select__content[data-state="closed"] .ef-rounded-select__panel {
  opacity: 0;
  transform: scaleY(0);
}

/* 进场的第一帧由 @starting-style 提供，transition 才有 0 → 1 可插值；
   不支持该规则的浏览器只是没有入场动画，不影响退场和中途折返。 */
@starting-style {
  .ef-rounded-select__content[data-state="open"] .ef-rounded-select__panel {
    opacity: 0;
    transform: scaleY(0);
  }
}

.ef-rounded-select__content[data-side="top"] .ef-rounded-select__panel {
  padding-top: 0;
  padding-bottom: 22px;
  border-radius: 6px 6px 0 0;
  transform-origin: bottom;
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

.ef-rounded-select__content[data-side="top"] .ef-rounded-select__mirror {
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

.ef-rounded-select__scroll-area {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  pointer-events: auto;
}

.ef-rounded-select__viewport {
  flex: 1;
  min-height: 0;
  overscroll-behavior: contain;
  outline: none;
}

/* 12px 轨道里只画 3px 的线，滑块 5px；
   悬停范围收窄到滚动条自身（参考的 [data-hovering]），再保留滚动 / 焦点内淡入 */
.ef-rounded-select__scrollbar {
  --reka-scroll-area-thumb-width: 5px;

  position: relative;
  display: flex;
  justify-content: center;
  width: 12px;
  opacity: 0;
  transition: opacity 300ms ease;
}

.ef-rounded-select__scrollbar[data-hovering],
.ef-rounded-select__scroll-area:focus-within .ef-rounded-select__scrollbar,
.ef-rounded-select__scrollbar[data-scrolling] {
  opacity: 1;
}

.ef-rounded-select__scrollbar::before {
  position: absolute;
  inset-block: 0;
  left: 50%;
  width: 3px;
  border-radius: 9999px;
  background: rgb(0 0 0 / 20%);
  transform: translateX(-50%);
  content: "";
}

.ef-rounded-select__thumb {
  z-index: 1;
  width: 5px;
  border-radius: 9999px;
  /* 参考值 #fcfefe；--ef-game-paper 是 #fefcfc，差 2 个 RGB 级，按原值对齐 */
  background: #fcfefe;
  box-shadow: 0 0 2px rgb(0 0 0 / 20%);
  cursor: grab;
}

.ef-rounded-select__thumb:active {
  cursor: grabbing;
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
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
}

.ef-rounded-select__text {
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
  .ef-rounded-select__chevron,
  .ef-rounded-select__scrollbar,
  .ef-rounded-select__panel {
    transition: none;
  }

  .ef-rounded-select__content[data-state] {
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

  .ef-rounded-select__scrollbar::before {
    border: 1px solid ButtonText;
    background: Canvas;
  }

  .ef-rounded-select__thumb {
    background: ButtonText;
  }
}
</style>
