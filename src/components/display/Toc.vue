<script lang="ts">
import type { HTMLAttributes, InjectionKey, Ref, VNodeChild } from "vue";

export type TocLevel = 1 | 2 | 3;

/** 小标可以是纯文本，也可以是一段节点 */
export type TocTitle = VNodeChild;

/* 组件自己的 props；原生 <nav> 属性只进类型，继续经 $attrs 落到根节点。 */
type TocOwnProps = {
  /** 列表上面的一行小标。有它时目录以它命名。 */
  title?: TocTitle;
  /**
   * 视口上沿往下让多少像素才算“到了”。页面有吸顶页头时传页头的高度，
   * 并给各节标题加同样大小的 scroll-mt。
   */
  offset?: number;
  /**
   * 内容在哪个滚动容器里。不传就是整个页面。
   * 原生自定义元素只能把属性写成字符串，所以也接受容器 id。
   */
  target?: HTMLElement | string | null;
  /** 目录的读屏名称；缺省时用标题或“本页目录”。 */
  "aria-label"?: string;
};

/*
 * 公开类型：根节点是 <nav>，id、role、class、data-*、aria-*、事件等原生属性都能传。
 * 原生属性由 attrs 接管，不生成运行时 props。
 */
export interface TocProps
  extends TocOwnProps,
    /* @vue-ignore */ Omit<HTMLAttributes, keyof TocOwnProps> {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}

export type TocContext = {
  active: Readonly<Ref<string | null>>;
  pick: (section: string) => void;
  notify: () => void;
};

export const tocContextKey: InjectionKey<TocContext> = Symbol("ef-toc");
</script>

<script setup lang="ts">
/*
 * 页内目录：这一页有哪几节、现在看到了哪一节。里面放 TocItem。
 *
 *   <div ref="scroller" class="h-72 overflow-auto">
 *     <section id="bulletin">…</section>
 *     <section id="fieldwork">…</section>
 *   </div>
 *   <Toc title="// 本页" :target="scroller" @active-change="onActive">
 *     <TocItem href="#bulletin">最新情报</TocItem>
 *     <TocItem href="#fieldwork" level="2">日常作业</TocItem>
 *   </Toc>
 *
 * 当前项由 IntersectionObserver 盯着各节的顶边，滚到底时取最后一节；
 * 点一项仍然是点一个锚点链接，地址、后退、scroll-mt 都是浏览器原生的那一套。
 * 这里只让这一次跳转滚得平滑（系统开了“减少动态效果”时照旧直接跳）。
 * 组件的模板 ref 上另外露出根元素：const toc = ref(); toc.value.root 就是 <nav>。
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

const props = withDefaults(defineProps<TocProps>(), {
  offset: 0,
  target: null,
});

const emit = defineEmits<{
  "active-change": [section: string | null];
}>();

/** 点了一项之后，多久没有滚动事件算这一次滚动停下了 */
const SETTLE_MS = 150;

const navRef = ref<HTMLElement | null>(null);
const listRef = ref<HTMLUListElement | null>(null);
const titleId = useId();

/* 属性可能以字符串到达（原生自定义元素只能写属性）：先换成数值，避免被拼成 "801" */
const offsetPx = computed(() => {
  const value = Number(props.offset);
  return Number.isFinite(value) ? value : 0;
});

/*
 * target 既可以是元素，也可以是容器 id：原生页面只能写 target="scroller"，
 * 属性到不了对象，这里按 id 找回来；找不到就当整页滚动。
 * 每次现取而不是缓存：容器和目录可能分两次挂载，读的时候看到的就是最新的。
 */
function containerNow(): HTMLElement | null {
  const target = props.target;
  if (!target) return null;
  if (typeof target === "string") return document.getElementById(target);
  return target instanceof HTMLElement ? target : null;
}

/* Vue 的模板 ref 拿到的是组件实例：把根节点单独露出来。 */
defineExpose({ root: navRef });

const spied = ref<string | null>(null);
const pinned = ref<string | null>(null);
// 点了谁，谁就先亮着；等这一次滚动停下、用户再滚时才让回给监听结果
const active = computed(() => pinned.value ?? spied.value);

// 目录的项数变了（内容是后来才到的）要重新接监听、重新算一次
const version = ref(0);

function notify() {
  version.value += 1;
}

provide(tocContextKey, { active, pick, notify });

/* --- 当前小节 ------------------------------------------------------ */

