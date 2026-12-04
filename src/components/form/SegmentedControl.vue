<script lang="ts">
import type { SegmentSize } from "./Segment.vue";

/** 32 / 40 / 56px 高，和输入框同三档。 */
export type SegmentedControlSize = SegmentSize;
/** 凹陷底 + 底边线，或四边描边。 */
export type SegmentedControlVariant = "sunken" | "outline";

export type SegmentedControlProps = {
  /** 受控的当前值。 */
  modelValue?: string;
  /** 非受控时的初始值；不传就一个都不选。 */
  defaultValue?: string;
  /** 表单字段名：选中的值会随表单提交，缺省自动生成。 */
  name?: string;
  size?: SegmentedControlSize;
  variant?: SegmentedControlVariant;
  disabled?: boolean;
  required?: boolean;
  /** 错误态；放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 分段选择：两到五个值里选一个，选项并排摆在一条轨道里。
 *
 * 用法：
 *   <SegmentedControl v-model="clock" aria-label="时间显示">
 *     <Segment value="24">24 小时</Segment>
 *     <Segment value="12">12 小时</Segment>
 *   </SegmentedControl>
 *
 *   <Field label="视图">
 *     <SegmentedControl v-model="view" variant="outline">
 *       <Segment value="grid">网格</Segment>
 *       <Segment value="list">列表</Segment>
 *     </SegmentedControl>
 *   </Field>
 *
 * 语义是单选组：方向键换值，带 name 时随表单提交。里面只放 Segment。
 * 切换的是下面显示哪一块内容时用 Tabs，不是它。
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  useId,
  watch,
} from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";
import { SEGMENTED_KEY, type SegmentedContext } from "./Segment.vue";

const props = withDefaults(defineProps<SegmentedControlProps>(), {
  size: "md",
  variant: "sunken",
  disabled: undefined,
  required: undefined,
  invalid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  valueChange: [value: string];
}>();

const fieldRef = useFieldContext();
const field = computed(() => fieldRef?.value);

const autoName = useId();
const groupName = computed(() => props.name ?? autoName);

const [current, setCurrent] = useControllableState<string | undefined>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => {
    if (next === undefined) return;
    emit("update:modelValue", next);
    emit("valueChange", next);
  },
});

/* 再点当前段不重复通知 */
function select(next: string) {
  if (next === current.value) return;
  setCurrent(next);
  // 受控但外部不更新时，原生单选已经被浏览器改过；下一拍拉回状态
  nextTick(syncRadios);
}

function syncRadios() {
  const node = trackEl.value;
  if (!node) return;
  for (const input of node.querySelectorAll<HTMLInputElement>(
    'input[type="radio"]',
  )) {
    input.checked = input.value === current.value;
  }
}

const disabled = computed(() => props.disabled ?? field.value?.disabled ?? false);
const required = computed(() => props.required ?? field.value?.required ?? false);
const invalid = computed(() => props.invalid ?? field.value?.invalid ?? false);

provide(
  SEGMENTED_KEY,
  computed<SegmentedContext>(() => ({
    name: groupName.value,
    value: current.value,
    select,
    size: props.size,
    disabled: disabled.value,
    required: required.value,
    invalid: invalid.value,
  })),
);

/* ------------------------------------------------------------------ */
/* 选中块的滑动：量一次选中段的位置，写成轨道上的 CSS 变量             */
/* ------------------------------------------------------------------ */

const trackEl = ref<HTMLDivElement>();
let lastSelected: Element | null = null;
let observer: ResizeObserver | null = null;

const INDICATOR_VARS = [
  "--indicator-x",
  "--indicator-y",
  "--indicator-w",
  "--indicator-h",
] as const;

function clearIndicator(node: HTMLElement) {
  delete node.dataset.indicator;
  for (const name of INDICATOR_VARS) node.style.removeProperty(name);
}

/* 量一次、写一次。只有“换了一项”才滑；首次到位、改尺寸都直接落位 */
function placeIndicator() {
  const node = trackEl.value;
  if (!node) return;

  const box = node.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) {
    clearIndicator(node);
    lastSelected = null;
    return;
  }

  const item = node.querySelector("[data-selected]");
  const rect = item?.getBoundingClientRect();
  if (!item || !rect || rect.width === 0 || rect.height === 0) {
    // 一个都没选：指示留在原地淡出，下次亮起来是原地出现
    node.dataset.indicator = "off";
    lastSelected = null;
    return;
  }

  // 祖先带缩放时矩形是缩放之后的，变量要的是缩放之前的
  const laid = Number.parseFloat(getComputedStyle(node).width);
  const scale = laid > 0 ? box.width / laid : 1;
  const round = (value: number) => `${Math.round(value * 100) / 100}px`;
  // 轨道自己滚动过时，矩形跟着内容走，变量要的是内容坐标：把滚动量加回来
  const x = round(
    (rect.left - box.left) / scale - node.clientLeft + node.scrollLeft,
  );
  const y = round(
    (rect.top - box.top) / scale - node.clientTop + node.scrollTop,
  );
  const w = round(rect.width / scale);
  const h = round(rect.height / scale);

  const slide =
    node.dataset.indicator === "on" &&
    lastSelected !== null &&
    lastSelected !== item;
  lastSelected = item;

  const changed =
    node.style.getPropertyValue("--indicator-x") !== x ||
    node.style.getPropertyValue("--indicator-y") !== y ||
    node.style.getPropertyValue("--indicator-w") !== w ||
    node.style.getPropertyValue("--indicator-h") !== h;

  if (changed) {
    // 不是“换项”的位移直接到，不过渡
    if (!slide) node.dataset.indicatorInstant = "";
    node.style.setProperty("--indicator-x", x);
    node.style.setProperty("--indicator-y", y);
    node.style.setProperty("--indicator-w", w);
    node.style.setProperty("--indicator-h", h);
    if (!slide) {
      // 先让这一步落定再撤标记，不然浏览器仍然会过渡
      node.getBoundingClientRect();
      delete node.dataset.indicatorInstant;
    }
  }

  node.dataset.indicator = "on";
}

