<script lang="ts">
export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export type ScrollAreaProps = {
  /** 这一块是什么。能滚的时候它是一个能聚焦的区域，读屏听到的就是这个名称。 */
  "aria-label": string;
  /** 哪个方向能滚，默认 vertical。只管一个方向时，另一个方向滚不了。 */
  orientation?: ScrollAreaOrientation;
  /** 拿到真正在滚的那个元素；页内目录、回到顶部要的就是它。卸载时回调 null。 */
  viewportRef?: (element: HTMLDivElement | null) => void;
  /** 拿到外框元素；高度或高度上限写在它身上。卸载时回调 null。 */
  rootRef?: (element: HTMLDivElement | null) => void;
};
</script>

<script setup lang="ts">
/*
 * 滚动区：一块自己能滚的区域，滚动条是画出来的。
 *
 *   <ScrollArea aria-label="值守日志" class="h-56">
 *     <Timeline>…</Timeline>
 *   </ScrollArea>
 *
 *   <ScrollArea aria-label="站点" orientation="horizontal" class="max-w-xl">
 *     <ul class="stations">…</ul>
 *   </ScrollArea>
 *
 * 高度（或高度上限）由使用方写在 class / style 上。只有真的溢出时才有滚动条，
 * 也才是一个能聚焦、有名称的区域；不溢出时不多占一个 Tab 停靠点。
 * 焦点、拖动、键盘滚动交给 reka-ui 的滚动区原语。
 *
 * 用法：
 *   <ScrollArea aria-label="值守日志" class="h-56"><Timeline>…</Timeline></ScrollArea>
 *
 * 外框与可视区都带 data-has-overflow-* 与 data-overflow-*-start/end，
 * 使用方可以按“这边还有内容”做渐隐或提示。
 */
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from "vue";
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "reka-ui";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ScrollAreaProps>(), {
  orientation: "vertical",
});

const attrs = useAttrs();

/* class / style / dir 给外框，其余属性（onScroll、id、data-*）给真正在滚的可视区。
   dir 必须落在 reka 的根上，横向滑块的位置与拖动方向才知道往哪边算；
   其他取值（auto）没有对应类型，继续留在可视区上 */
const rootDirection = computed<"ltr" | "rtl" | undefined>(() =>
  attrs.dir === "ltr" || attrs.dir === "rtl" ? attrs.dir : undefined,
);

const rootAttrs = computed(() => ({
  class: attrs.class,
  style: attrs.style,
  dir: rootDirection.value,
}));

const viewportAttrs = computed(() => {
  const { class: _class, style: _style, dir, ...rest } = attrs;
  return rootDirection.value === undefined && dir !== undefined
    ? { ...rest, dir }
    : rest;
});

const vertical = computed(() => props.orientation !== "horizontal");
const horizontal = computed(() => props.orientation !== "vertical");
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);

const overflowY = ref(false);
const overflowX = ref(false);
/* 原始溢出与“允许滚”分开：data 钩子跟参考一样只看内容是否超出，
   不论这个方向允不允许滚 */
const rawOverflowY = ref(false);
const rawOverflowX = ref(false);
const overflowXStart = ref(false);
const overflowXEnd = ref(false);
const overflowYStart = ref(false);
const overflowYEnd = ref(false);
const scrollable = computed(
  () =>
    (vertical.value && overflowY.value) || (horizontal.value && overflowX.value),
);

const viewportComponent = ref<{ viewportElement?: HTMLDivElement } | null>(null);
const rootComponent = ref<{ $el?: unknown } | null>(null);
const rootElement = ref<HTMLDivElement | null>(null);

/* 从行首量起的位置：RTL 的 scrollLeft 是 0 到 -max，先翻成 0 到 max */
function normalizeOffset(value: number, max: number) {
  return Math.min(max, Math.max(0, value));
}

/* 方向可能来自祖先（页面整体切 RTL），每次测量与滚轮都读一次计算值，
   避免缓存一份随主题/语言切换就过期的方向 */
function isHorizontalRtl(viewport: HTMLElement) {
  return getComputedStyle(viewport).direction === "rtl";
}

function getRootElement(): HTMLDivElement | null {
  const element = rootComponent.value?.$el;
  // 根组件始终渲染一个 div；$el 在挂载前是文本占位，不当作外框
  return element instanceof HTMLDivElement ? element : null;
}

