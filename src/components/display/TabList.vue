<script setup lang="ts">
/*
 * 页签栏：横向排列、键盘漫游、胶囊变体的滑动底。
 *
 * 用法：
 *   <TabList aria-label="情报分类">
 *     <Tab value="news">新闻</Tab>
 *     <Tab value="notice">公告</Tab>
 *   </TabList>
 *
 * 键盘由 Reka 的 TabsList 负责：整栏只占一个 Tab 停靠点，方向键在页签之间
 * 移动并直接切换，Home / End 到首尾，禁用的页签会被跳过。
 * 胶囊变体另外测量选中项的位置，把底画在页签栏的 ::after 上，换页签时滑过去。
 */
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { TabsList } from "reka-ui";
import { useTabsContext } from "./Tabs.vue";

const { value, variant } = useTabsContext("TabList");

const listRoot = ref<ComponentPublicInstance | null>(null);
const lastItem = ref<Element | null>(null);
let observer: ResizeObserver | null = null;

/* Reka 的 TabsList 把真实元素暴露在 $el 上，直接量它，避免多包一层 div */
function listElement(): HTMLElement | null {
  const el = listRoot.value?.$el;
  return el instanceof HTMLElement ? el : null;
}

const INDICATOR_VARS = [
  "--indicator-x",
  "--indicator-y",
  "--indicator-w",
  "--indicator-h",
] as const;

/* 量不到就不画：没有布局（测试环境、隐藏容器）时仍显示胶囊自己的选中态 */
function clearIndicator(node: HTMLElement) {
  if (node.dataset.indicator === undefined) return;
  delete node.dataset.indicator;
  for (const name of INDICATOR_VARS) node.style.removeProperty(name);
}

function placeIndicator() {
  const node = listElement();
  if (!node) return;

  /* 只有胶囊需要在栏上画一块滑动的底 */
  if (variant.value !== "capsule") {
    clearIndicator(node);
    lastItem.value = null;
    return;
  }

  const box = node.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) {
    clearIndicator(node);
    lastItem.value = null;
    return;
  }

  const item = node.querySelector<HTMLElement>(
    '[role="tab"][aria-selected="true"]',
  );
  const rect = item?.getBoundingClientRect();
  if (!item || !rect || rect.width === 0 || rect.height === 0) {
    /* 有栏、没有选中项：让滑动块原地淡出 */
    node.dataset.indicator = "off";
    lastItem.value = null;
    return;
  }

  /* 浏览器缩放时 rect 是缩放后的像素；先除回布局像素，避免变量被算小 */
  const laid = Number.parseFloat(getComputedStyle(node).width);
  const scale = laid > 0 ? box.width / laid : 1;
  const values = [
    (rect.left - box.left) / scale - node.clientLeft + node.scrollLeft,
    (rect.top - box.top) / scale - node.clientTop + node.scrollTop,
    rect.width / scale,
    rect.height / scale,
  ].map((value) => `${Math.round(value * 100) / 100}px`);

  /* 从一个页签换到另一个才滑；第一次定位、同一项改尺寸都直接到 */
  const slide =
    node.dataset.indicator === "on" &&
    lastItem.value !== null &&
    lastItem.value !== item;
  lastItem.value = item;

  if (
    INDICATOR_VARS.some(
      (name, index) => node.style.getPropertyValue(name) !== values[index],
    )
  ) {
    if (!slide) node.dataset.indicatorInstant = "";
    INDICATOR_VARS.forEach((name, index) =>
      node.style.setProperty(name, values[index]!),
    );
    if (!slide) {
      /* 强制读一次布局，让“瞬移”生效之后再打开过渡 */
      node.getBoundingClientRect();
      delete node.dataset.indicatorInstant;
    }
  }
  node.dataset.indicator = "on";
}

/* 减少动态效果：全局样式已经把时长压到 0，这里不需要另写分支 */

watch([value, variant], async () => {
  await nextTick();
  placeIndicator();
});

onMounted(async () => {
  await nextTick();
  placeIndicator();

  if (typeof ResizeObserver === "undefined") return;
  observer = new ResizeObserver(() => placeIndicator());
  const node = listElement();
  if (!node) return;
  observer.observe(node);
  for (const child of Array.from(node.children)) observer.observe(child);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<template>
  <TabsList
    ref="listRoot"
    :class="['ef-tab-list', `ef-tab-list--${variant}`]"
    :data-variant="variant"
  >
    <slot />
  </TabsList>
</template>

<style scoped lang="scss">
.ef-tab-list {
  display: flex;
  overflow-x: auto;
  scrollbar-width: thin;
}

/* 胶囊：各自有宽、之间有缝；滑动底画在栏上，在页签的轮廓线之上 */
.ef-tab-list--capsule {
  position: relative;
  isolation: isolate;
  gap: 0.5rem;
  padding: 0.25rem;
}

.ef-tab-list--capsule::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  width: var(--indicator-w, 0);
  height: var(--indicator-h, 0);
  border-radius: 999px;
  pointer-events: none;
  background: var(--ef-surface-inverse);
  opacity: 0;
  translate: var(--indicator-x, 0) var(--indicator-y, 0);
  transition:
    translate var(--ef-duration-fast) var(--ef-ease-standard),
    width var(--ef-duration-fast) var(--ef-ease-standard),
    height var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-tab-list--capsule[data-indicator="on"]::after {
  opacity: 1;
}

/* 没有选中项时只做淡出，不从一个旧位置滑过来 */
.ef-tab-list--capsule[data-indicator="off"]::after {
  opacity: 0;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

/* 第一次定位不做过渡，避免从 0 滑到当前位置 */
.ef-tab-list--capsule[data-indicator-instant]::after {
  transition: none;
}

/* 滑动底已经画好时，选中的胶囊让出自己的底和轮廓，避免把实心块切开 */
.ef-tab-list--capsule[data-indicator="on"] :deep(.ef-tab[data-selected]) {
  border-color: transparent;
  background: transparent;
}

/* 楔形坐在一条墨线上：亮色页面上黄色对白底的明度差很小，靠这条线托住 */
.ef-tab-list--wedge {
  border-bottom: 2px solid var(--ef-ink);
}

@media (forced-colors: active) {
  /* 系统会换掉底色；滑动块改用系统的“选中”色 */
  .ef-tab-list--capsule::after {
    background: Highlight;
  }

  .ef-tab-list--capsule[data-indicator="on"] :deep(.ef-tab[data-selected]) {
    border-color: transparent;
    background: transparent;
  }

  .ef-tab-list--wedge {
    border-color: ButtonText;
  }
}
</style>
