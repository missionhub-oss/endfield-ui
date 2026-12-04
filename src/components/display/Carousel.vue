<script lang="ts">
/*
 * Carousel 的公开类型与子组件上下文。
 * 子组件 CarouselSlide 从这里拿到自己在轨道里的序号、总数和“是不是当前这张”。
 */
import type { InjectionKey, Ref, VNode } from "vue";

export type CarouselRatio = "16/9" | "4/3" | "1/1" | "3/4" | "21/9";

export type CarouselProps = {
  /** 这组媒体是什么，比如“玩法介绍”。 */
  "aria-label": string;
  /** 现在是第几张，从 0 起。传了就是受控。 */
  index?: number;
  /** 非受控时的起始下标。 */
  defaultIndex?: number;
  /** 到头之后绕回另一头。默认到头时翻页钮禁用。 */
  loop?: boolean;
  /** 媒体的宽高比，默认 16/9。 */
  ratio?: CarouselRatio;
  /** 计数旁边再加一排进度短横。 */
  indicator?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  /** 自动翻页。默认关闭；开启后计数行会出现暂停钮，系统开了“减少动态效果”时停用。 */
  autoplay?: boolean;
  /** 自动翻页间隔，毫秒。低于 1000 按 1000 算。 */
  autoplayInterval?: number;
};

/** 子组件登记给父组件的一份元数据；标题与说明由 Carousel 画在媒体下方。 */
export type CarouselSlideRecord = {
  id: number;
  element: HTMLElement | null;
  title: () => string | undefined;
  description: () => string | undefined;
  titleSlot?: () => VNode[];
  descriptionSlot?: () => VNode[];
};

export type CarouselContext = {
  activeIndex: Readonly<Ref<number>>;
  slides: Readonly<Ref<CarouselSlideRecord[]>>;
  /** 本帧插槽里的幻灯片总数；子组件首帧（含 SSR）就能读到，不用等挂载登记。 */
  renderedCount?: () => number;
  register: (record: CarouselSlideRecord) => void;
  unregister: (id: number) => void;
};

export const carouselContextKey: InjectionKey<CarouselContext> =
  Symbol("ef-carousel");
</script>

<script setup lang="ts">
/*
 * 媒体轮播：一次看一张的大幅媒体，前后翻。
 *
 * 用法：
 *   <Carousel aria-label="玩法介绍" indicator loop>
 *     <CarouselSlide title="线路测绘" description="沿着管廊布设信标。">
 *       <img src="..." alt="" />
 *     </CarouselSlide>
 *   </Carousel>
 *
 *   <Carousel v-model:index="current" aria-label="截图" :autoplay="true" />
 *
 * 轨道是原生横向滚动 + scroll-snap，触屏滑动和惯性都交给浏览器；
 * 下标与滚动位置互相同步：按钮改下标，轨道滚过去；用户滑完停稳，由位置反推下标。
 *
 * 幻灯片列表在渲染时直接从默认插槽的 vnode 里取，计数、标题和说明不等子组件挂载；
 * keyed 纯重排之后，说明区也按新的顺序显示。
 */
import {
  Comment,
  Fragment,
  Text,
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  useSlots,
  watch,
  type PropType,
} from "vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { useControllableState } from "../../composables/useControllableState";
import IconButton from "../action/IconButton.vue";
import DashIndicator from "../navigation/DashIndicator.vue";

const props = withDefaults(defineProps<CarouselProps>(), {
  defaultIndex: 0,
  loop: false,
  ratio: "16/9",
  indicator: false,
  previousLabel: "上一张",
  nextLabel: "下一张",
  autoplay: false,
  autoplayInterval: 5000,
});

const emit = defineEmits<{
  "update:index": [index: number];
}>();

const [rawIndex, setIndex] = useControllableState<number>({
  value: () => props.index,
  defaultValue: props.defaultIndex,
  onChange: (next) => emit("update:index", next),
});

/* --- 从插槽 vnode 里认幻灯片 ---------------------------------------- */

const slots = useSlots();
/* 本帧的幻灯片，按轨道顺序；计数和说明区都读它 */
let slideVNodes: VNode[] = [];
let mounted = false;
let countChanged = false;