function getViewport(): HTMLDivElement | null {
  return viewportComponent.value?.viewportElement ?? null;
}

/* 横向条只认横向滚轮：参考用 deltaX，reka 内部用 deltaY 改 scrollLeft。
   挂在横条自己的捕获阶段，用 currentTarget 认领：嵌套时内层的条不会再被外层根截走。
   只有 reka 会误用 deltaY 的手势（ctrl 缩放、带竖向分量）才收掉传播——
   stopImmediatePropagation 同时挡住祖先，纯横向手势不受影响；
   等 reka 支持 deltaX 语义后可以整体去掉 */
function onHorizontalBarWheel(event: WheelEvent) {
  if (!(event.currentTarget instanceof HTMLElement)) return;

  const viewport = getViewport();
  if (!viewport) return;

  // reka 用 deltaY 改 scrollLeft：竖向分量或 ctrl+滚轮（缩放）在手势里时先挡住它，
  // 只挡同元素上的 reka 监听，默认行为仍交给浏览器
  if (event.ctrlKey || event.deltaY) event.stopImmediatePropagation();

  // ctrl + 滚轮是缩放，不归横向条管
  if (event.ctrlKey) return;

  const delta = event.deltaX;
  if (!delta) return;

  const max = viewport.scrollWidth - viewport.clientWidth;
  if (max <= 0) return;

  // RTL 的 scrollLeft 用 0 到 -max 的负区间，按参考夹取
  const scroll = viewport.scrollLeft;
  const rtl = isHorizontalRtl(viewport);
  const minScroll = rtl ? -max : 0;
  const maxScroll = rtl ? 0 : max;

  // 到头了把滚动还给页面：不 preventDefault，也不改 scrollLeft
  if ((scroll <= minScroll && delta < 0) || (scroll >= maxScroll && delta > 0)) return;

  event.preventDefault();
  viewport.scrollLeft = Math.min(maxScroll, Math.max(minScroll, scroll + delta));
}

function updateOverflowEdges() {
  const viewport = getViewport();
  if (!viewport) return;

  // 原始溢出量：scrollWidth 永远不小于 clientWidth，RTL 只改 scrollLeft 的正负区间
  const maxX = rawOverflowX.value ? viewport.scrollWidth - viewport.clientWidth : 0;
  const maxY = rawOverflowY.value ? viewport.scrollHeight - viewport.clientHeight : 0;
  // 横向从行首算起在 RTL 下是 -scrollLeft；竖直方向直接读 scrollTop
  const fromStartX = normalizeOffset(
    isHorizontalRtl(viewport) ? -viewport.scrollLeft : viewport.scrollLeft,
    maxX,
  );
  const fromStartY = normalizeOffset(viewport.scrollTop, maxY);

  overflowXStart.value = rawOverflowX.value && fromStartX > 0;
  overflowXEnd.value = rawOverflowX.value && fromStartX < maxX;
  overflowYStart.value = rawOverflowY.value && fromStartY > 0;
  overflowYEnd.value = rawOverflowY.value && fromStartY < maxY;
}

function measure() {
  const viewport = getViewport();
  if (!viewport) return;
  // 让出滚动条的判断只看被允许的方向；和参考一样不容 1px 的误差
  rawOverflowY.value = viewport.scrollHeight > viewport.clientHeight;
  rawOverflowX.value = viewport.scrollWidth > viewport.clientWidth;
  overflowY.value = vertical.value && rawOverflowY.value;
  overflowX.value = horizontal.value && rawOverflowX.value;
  updateOverflowEdges();
}

/* reka 按当前方向门控 overflow，切换后条与内容包装一起换；等 DOM 更新完再量 */
watch([vertical, horizontal], () => measure(), { flush: "post" });

/* dir 在运行时切换也要重算行首方向与四边钩子 */
watch(
  () => attrs.dir,
  () => measure(),
  { flush: "post" },
);

let savedScrollSnapType: string | null = null;

/* 拖滑块、点轨道时先关掉 scroll-snap：否则页面设了吸附后滑块会一格一格跳 */
function onBarPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const viewport = getViewport();
  if (!viewport || savedScrollSnapType !== null) return;
  savedScrollSnapType = viewport.style.scrollSnapType;
  viewport.style.scrollSnapType = "none";
}

