<script lang="ts">
export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export type ScrollAreaProps = {
  /** 这一块是什么。能滚的时候它是一个能聚焦的区域，读屏听到的就是这个名称。 */
  "aria-label": string;
  /** 哪个方向能滚，默认 vertical。只管一个方向时，另一个方向滚不了。 */
  orientation?: ScrollAreaOrientation;
  /** 拿到真正在滚的那个元素；页内目录、回到顶部要的就是它。卸载时回调 null。 */
  viewportRef?: (element: HTMLDivElement | null) => void;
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs } from "vue";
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

function getViewport(): HTMLDivElement | null {
  return viewportComponent.value?.viewportElement ?? null;
}

function measure() {
  const viewport = getViewport();
  if (!viewport) return;
  // 让出滚动条的判断只看被允许的方向
  overflowY.value = vertical.value && viewport.scrollHeight > viewport.clientHeight + 1;
  overflowX.value = horizontal.value && viewport.scrollWidth > viewport.clientWidth + 1;
}

let resizeObserver: ResizeObserver | undefined;
let mutationObserver: MutationObserver | undefined;

onMounted(async () => {
  await nextTick();
  const viewport = getViewport();
  if (!viewport) return;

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
});

defineExpose({ getViewport, measure });
</script>

<template>
  <ScrollAreaRoot
    v-bind="rootAttrs"
    type="auto"
    class="ef-scroll-area"
    data-scroll-area=""
    :data-orientation="orientation"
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
    >
      <ScrollAreaThumb class="ef-scroll-area__thumb" />
    </ScrollAreaScrollbar>

    <ScrollAreaScrollbar
      v-if="horizontal"
      orientation="horizontal"
      class="ef-scroll-area__bar ef-scroll-area__bar--horizontal"
    >
      <ScrollAreaThumb class="ef-scroll-area__thumb" />
    </ScrollAreaScrollbar>

    <ScrollAreaCorner v-if="orientation === 'both'" class="ef-scroll-area__corner" />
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

  &::before {
    inset-block: 0;
    left: 50%;
    inline-size: 1px;
    transform: translateX(-50%);
  }
}

.ef-scroll-area :deep(.ef-scroll-area__bar--horizontal) {
  block-size: 0.75rem;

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

/* 高对比模式下底色会被系统拿掉：换成系统的文字色，滑块才看得见 */
@media (forced-colors: active) {
  .ef-scroll-area :deep(.ef-scroll-area__thumb::before) {
    background: CanvasText;
  }
  .ef-scroll-area :deep(.ef-scroll-area__bar::before) {
    background: CanvasText;
  }
}
</style>