/* 空白文本、注释和 v-if/v-for 产生的 Fragment 都不是一张，先拆平 */
function flattenSlides(nodes: VNode[]): VNode[] {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment || node.type === Text) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      result.push(...flattenSlides(node.children as VNode[]));
      continue;
    }
    result.push(node);
  }
  return result;
}

/**
 * 在渲染函数里取插槽，才能让插槽内容的响应式依赖被正确收集。
 * 插槽只取这一遍，返回的 vnode 原样交给轨道渲染，组件身份和 key 都不丢。
 */
function renderSlides(): VNode[] {
  const next = flattenSlides(slots.default?.() ?? []);
  if (mounted && next.length !== slideVNodes.length) countChanged = true;
  slideVNodes = next;
  return next;
}

function slideCount(): number {
  return slideVNodes.length;
}

function lastIndex(): number {
  return Math.max(0, slideCount() - 1);
}

function clampIndex(next: number): number {
  return Math.min(Math.max(next, 0), lastIndex());
}

function currentIndex(): number {
  // 父级每次渲染都重新夹紧：本帧的 slideVNodes 刚换过，不能读缓存
  return clampIndex(rawIndex.value);
}

/* --- 登记表：给外部 inject 的消费者留一份 DOM 顺序的记录 ------------ */

const slides = ref<CarouselSlideRecord[]>([]);

function orderSlides() {
  const track = trackRef.value;
  if (!track || slides.value.length === 0) return;
  const order = new Map<Element, number>();
  Array.from(track.children).forEach((element, position) => {
    order.set(element, position);
  });
  const sorted = [...slides.value].sort((a, b) => {
    const ai = a.element ? (order.get(a.element) ?? 0) : 0;
    const bi = b.element ? (order.get(b.element) ?? 0) : 0;
    return ai - bi;
  });
  // 顺序没变就不写回，免得每次更新都把子组件再刷一遍
  if (sorted.some((record, at) => record !== slides.value[at])) {
    slides.value = sorted;
  }
}

function register(record: CarouselSlideRecord) {
  slides.value.push(record);
  // 条件命名槽位变化会 unregister/register 一次；已在 DOM 里的记录立刻按实际位置归位，
  // 不让 position 在下一次 orderSlides 之前短暂落到末位
  if (record.element) orderSlides();
  // DOM 里的顺序可能和 setup 登记顺序不同（比如 v-for 换了 key），下一拍对齐
  void nextTick(orderSlides);
}

function unregister(id: number) {
  slides.value = slides.value.filter((item) => item.id !== id);
}

/* 给子组件的是夹紧后的下标；登记表增删时同一拍就重算 */
const activeIndex = computed(() => {
  // 依赖登记表的长度：删张时 unregister 先触发剩余幻灯片重渲染，
  // 在这一拍就重算，不会让当前张在同一次 flush 里短暂变成 inert
  void slides.value.length;
  return clampIndex(rawIndex.value);
});

provide(carouselContextKey, {
  activeIndex,
  slides,
  renderedCount: slideCount,
  register,
  unregister,
});

/* --- 下标与轨道位置互相跟 ------------------------------------------ */

const trackRef = ref<HTMLDivElement | null>(null);
let settleTimer: ReturnType<typeof setTimeout> | undefined;
let placed = false;

function scrollBehavior(): ScrollBehavior {
  return reducedMotion.value ? "auto" : "smooth";
}

function syncTrack(next: number) {
  const first = !placed;
  placed = true;
  const track = trackRef.value;
  if (!track || track.clientWidth === 0) return;
  // 用户自己滑到的位置不必再滚；刚挂上的那一次直接到位，不从第一张一路滑过去
  if (Math.round(track.scrollLeft / track.clientWidth) === next) return;
  track.scrollTo({
    left: next * track.clientWidth,
    behavior: first ? "instant" : scrollBehavior(),
  });
}

watch(rawIndex, (next) => syncTrack(clampIndex(next)));

/* 参考的 useControllableState：值没变就不通知父组件，边界键和滚动停稳不重复发 */
function setCurrentIndex(next: number) {
  if (next === rawIndex.value) return;
  setIndex(next);
}

function onScroll() {
  clearTimeout(settleTimer);
  // 滚动停稳之后才算换了张；翻页钮触发的滚动会路过中间几张，途中不能改下标
  settleTimer = setTimeout(() => {
    const track = trackRef.value;
    if (!track || track.clientWidth === 0) return;
    const stopped = Math.round(track.scrollLeft / track.clientWidth);
    setCurrentIndex(clampIndex(stopped));
  }, 120);
}