/** 滚到底时是最后一节：最后一节往往很短，顶边永远到不了上沿。 */
function read(): string | null {
  const nav = navRef.value;
  if (!nav) return null;

  const container = containerNow();
  const top = container ? container.getBoundingClientRect().top : 0;
  let activeId: string | null = null;
  let lastId: string | null = null;

  for (const link of nav.querySelectorAll<HTMLElement>("[data-toc-section]")) {
    const id = link.dataset.tocSection;
    if (!id) continue;
    const section = document.getElementById(id);
    if (!section) continue;
    lastId = id;
    // 最后一个顶边已经到了上沿的，就是当前节
    if (section.getBoundingClientRect().top - top <= offsetPx.value + 1) {
      activeId = id;
    }
  }

  const box = container ?? document.documentElement;
  const scrolled = container ? container.scrollTop : window.scrollY;
  const room = box.scrollHeight - box.clientHeight;
  if (room > 0 && scrolled >= room - 1) return lastId;
  return activeId;
}

function refresh() {
  const next = read();
  if (next !== spied.value) spied.value = next;
}

let intersection: IntersectionObserver | null = null;
let resizeObserver: ResizeObserver | null = null;
let scrollSource: HTMLElement | Window | null = null;

function teardown() {
  intersection?.disconnect();
  intersection = null;
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (scrollSource) {
    scrollSource.removeEventListener("scroll", refresh);
    scrollSource = null;
  }
  window.removeEventListener("resize", refresh);
}

function setupListeners() {
  teardown();

  const container = containerNow();
  scrollSource = container ?? window;
  scrollSource.addEventListener("scroll", refresh, { passive: true });
  window.addEventListener("resize", refresh);

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(refresh);
    resizeObserver.observe(container ?? document.body);
  }

  // IntersectionObserver：各节顶边越过“上沿 + offset”这条线时重新读一次
  const nav = navRef.value;
  if (typeof IntersectionObserver !== "undefined" && nav) {
    const ids = new Set<string>();
    for (const link of nav.querySelectorAll<HTMLElement>("[data-toc-section]")) {
      if (link.dataset.tocSection) ids.add(link.dataset.tocSection);
    }
    const elements = [...ids]
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    if (elements.length > 0) {
      intersection = new IntersectionObserver(() => refresh(), {
        root: container,
        rootMargin: `-${offsetPx.value}px 0px 0px 0px`,
        threshold: [0, 0.01, 0.25, 0.5, 1],
      });
      for (const element of elements) intersection.observe(element);
    }
  }

  refresh();
  placeIndicator();
}

watch(
  [version, () => props.target, offsetPx],
  () => {
    void nextTick(setupListeners);
  },
  { flush: "post" },
);

/* --- 点击：先钉住当前项，再让这一次滚动平滑 ------------------------ */

/**
 * 给这几个滚动容器写上内联的 scroll-behavior，滚动停下（SETTLE_MS 里没有再滚）
 * 就还原成原来的内联值。返回的函数提前还原。
 */
function smoothOnce(scrollers: readonly HTMLElement[]) {
  const before = scrollers.map((scroller) =>
    scroller.style.getPropertyValue("scroll-behavior"),
  );
  for (const scroller of scrollers) {
    scroller.style.setProperty("scroll-behavior", "smooth");
  }

  // 页面的滚动事件发在 window 上，容器的发在它自己身上
  const sources = scrollers.map((scroller) =>
    scroller === document.documentElement ? window : scroller,
  );
  let timer = window.setTimeout(restore, SETTLE_MS);

  function restore() {
    clearTimeout(timer);
    for (const source of sources) source.removeEventListener("scroll", wait);
    scrollers.forEach((scroller, index) => {
      scroller.style.setProperty("scroll-behavior", before[index]!);
      if (!scroller.getAttribute("style")?.trim()) {
        scroller.removeAttribute("style");
      }
    });
  }

  function wait() {
    clearTimeout(timer);
    timer = window.setTimeout(restore, SETTLE_MS);
  }

  for (const source of sources) {
    source.addEventListener("scroll", wait, { passive: true });
  }
  return restore;
}

const restoreScroll = ref<(() => void) | null>(null);

function pick(section: string) {
  pinned.value = section;
  restoreScroll.value?.();
  restoreScroll.value = null;
  if (!document.getElementById(section)) return;

  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  // 小节在容器里时，页面也可能跟着滚（把它带到眼前）：两处一起
  const container = containerNow();
  restoreScroll.value = smoothOnce(
    container ? [container, document.documentElement] : [document.documentElement],
  );
}