/* 容器和每个直接子项变了大小，当前项都可能跟着挪 */
function watchSizes() {
  if (!observer || !trackEl.value) return;
  observer.disconnect();
  observer.observe(trackEl.value);
  for (const child of trackEl.value.children) observer.observe(child);
}

onMounted(() => {
  // 精简运行时可能没有 ResizeObserver：量一次就够，别让整组挂不上
  if (typeof ResizeObserver === "undefined") {
    placeIndicator();
    return;
  }
  observer = new ResizeObserver(() => placeIndicator());
  watchSizes();
  placeIndicator();
});

onUpdated(() => {
  watchSizes();
  placeIndicator();
});

watch(current, () => nextTick(placeIndicator), { flush: "post" });

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

/* 外部拿轨道 DOM：量尺寸、读滚动、滚动到某一段都用它 */
defineExpose({ track: trackEl });
</script>

<template>
  <div
    ref="trackEl"
    role="radiogroup"
    :aria-labelledby="field && !field.group ? field.labelId : undefined"
    :aria-describedby="field?.describedBy"
    :aria-invalid="invalid || undefined"
    :aria-required="required || undefined"
    :aria-disabled="disabled || undefined"
    class="ef-segmented"
    :class="[
      `ef-segmented--${variant}`,
      `ef-segmented--${size}`,
      { 'is-disabled': disabled, 'is-invalid': invalid },
    ]"
    :data-variant="variant"
    :data-size="size"
    :data-invalid="invalid ? '' : undefined"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