/* --- 翻页 ---------------------------------------------------------- */

function go(next: number) {
  const total = slideCount();
  if (total === 0) return;
  const target = props.loop
    ? ((next % total) + total) % total
    : clampIndex(next);
  setCurrentIndex(target);

  // 到头后刚按的按钮马上要禁用：把焦点交给轨道，键盘还能用方向键翻回去
  if (
    !props.loop &&
    (target === 0 || target === total - 1) &&
    document.activeElement instanceof HTMLButtonElement &&
    trackRef.value?.parentElement?.contains(document.activeElement)
  ) {
    trackRef.value.focus({ preventScroll: true });
  }
}

function onKeydown(event: KeyboardEvent) {
  const next = (
    {
      ArrowLeft: currentIndex() - 1,
      ArrowRight: currentIndex() + 1,
      Home: 0,
      End: lastIndex(),
    } as Record<string, number | undefined>
  )[event.key];
  if (next === undefined) return;
  event.preventDefault();
  go(next);
}

/* 只管焦点就在轨道上的时候；幻灯片里的视频进度条自己要用方向键 */
function onTrackKeydown(event: KeyboardEvent) {
  if (event.target === event.currentTarget) onKeydown(event);
}

/* --- 自动播放 ------------------------------------------------------ */

const motionQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
const reducedMotion = ref(motionQuery?.matches ?? false);
const hovering = ref(false);
const focusing = ref(false);
const pageHidden = ref(
  typeof document !== "undefined" ? document.hidden : false,
);
/* 用户按了暂停钮；和悬停/聚焦造成的临时暂停分开记 */
const userPaused = ref(false);
const paused = computed(
  () =>
    userPaused.value ||
    hovering.value ||
    focusing.value ||
    pageHidden.value ||
    reducedMotion.value,
);

let autoplayTimer: ReturnType<typeof setTimeout> | undefined;

function stopAutoplay() {
  clearTimeout(autoplayTimer);
  autoplayTimer = undefined;
}

function scheduleAutoplay() {
  stopAutoplay();
  if (!props.autoplay || paused.value || slideCount() < 2) return;
  autoplayTimer = setTimeout(advance, Math.max(1000, props.autoplayInterval));
}

function advance() {
  if (!props.autoplay || paused.value || slideCount() < 2) return;
  const next = currentIndex() + 1;
  // 不循环时停在最后一张；循环时回到第一张
  if (next > lastIndex()) {
    if (!props.loop) return;
    go(0);
    return;
  }
  go(next);
}

/* 自动播放必须有一个看得见、按得着的暂停入口，不能只靠悬停 */
function toggleAutoplay() {
  userPaused.value = !userPaused.value;
}

watch(
  [
    () => props.autoplay,
    () => props.autoplayInterval,
    () => slides.value.length,
    activeIndex,
    paused,
  ],
  scheduleAutoplay,
  { flush: "post" },
);

watch(
  () => props.autoplay,
  (on) => {
    // 关掉自动播放就把“用户暂停”清掉，下次打开从播放状态开始
    if (!on) userPaused.value = false;
  },
);

function onMotionChange() {
  reducedMotion.value = motionQuery?.matches ?? false;
}

function onVisibilityChange() {
  pageHidden.value = document.hidden;
}

function onFocusOut(event: FocusEvent) {
  const root = event.currentTarget as HTMLElement | null;
  const next = event.relatedTarget as Node | null;
  if (!root || !next || !root.contains(next)) focusing.value = false;
}

/* --- 标题与说明：从当前这一张的 vnode 上读 ------------------------- */

function slotFunctions(vnode: VNode | undefined): Record<string, unknown> {
  const children = vnode?.children;
  if (!children || typeof children !== "object" || Array.isArray(children)) {
    return {};
  }
  return children as Record<string, unknown>;
}

function slotRenderer(
  vnode: VNode | undefined,
  name: string,
): (() => VNode[]) | undefined {
  const slot = slotFunctions(vnode)[name];
  return typeof slot === "function" ? () => (slot as () => VNode[])() : undefined;
}