function restoreScrollSnapType() {
  if (savedScrollSnapType === null) return;
  const viewport = getViewport();
  if (viewport) viewport.style.scrollSnapType = savedScrollSnapType;
  savedScrollSnapType = null;
}

let resizeObserver: ResizeObserver | undefined;
let mutationObserver: MutationObserver | undefined;

onMounted(() => {
  const root = getRootElement();
  rootElement.value = root;
  if (root) props.rootRef?.(root);

  const viewport = getViewport();
  if (!viewport) return;

  // 子组件的 ref 在父组件 mounted 时已经就位：同步交出，父组件的 mounted 里就能读
  props.viewportRef?.(viewport);
  measure();

  // 滚动位置变了，四边的“还有内容”钩子要跟着变
  viewport.addEventListener("scroll", updateOverflowEdges, { passive: true });
  window.addEventListener("pointerup", restoreScrollSnapType);
  window.addEventListener("pointercancel", restoreScrollSnapType);

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(viewport);
    // 内容晚到（图片、异步列表）会改高度：连内容外框一起盯着
    const content = viewport.firstElementChild;
    if (content) resizeObserver.observe(content);
  }

  if (typeof MutationObserver !== "undefined") {
    mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(viewport, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  mutationObserver?.disconnect();
  getViewport()?.removeEventListener("scroll", updateOverflowEdges);
  window.removeEventListener("pointerup", restoreScrollSnapType);
  window.removeEventListener("pointercancel", restoreScrollSnapType);
  restoreScrollSnapType();
  props.viewportRef?.(null);
  props.rootRef?.(null);
  rootElement.value = null;
});

defineExpose({ rootElement, getRootElement, getViewport, measure });
</script>

<template>
  <ScrollAreaRoot
    ref="rootComponent"
    v-bind="rootAttrs"
    type="auto"
    class="ef-scroll-area"
    role="presentation"
    data-scroll-area=""
    :data-orientation="orientation"
    :data-has-overflow-y="rawOverflowY ? '' : undefined"
    :data-has-overflow-x="rawOverflowX ? '' : undefined"
    :data-overflow-x-start="overflowXStart ? '' : undefined"
    :data-overflow-x-end="overflowXEnd ? '' : undefined"
    :data-overflow-y-start="overflowYStart ? '' : undefined"
    :data-overflow-y-end="overflowYEnd ? '' : undefined"
  >
    <ScrollAreaViewport
      ref="viewportComponent"
      v-bind="viewportAttrs"
      class="ef-scroll-area__viewport"
      :class="{
        'ef-scroll-area__viewport--reserve-y': vertical && overflowY,
        'ef-scroll-area__viewport--reserve-x': horizontal && overflowX,
      }"
      :tabindex="scrollable ? 0 : -1"
      :role="scrollable ? 'region' : undefined"
      :aria-label="scrollable ? ariaLabel : undefined"
      :data-has-overflow-y="rawOverflowY ? '' : undefined"
      :data-has-overflow-x="rawOverflowX ? '' : undefined"
      :data-overflow-x-start="overflowXStart ? '' : undefined"
      :data-overflow-x-end="overflowXEnd ? '' : undefined"
      :data-overflow-y-start="overflowYStart ? '' : undefined"
      :data-overflow-y-end="overflowYEnd ? '' : undefined"
    >
      <slot />
    </ScrollAreaViewport>

    <ScrollAreaScrollbar
      v-if="vertical"
      orientation="vertical"
      class="ef-scroll-area__bar ef-scroll-area__bar--vertical"
      aria-hidden="true"
      :data-has-overflow-y="rawOverflowY ? '' : undefined"
      :data-has-overflow-x="rawOverflowX ? '' : undefined"
      :data-overflow-x-start="overflowXStart ? '' : undefined"
      :data-overflow-x-end="overflowXEnd ? '' : undefined"
      :data-overflow-y-start="overflowYStart ? '' : undefined"
      :data-overflow-y-end="overflowYEnd ? '' : undefined"
      @mousedown.prevent
      @pointerdown.capture="onBarPointerDown"
    >
      <ScrollAreaThumb class="ef-scroll-area__thumb" />
    </ScrollAreaScrollbar>

    <ScrollAreaScrollbar
      v-if="horizontal"
      orientation="horizontal"
      class="ef-scroll-area__bar ef-scroll-area__bar--horizontal"
      aria-hidden="true"
      :data-has-overflow-y="rawOverflowY ? '' : undefined"
      :data-has-overflow-x="rawOverflowX ? '' : undefined"
      :data-overflow-x-start="overflowXStart ? '' : undefined"
      :data-overflow-x-end="overflowXEnd ? '' : undefined"
      :data-overflow-y-start="overflowYStart ? '' : undefined"
      :data-overflow-y-end="overflowYEnd ? '' : undefined"
      @mousedown.prevent
      @pointerdown.capture="onBarPointerDown"
      @wheel.capture="onHorizontalBarWheel"
    >
      <ScrollAreaThumb class="ef-scroll-area__thumb" />
    </ScrollAreaScrollbar>

    <ScrollAreaCorner
      v-if="orientation === 'both'"
      class="ef-scroll-area__corner"
      aria-hidden="true"
    />
  </ScrollAreaRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-scroll-area {
  display: flex;
  flex-direction: column;
  min-block-size: 0;
  min-inline-size: 0;
  color: var(--ef-ink);
}