/* 轨迹：各段等宽，按最宽的那一段定；比容器宽时一起收窄 */
.ef-segmented {
  position: relative;
  display: inline-grid;
  max-width: 100%;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  padding: 0.125rem;
  color: var(--ef-ink);
  isolation: isolate;
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

/* 三档：高度、字号和段内留白一起换，和输入框对齐 */
.ef-segmented--sm {
  --ef-segment-gap: 0.375rem;
  --ef-segment-pad: 0.75rem;
  --ef-segment-icon: 0.875rem;
  height: 2rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
}
.ef-segmented--md {
  --ef-segment-gap: 0.5rem;
  --ef-segment-pad: 1rem;
  --ef-segment-icon: 1rem;
  height: 2.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
}
.ef-segmented--lg {
  --ef-segment-gap: 0.625rem;
  --ef-segment-pad: 1.5rem;
  --ef-segment-icon: 1.25rem;
  height: 3.5rem;
  font-size: var(--ef-text-lg);
  line-height: 1.2;
}

/* sunken：凹陷底 + 2px 底边线 */
.ef-segmented--sunken {
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
}

/* outline：四边 1px 描边，放在凹陷底色的区域里时用 */
.ef-segmented--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/* 选中块：位置来自 placeIndicator 写在轨道上的变量 */
.ef-segmented::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  z-index: -1;
  display: none;
  width: var(--indicator-w, 0);
  height: var(--indicator-h, 0);
  translate: var(--indicator-x, 0) var(--indicator-y, 0);
  background: var(--ef-surface-inverse);
  opacity: 0;
  pointer-events: none;
  transition: translate var(--ef-duration-fast) var(--ef-ease-standard),
    width var(--ef-duration-fast) var(--ef-ease-standard),
    height var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-segmented[data-indicator]::after {
  display: block;
}
.ef-segmented[data-indicator="on"]::after {
  opacity: 1;
}
/* 没有当前项时只留淡入淡出：下次亮起来是原地出现，不是从上一个位置滑来 */
.ef-segmented[data-indicator="off"]::after {
  transition-property: opacity;
}
/* 首次落位或改尺寸时直接到 */
.ef-segmented[data-indicator-instant]::after {
  transition: none;
}

/* 禁用的选中段：整块换成禁用底 */
.ef-segmented:has(> .ef-segment[data-selected][data-disabled])::after {
  background: var(--ef-disabled);
}

/* 轨道量到了位置，选中段就让出底色 */
.ef-segmented[data-indicator="on"] > .ef-segment[data-selected] {
  background: transparent;
}

/* 聚焦线：和输入框同一套擦出方式 */
.ef-segmented::before {
  content: "";
  position: absolute;
  pointer-events: none;
  background: var(--ef-ink);
  transition: scale var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-segmented--sunken::before {
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  transform-origin: left;
  scale: 0 1;
}
.ef-segmented--outline::before {
  inset: -1px;
  border: 1px solid var(--ef-ink);
  background: none;
  clip-path: inset(0 100% 0 0);
  transition-property: clip-path;
}
.ef-segmented:focus-within::before {
  scale: 1 1;
  clip-path: inset(0);
  transition-duration: var(--ef-duration-base);
  transition-timing-function: var(--ef-ease-exit);
}

/* 错误：边线变红；参考在错误态不接聚焦墨线，红边要一直看得见 */
.ef-segmented.is-invalid {
  border-color: var(--ef-danger);
}
.ef-segmented.is-invalid::before {
  display: none;
}

/* 禁用：边线退到普通分隔线 */
.ef-segmented.is-disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
}
.ef-segmented.is-disabled::before {
  display: none;
}

@media (forced-colors: active) {
  /* 底色都被系统换掉，墨块改用系统的“选中”色（禁用的用灰字色） */
  .ef-segmented::after {
    background: Highlight;
  }
  .ef-segmented:has(> .ef-segment[data-selected][data-disabled])::after {
    background: GrayText;
  }
  /* 段自己的选中色让给轨道上的块 */
  .ef-segmented[data-indicator="on"] > .ef-segment[data-selected] {
    background: transparent;
  }
  .ef-segmented--sunken::before {
    background: Highlight;
  }
  .ef-segmented--outline::before {
    border-color: Highlight;
  }
}
</style>