function currentVNode(): VNode | undefined {
  return slideVNodes[currentIndex()];
}

function textProp(vnode: VNode | undefined, name: string): string | undefined {
  const value = vnode?.props?.[name];
  if (value === undefined || value === null || value === "") return undefined;
  return String(value);
}

function titleText(): string | undefined {
  return textProp(currentVNode(), "title");
}

function descriptionText(): string | undefined {
  return textProp(currentVNode(), "description");
}

function titleSlot(): (() => VNode[]) | undefined {
  return slotRenderer(currentVNode(), "title");
}

function descriptionSlot(): (() => VNode[]) | undefined {
  return slotRenderer(currentVNode(), "description");
}

function hasTitle(): boolean {
  return titleSlot() !== undefined || titleText() !== undefined;
}

function hasDescription(): boolean {
  return descriptionSlot() !== undefined || descriptionText() !== undefined;
}

/* 把拼出来的槽位渲染出来；槽位是函数，不能直接当文本插进去 */
const SlotContent = defineComponent({
  name: "EfCarouselSlotContent",
  props: {
    render: {
      type: Function as PropType<(() => VNode[]) | undefined>,
      default: undefined,
    },
  },
  setup(slotProps) {
    return () => slotProps.render?.() ?? null;
  },
});

/* 把插槽 vnode 原样放进轨道；这里只占位置，不额外包一层 DOM */
const CarouselNodes = defineComponent({
  name: "EfCarouselNodes",
  props: {
    nodes: { type: Array as PropType<VNode[]>, required: true },
  },
  setup(track) {
    return () => track.nodes;
  },
});

// Vue 运行时把带连字符的 prop 归一成 ariaLabel；类型里仍保留设计规范的写法
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);
function place(): string {
  return `第 ${currentIndex() + 1} 张，共 ${slideCount()} 张`;
}

/* --- 生命周期 ------------------------------------------------------ */

let resizeObserver: ResizeObserver | undefined;

onMounted(() => {
  mounted = true;
  countChanged = false;
  motionQuery?.addEventListener("change", onMotionChange);
  document.addEventListener("visibilitychange", onVisibilityChange);

  // 初始下标可能不是 0：挂上后直接对到那一张
  void nextTick(() => syncTrack(currentIndex()));

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      const track = trackRef.value;
      if (!track) return;
      // 轨道位置是像素，宽度一变就会错开；重新对到当前这一张，不要动画
      track.scrollTo({
        left: currentIndex() * track.clientWidth,
        behavior: "instant",
      });
    });
    if (trackRef.value) resizeObserver.observe(trackRef.value);
  }

  scheduleAutoplay();
});

onUpdated(() => {
  orderSlides();
  // 数量变了：夹紧后的下标可能跟着变，也要重新对轨道
  // 只重排不改变每张的宽度，滚动位置不用动
  if (countChanged) {
    countChanged = false;
    syncTrack(currentIndex());
  }
});

onBeforeUnmount(() => {
  motionQuery?.removeEventListener("change", onMotionChange);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  resizeObserver?.disconnect();
  stopAutoplay();
  clearTimeout(settleTimer);
});
</script>

