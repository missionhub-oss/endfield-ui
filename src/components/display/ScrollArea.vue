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
 */
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from "vue";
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

/* class / style 给外框，其余属性（onScroll、id、data-*）给真正在滚的可视区 */
const rootAttrs = computed(() => ({
  class: attrs.class,
  style: attrs.style,
}));

const viewportAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const vertical = computed(() => props.orientation !== "horizontal");
const horizontal = computed(() => props.orientation !== "vertical");
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);

const overflowY = ref(false);
const overflowX = ref(false);
const scrollable = computed(
  () =>
    (vertical.value && overflowY.value) || (horizontal.value && overflowX.value),
);

const viewportComponent = ref<{ viewportElement?: HTMLDivElement } | null>(null);
const rootComponent = ref<{ $el?: unknown } | null>(null);
const rootElement = ref<HTMLDivElement | null>(null);

function getRootElement(): HTMLDivElement | null {
  const element = rootComponent.value?.$el;
  // 根组件始终渲染一个 div；$el 在挂载前是文本占位，不当作外框
  return element instanceof HTMLDivElement ? element : null;
}

function getViewport(): HTMLDivElement | null {
  return viewportComponent.value?.viewportElement ?? null;
}

/* 横向条只认横向滚轮：参考用 deltaX，reka 内部用 deltaY 改 scrollLeft。
   在根元素捕获阶段拦下，换成 deltaX，再把事件留在页面（不在条上时照旧） */
function onRootWheel(event: WheelEvent) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (!target.closest(".ef-scroll-area__bar--horizontal")) return;

  const viewport = getViewport();
  if (!viewport) return;

  event.stopPropagation();

  const delta = event.deltaX;
  if (!delta) return;

  const max = viewport.scrollWidth - viewport.clientWidth;
  const next = viewport.scrollLeft + delta;
  // 和参考一样：只有真的滚得动时才拦默认行为，到头了把滚动还给页面
  if (next > 0 && next < max) event.preventDefault();
  viewport.scrollLeft = next;
}

function measure() {
  const viewport = getViewport();
  if (!viewport) return;
  // 让出滚动条的判断只看被允许的方向；和参考一样不容 1px 的误差
  overflowY.value = vertical.value && viewport.scrollHeight > viewport.clientHeight;
  overflowX.value = horizontal.value && viewport.scrollWidth > viewport.clientWidth;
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
    data-scroll-area=""
    :data-orientation="orientation"
    @wheel.capture="onRootWheel"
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
      :data-has-overflow-y="overflowY ? '' : undefined"
      :data-has-overflow-x="overflowX ? '' : undefined"
    >
      <slot />
    </ScrollAreaViewport>

    <ScrollAreaScrollbar
      v-if="vertical"
      orientation="vertical"
      class="ef-scroll-area__bar ef-scroll-area__bar--vertical"
      aria-hidden="true"
      @mousedown.prevent
    >
      <ScrollAreaThumb class="ef-scroll-area__thumb" />
    </ScrollAreaScrollbar>

    <ScrollAreaScrollbar
      v-if="horizontal"
      orientation="horizontal"
      class="ef-scroll-area__bar ef-scroll-area__bar--horizontal"
      aria-hidden="true"
      @mousedown.prevent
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