// 点了谁就一直亮到这一次滚动停下；用户之后再滚，才让监听结果接管
watch(pinned, (value, _previous, onCleanup) => {
  if (value === null) return;
  const source: HTMLElement | Window = containerNow() ?? window;
  let settled = false;
  let timer = window.setTimeout(() => {
    settled = true;
  }, SETTLE_MS);

  const onScroll = () => {
    if (settled) {
      pinned.value = null;
      return;
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      settled = true;
    }, SETTLE_MS);
  };

  source.addEventListener("scroll", onScroll, { passive: true });
  onCleanup(() => {
    clearTimeout(timer);
    source.removeEventListener("scroll", onScroll);
  });
});

/* --- 高亮位置：列表上一条会滑动的粗条 ------------------------------ */

let lastIndicatorItem: Element | null = null;

/*
 * 目录自己认定的当前项。不要查 [aria-current]：路由链接组件也会给自己写
 * aria-current="page"，会把粗条抢到不属于 Toc 当前节的那一项上。
 */
function currentItem(root: HTMLElement) {
  return root.querySelector<HTMLElement>(".is-current");
}

function clearIndicator(list: HTMLElement) {
  if (list.dataset.indicator === undefined) return;
  delete list.dataset.indicator;
  list.style.removeProperty("--ef-toc-indicator-y");
  list.style.removeProperty("--ef-toc-indicator-h");
}

function placeIndicator() {
  const list = listRef.value;
  if (!list) return;

  const item = currentItem(list);
  if (!item) {
    list.dataset.indicator = "off";
    lastIndicatorItem = null;
    return;
  }

  const box = list.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) {
    clearIndicator(list);
    lastIndicatorItem = null;
    return;
  }

  const rect = item.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    list.dataset.indicator = "off";
    lastIndicatorItem = null;
    return;
  }

  // 祖先带缩放时矩形是缩放之后的，变量要的是缩放之前的
  const laid = Number.parseFloat(getComputedStyle(list).width);
  const scale = laid > 0 ? box.width / laid : 1;
  const y = (rect.top - box.top) / scale - list.clientTop + list.scrollTop;
  const h = rect.height / scale;
  const yValue = `${Math.round(y * 100) / 100}px`;
  const hValue = `${Math.round(h * 100) / 100}px`;

  const slide =
    list.dataset.indicator === "on" &&
    lastIndicatorItem !== null &&
    lastIndicatorItem !== item;
  lastIndicatorItem = item;

  if (
    list.style.getPropertyValue("--ef-toc-indicator-y") !== yValue ||
    list.style.getPropertyValue("--ef-toc-indicator-h") !== hValue
  ) {
    // 第一次到位、同一项挪了地方或变了大小：直接到，不过渡
    if (!slide) list.dataset.indicatorInstant = "";
    list.style.setProperty("--ef-toc-indicator-y", yValue);
    list.style.setProperty("--ef-toc-indicator-h", hValue);
    if (!slide) {
      // 先让这一步落定再撤标记：不然浏览器看到的仍然是“变了”，照样过渡
      list.getBoundingClientRect();
      delete list.dataset.indicatorInstant;
    }
  }
  list.dataset.indicator = "on";
}

/** 目录自己能滚的时候，当前项保持在看得见的范围里。只动目录自己。 */
function keepActiveVisible() {
  const nav = navRef.value;
  if (!nav || active.value === null) return;
  if (nav.scrollHeight <= nav.clientHeight + 1) return;
  const link = currentItem(nav);
  if (!link) return;
  const box = nav.getBoundingClientRect();
  const rect = link.getBoundingClientRect();
  if (rect.top < box.top) nav.scrollTop -= box.top - rect.top + 8;
  else if (rect.bottom > box.bottom) {
    nav.scrollTop += rect.bottom - box.bottom + 8;
  }
}

let indicatorObserver: ResizeObserver | undefined;
let watchedIndicator: Element[] = [];

function watchIndicator() {
  const list = listRef.value;
  if (!list || typeof ResizeObserver === "undefined") return;
  const next = [list, ...Array.from(list.children)];
  if (
    indicatorObserver &&
    next.length === watchedIndicator.length &&
    next.every((element, index) => element === watchedIndicator[index])
  ) {
    return;
  }
  indicatorObserver?.disconnect();
  indicatorObserver = new ResizeObserver(() => placeIndicator());
  for (const element of next) indicatorObserver.observe(element);
  watchedIndicator = next;
}