<template>
  <section
    class="ef-carousel"
    role="group"
    aria-roledescription="轮播"
    :aria-label="ariaLabel"
    :data-ratio="ratio"
  >
    <!-- 悬停/聚焦暂停只管媒体和媒体上的控件；暂停钮本身在说明区，不能被自己暂停 -->
    <div
      class="ef-carousel__media"
      @pointerenter="hovering = true"
      @pointerleave="hovering = false"
      @focusin="focusing = true"
      @focusout="onFocusOut"
    >
      <div
        ref="trackRef"
        class="ef-carousel__track"
        tabindex="0"
        @scroll.passive="onScroll"
        @keydown="onTrackKeydown"
      >
        <CarouselNodes :nodes="renderSlides()" />
      </div>

      <!-- 压在媒体左下角的一对圆钮；放在轨道外面，轨道滚的时候不跟着走 -->
      <div class="ef-carousel__controls" @keydown="onKeydown">
        <IconButton
          variant="floating"
          :aria-label="previousLabel"
          :disabled="!loop && currentIndex() <= 0"
          @click="go(currentIndex() - 1)"
        >
          <ChevronLeft />
          <!-- 地基 IconButton 目前不落 aria-label：补一段隐藏文字，读屏名称不变 -->
          <span class="ef-carousel__sr-only">{{ previousLabel }}</span>
        </IconButton>
        <IconButton
          variant="floating"
          :aria-label="nextLabel"
          :disabled="!loop && currentIndex() >= lastIndex()"
          @click="go(currentIndex() + 1)"
        >
          <ChevronRight />
          <span class="ef-carousel__sr-only">{{ nextLabel }}</span>
        </IconButton>
      </div>
    </div>

    <div class="ef-carousel__caption">
      <!-- 看得见的计数和短横只给眼睛：同样的话下面的说明区会播报 -->
      <div class="ef-carousel__meta">
        <div class="ef-carousel__meta-text" aria-hidden="true">
          <span class="ef-carousel__count">{{ currentIndex() + 1 }} / {{ slideCount() }}</span>
          <DashIndicator
            v-if="indicator"
            :count="slideCount()"
            :index="currentIndex()"
          />
        </div>
        <!-- 自动播放不是参考的能力；开了就必须有看得见的暂停入口 -->
        <button
          v-if="autoplay && !reducedMotion && slideCount() > 1"
          type="button"
          class="ef-carousel__autoplay"
          :aria-label="userPaused ? '继续自动翻页' : '暂停自动翻页'"
          @click="toggleAutoplay"
        >{{ userPaused ? "继续" : "暂停" }}</button>
      </div>

      <div class="ef-carousel__live" aria-live="polite">
        <span class="ef-carousel__sr-only">{{ place() }}</span>
        <p v-if="hasTitle()" class="ef-carousel__title">
          <SlotContent v-if="titleSlot()" :render="titleSlot()" />
          <template v-else>{{ titleText() }}</template>
        </p>
        <p v-if="hasDescription()" class="ef-carousel__description">
          <SlotContent
            v-if="descriptionSlot()"
            :render="descriptionSlot()"
          />
          <template v-else>{{ descriptionText() }}</template>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-carousel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: var(--ef-ink);
}

.ef-carousel__media {
  position: relative;
  isolation: isolate;
}

.ef-carousel__track {
  display: flex;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  background: var(--ef-surface-muted);
  scrollbar-width: none;
  @include focus-ring;

  &::-webkit-scrollbar {
    display: none;
  }
}

/* 设计规范的五个比例：轨道由宽高比定高，幻灯片铺满轨道 */
.ef-carousel[data-ratio="16/9"] .ef-carousel__track { aspect-ratio: 16 / 9; }
.ef-carousel[data-ratio="4/3"] .ef-carousel__track { aspect-ratio: 4 / 3; }
.ef-carousel[data-ratio="1/1"] .ef-carousel__track { aspect-ratio: 1 / 1; }
.ef-carousel[data-ratio="3/4"] .ef-carousel__track { aspect-ratio: 3 / 4; }
.ef-carousel[data-ratio="21/9"] .ef-carousel__track { aspect-ratio: 21 / 9; }

.ef-carousel__controls {
  position: absolute;
  bottom: 0.75rem;
  left: 0.75rem;
  z-index: 1;
  display: flex;
  gap: 0.5rem;
}

.ef-carousel__caption {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-carousel__meta {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.ef-carousel__meta-text {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.ef-carousel__count {
  line-height: 1.25;
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  white-space: nowrap;
  color: var(--ef-ink-secondary);
  @include tabular;
}

/* 自动播放的暂停/继续：只在开启时出现，排在计数这一行右端 */
.ef-carousel__autoplay {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  /* 12px 字 × 1.25 只有 15px 高；补到 24×24 的触控目标 */
  min-inline-size: 1.5rem;
  min-block-size: 1.5rem;
  padding-inline: 0.25rem;
  margin-inline-start: auto;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  letter-spacing: 0.05em;
  color: var(--ef-ink-secondary);
  text-decoration: underline;
  text-underline-offset: 0.25rem;
  @include focus-ring;

  &:hover {
    color: var(--ef-ink);
  }
}

.ef-carousel__live {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-carousel__title {
  font-size: var(--ef-text-lg);
  line-height: 1.2;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.ef-carousel__description {
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

.ef-carousel__sr-only {
  @include sr-only;
}
</style>
