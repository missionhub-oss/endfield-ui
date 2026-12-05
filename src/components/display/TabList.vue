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
 * 键盘由本组件接管：整栏只占一个 Tab 停靠点，方向键在页签之间移动并直接切换，
 * Home / End 到首尾，禁用的页签会被跳过。写在 <TabList> 或单个 <Tab> 上的
 * @keydown 先收到事件，preventDefault 后不再切换。
 * 公开的 ref 契约是组件实例上的 .el（tablist 根元素）：Vue 的组件 ref 天然是实例，
 * 拿不到参考仓库那种"ref 直接等于 DOM"的形态。字符串 ref 和函数 ref 都由 Vue 正常处理，
 * 需要滚动或聚焦时读 .el，不要再去找 $el。
 * 胶囊变体另外测量选中项的位置，把底画在页签栏的 ::after 上，换页签时滑过去。
 */
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
  type HTMLAttributes,
} from "vue";
import { useTabsContext } from "./Tabs.vue";

/* 参考的 TabList 接受 div 的全部属性；运行时仍全部作为 attrs 落到 tablist 上 */
interface TabListProps extends /* @vue-ignore */ HTMLAttributes {}
defineProps<TabListProps>();

/* attrs 手动绑到根 div 上：使用方的监听器先跑，class/style 照常合并 */
defineOptions({ inheritAttrs: false });

const { value, variant } = useTabsContext("TabList");

/* 模板 ref 就在 tablist 根元素上；对外只通过实例的 .el 读取，见文件头 */
const listRoot = ref<HTMLDivElement | null>(null);
defineExpose({ el: listRoot });

const lastItem = ref<Element | null>(null);
let observer: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;
let watchedChildren: Element[] = [];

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
  const node = listRoot.value;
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
  const state = node.dataset.indicator;
  const firstPlacement = state === undefined;
  const slide =
    state === "on" && lastItem.value !== null && lastItem.value !== item;
  lastItem.value = item;

  const changed = INDICATOR_VARS.some(
    (name, index) => node.style.getPropertyValue(name) !== values[index],
  );
  if (changed) {
    if (!slide) node.dataset.indicatorInstant = "";
    INDICATOR_VARS.forEach((name, index) =>
      node.style.setProperty(name, values[index]!),
    );
  }

  if (firstPlacement) {
    /*
     * 第一次挂载、从隐藏恢复：位置直接到位，透明度也不播淡入。
     * 参考在布局阶段就标好 data-indicator，第一帧已经是实心胶囊；
     * 先把 on 和 instant 一起落下，量一次布局后再打开过渡。
     */
    node.dataset.indicatorInstant = "";
    node.dataset.indicator = "on";
    node.getBoundingClientRect();
    delete node.dataset.indicatorInstant;
    return;
  }

  if (!slide && changed) {
    /* 同一项挪了地方或改了大小：几何直接到，不过渡 */
    node.getBoundingClientRect();
    delete node.dataset.indicatorInstant;
  }
  /* 从 off 到 on 只留透明度过渡：原地淡入，不从旧位置滑来 */
  node.dataset.indicator = "on";
}

function syncObservedChildren(node: HTMLElement) {
  if (!observer) return;
  const next: Element[] = [node, ...Array.from(node.children)];
  if (
    next.length === watchedChildren.length &&
    next.every((element, index) => element === watchedChildren[index])
  ) {
    return;
  }
  observer.disconnect();
  for (const element of next) observer.observe(element);
  watchedChildren = next;
}

function startObservers(node: HTMLElement) {
  if (typeof ResizeObserver === "undefined") return;
  observer = new ResizeObserver(() => placeIndicator());
  watchedChildren = [];
  syncObservedChildren(node);
}

/* 子项增删不一定会改变栏宽：盯 childList，插在前面也能立刻重新量 */
function startMutationObserver(node: HTMLElement) {
  if (typeof MutationObserver === "undefined") return;
  mutationObserver?.disconnect();
  mutationObserver = new MutationObserver(() => {
    placeIndicator();
    syncObservedChildren(node);
  });
  mutationObserver.observe(node, { childList: true });
}

/* 使用方和单个页签的 @keydown 已经按冒泡先跑，preventDefault 后这里不再切换 */
function handleListKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;

  const node = listRoot.value;
  if (!node) return;

  const tabs = Array.from(
    node.querySelectorAll<HTMLElement>('[role="tab"]:not(:disabled)'),
  );
  const index = tabs.indexOf(document.activeElement as HTMLElement);
  if (index === -1) return;

  let next: number;
  switch (event.key) {
    case "ArrowRight":
      next = (index + 1) % tabs.length;
      break;
    case "ArrowLeft":
      next = (index - 1 + tabs.length) % tabs.length;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = tabs.length - 1;
      break;
    default:
      return;
  }

  /*
   * 先取消浏览器默认滚动，再把焦点移到下一项，最后补一次 click。选中只发生在
   * click 里，和指针、Enter / Space 是同一条路径，Tab 上的 @click.prevent 仍可取消。
   */
  event.preventDefault();
  const target = tabs[next];
  target?.focus();
  target?.click();
}

/* 减少动态效果：全局样式已经把时长压到 0，这里不需要另写分支 */

watch([value, variant], async () => {
  await nextTick();
  placeIndicator();
});

onMounted(async () => {
  const node = listRoot.value;
  if (node) {
    startObservers(node);
    startMutationObserver(node);
  }

  placeIndicator();

  await nextTick();
  placeIndicator();
  const mounted = listRoot.value;
  if (mounted) syncObservedChildren(mounted);
});

onUpdated(() => {
  const node = listRoot.value;
  if (!node) return;
  placeIndicator();
  syncObservedChildren(node);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  mutationObserver?.disconnect();
  mutationObserver = null;
  watchedChildren = [];
});
</script>

<template>
  <!--
    普通 div 就是 tablist；外部 ref 落在组件实例上，再通过 defineExpose 的 el
    拿到这个节点。$attrs 在前，使用方写在 TabList 上的 @keydown 先于这里执行。
  -->
  <div
    ref="listRoot"
    v-bind="$attrs"
    role="tablist"
    aria-orientation="horizontal"
    :class="['ef-tab-list', `ef-tab-list--${variant}`]"
    :data-variant="variant"
    @keydown="handleListKeydown"
  >
    <slot />
  </div>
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

/*
 * 胶囊自己不需要定位：墨底由栏上的伪元素画，文字层自己 relative。
 * Tab 的基础规则为 block 的竖线和 wedge 的斜切底留了 relative，
 * 这里在胶囊栏里还原成 static，和参考的 capsuleBase 一致，
 * 也少一层只有胶囊才有的、依赖定位的层叠上下文。
 */
.ef-tab-list--capsule :deep(.ef-tab--capsule) {
  position: static;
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

/* 第一次定位不做过渡，避免从 0 滑到当前位置；也压掉首次出现的淡入 */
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

  /* 这条线属于页面，不属于按钮：跟随 UA 对普通边框的映射，用 CanvasText，不用按钮字色 */
  .ef-tab-list--wedge {
    border-color: CanvasText;
  }
}
</style>