// 每一次更新后重新量：纯顺序交换不会挂载/卸载，也不会改尺寸，别的钩子都看不到
onUpdated(() => {
  void nextTick(() => {
    placeIndicator();
    watchIndicator();
  });
});

watch(
  active,
  () => {
    void nextTick(() => {
      placeIndicator();
      keepActiveVisible();
    });
  },
  { flush: "post" },
);

watch(
  version,
  () => {
    void nextTick(() => {
      placeIndicator();
      watchIndicator();
    });
  },
  { flush: "post" },
);

/* --- 对外事件 ------------------------------------------------------ */

const reported = ref<string | null>(null);
watch(
  active,
  (value) => {
    if (reported.value === value) return;
    reported.value = value;
    emit("active-change", value);
  },
  // DOM 提交之后再报：监听器同步读 aria-current 时读到的是这一项
  { flush: "post" },
);

const hasTitle = computed(
  () =>
    props.title !== undefined && props.title !== null && props.title !== false,
);

/* 标题允许直接传节点；用函数组件原样渲染，避免对象被插值成文本 */
const TitleContent = () => props.title;

const ariaLabel = computed(
  () => (props as unknown as { ariaLabel?: string }).ariaLabel,
);

onMounted(() => {
  void nextTick(() => {
    setupListeners();
    watchIndicator();
  });
});

onBeforeUnmount(() => {
  teardown();
  indicatorObserver?.disconnect();
  watchedIndicator = [];
  restoreScroll.value?.();
});
</script>

<template>
  <nav
    ref="navRef"
    class="ef-toc"
    :aria-label="ariaLabel ?? (hasTitle ? undefined : '本页目录')"
    :aria-labelledby="ariaLabel === undefined && hasTitle ? titleId : undefined"
  >
    <p v-if="hasTitle" :id="titleId" class="ef-toc__title">
      <TitleContent />
    </p>

    <!-- 引线：从头贯到尾的一条细线；当前项那一段是压在它上面的粗条 -->
    <ul ref="listRef" class="ef-toc__list">
      <slot />
    </ul>
  </nav>
</template>

<style scoped lang="scss">
.ef-toc {
  line-height: 1.4;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
}

.ef-toc__title {
  margin-block-end: 0.5rem;
  /* 引线与粗条都钉在物理左侧，标题缩进也按左边算，RTL 下不翻面 */
  padding-left: 1rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  font-feature-settings: "tnum" 1;
  color: var(--ef-ink-secondary);
}

.ef-toc__list {
  position: relative;
  isolation: isolate;

  /* 和粗条同一层：先画引线，粗条压着它；两样都在各项之下 */
  &::before {
    content: "";
    position: absolute;
    inset-block: 0;
    left: 0;
    z-index: -1;
    inline-size: 1px;
    background: var(--ef-line);
  }

  /* 3px 宽，比当前项上下各短 4px；长度跟着那一项的高度走 */
  &::after {
    content: "";
    position: absolute;
    top: 0.25rem;
    left: 0;
    z-index: -1;
    display: none;
    inline-size: 3px;
    block-size: calc(var(--ef-toc-indicator-h, 0px) - 0.5rem);
    background: var(--ef-ink);
    opacity: 0;
    pointer-events: none;
    translate: 0 var(--ef-toc-indicator-y, 0px);
    transition:
      translate var(--ef-duration-fast) var(--ef-ease-standard),
      width var(--ef-duration-fast) var(--ef-ease-standard),
      height var(--ef-duration-fast) var(--ef-ease-standard),
      opacity var(--ef-duration-fast) var(--ef-ease-standard);
  }

  &[data-indicator]::after {
    display: block;
  }

  &[data-indicator="on"]::after {
    opacity: 1;
  }

  /* 没有当前项时只淡出：下一次亮起来是原地出现，不是从上一个位置滑来 */
  &[data-indicator="off"]::after {
    transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
  }

  /* 第一次到位时不要从上一个位置滑过来 */
  &[data-indicator-instant]::after {
    transition: none;
  }
}

@media (forced-colors: active) {
  .ef-toc__list::after {
    background: Highlight;
  }
}
</style>