/* 12px 宽的一条是能抓、能点的范围；正中一条 1px 的轨，滑块是压在轨上的一段 3px 粗条 */
.ef-scroll-area :deep(.ef-scroll-area__viewport) {
  min-block-size: 0;
  flex: 1 1 auto;
  @include focus-ring-inset;
}

/* 溢出的那一侧让出滚动条的位置。让的是可视区自己的外边距：写成内边距的话，
   它在滚动容器里是“滚到头才有的留白”，途中内容照样被压住 */
.ef-scroll-area :deep(.ef-scroll-area__viewport--reserve-y) {
  margin-inline-end: 0.75rem;
}

.ef-scroll-area :deep(.ef-scroll-area__viewport--reserve-x) {
  margin-block-end: 0.75rem;
}

.ef-scroll-area :deep(.ef-scroll-area__bar) {
  display: flex;
  user-select: none;
  touch-action: none;

  &::before {
    content: "";
    position: absolute;
    background: var(--ef-line);
  }
}

.ef-scroll-area :deep(.ef-scroll-area__bar--vertical) {
  inline-size: 0.75rem;
  /* reka 给纵向滑块写的是未定义的 width 变量，补成整条宽，3px 线才能落在轨中央 */
  --reka-scroll-area-thumb-width: 100%;

  &::before {
    inset-block: 0;
    left: 50%;
    inline-size: 1px;
    transform: translateX(-50%);
  }
}

.ef-scroll-area :deep(.ef-scroll-area__bar--horizontal) {
  block-size: 0.75rem;
  /* 同理：横向滑块补整条高，3px 线才不会偏 */
  --reka-scroll-area-thumb-height: 100%;

  &::before {
    inset-inline: 0;
    top: 50%;
    block-size: 1px;
    transform: translateY(-50%);
  }
}

.ef-scroll-area :deep(.ef-scroll-area__thumb) {
  position: relative;

  &::before {
    content: "";
    position: absolute;
    background: var(--ef-ink-secondary);
    transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

.ef-scroll-area :deep(.ef-scroll-area__bar--vertical .ef-scroll-area__thumb::before) {
  inset-block: 0;
  left: 50%;
  inline-size: 3px;
  transform: translateX(-50%);
}

.ef-scroll-area :deep(.ef-scroll-area__bar--horizontal .ef-scroll-area__thumb::before) {
  inset-inline: 0;
  top: 50%;
  block-size: 3px;
  transform: translateY(-50%);
}

.ef-scroll-area :deep(.ef-scroll-area__bar:hover .ef-scroll-area__thumb::before),
.ef-scroll-area :deep(.ef-scroll-area__thumb:active::before) {
  background: var(--ef-ink);
}

.ef-scroll-area :deep(.ef-scroll-area__corner) {
  background: transparent;
}

/* 高对比模式下底色会被系统拿掉：只把滑块换成系统的文字色，轨线交给系统处理 */
@media (forced-colors: active) {
  .ef-scroll-area :deep(.ef-scroll-area__thumb::before) {
    background: CanvasText;
  }
}
</style>
