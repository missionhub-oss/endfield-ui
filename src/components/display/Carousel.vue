<script lang="ts">
/*
 * Carousel 的公开类型与子组件上下文。
 * 子组件 CarouselSlide 从这里拿到自己在轨道里的序号、总数和“是不是当前这张”。
 */
import type {
  HTMLAttributes,
  InjectionKey,
  Ref,
  VNode,
  VNodeChild,
} from "vue";

export type CarouselRatio = "16/9" | "4/3" | "1/1" | "3/4" | "21/9";

/* 组件自己的 props；运行时只声明这些，其余原生 section 属性继续走 attrs 透传。 */
type CarouselOwnProps = {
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
};

/*
 * 公开类型：连同原生 <section> 的属性一起接受，id / class / style / data-* / 事件都有补全。
 * aria-label 是组件自己的必填名称；onChange 和 update:index 容易混淆，从原生事件里去掉。
 */
export type CarouselProps = CarouselOwnProps &
  Omit<HTMLAttributes, "aria-label" | "onChange"> & {
    /** 原生 data-* 属性。 */
    [key: `data-${string}`]: unknown;
  };

/** 子组件登记给父组件的一份元数据；标题与说明由 Carousel 从插槽 vnode 上直接读。 */
export type CarouselSlideRecord = {
  id: number;
  element: HTMLElement | null;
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
 *   <Carousel v-model:index="current" aria-label="截图" />
 *
 * 参考明确不自动播放：读屏会被定时翻页反复打断，所以这里也不提供。
 * 需要自动前进时，由使用方在外层用定时器改 v-model:index。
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
import { useReducedMotion } from "../../composables/useReducedMotion";
import { useHostCarouselSlides } from "../../web-carousel-bridge";
import IconButton from "../action/IconButton.vue";
import DashIndicator from "../navigation/DashIndicator.vue";

const props = withDefaults(defineProps<CarouselOwnProps>(), {
  defaultIndex: 0,
  loop: false,
  ratio: "16/9",
  indicator: false,
  previousLabel: "上一张",
  nextLabel: "下一张",
});

defineOptions({ inheritAttrs: false });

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

/* 原生入口的幻灯片：宿主 _slots 里的 ef-carousel-slide 元素（无 vnode 可读） */
const hostSlides = useHostCarouselSlides();
const isCustomElement = computed(() => hostSlides.value !== null);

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
 * 原生入口没有 vnode：返回空数组，轨道由 DOM 桥分支渲染。
 */
function renderSlides(): VNode[] {
  const next = isCustomElement.value
    ? []
    : flattenSlides(slots.default?.() ?? []);
  if (mounted && next.length !== slideVNodes.length) countChanged = true;
  slideVNodes = next;
  return next;
}

function slideCount(): number {
  /* 原生入口数宿主里的元素，Vue 入口数本帧的 vnode */
  return isCustomElement.value
    ? (hostSlides.value?.length ?? 0)
    : slideVNodes.length;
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
  // 已在 DOM 里的记录立刻按实际位置归位，不让 position 掉到末位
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

/* --- 动效 ---------------------------------------------------------- */

/*
 * 只用于滚动：系统开了“减少动态效果”时直接换位，不从中间滑过去。
 * 参考明确不自动播放，所以这里没有定时器，也没有悬停/聚焦暂停那一套。
 */
const reducedMotion = useReducedMotion();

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

/* 标题/说明可能是字符串、数字或 VNode；转成字符串会把节点变成 [object Object] */
function propValue(
  vnode: VNode | undefined,
  name: string,
): VNodeChild | undefined {
  const value = vnode?.props?.[name];
  if (value === undefined || value === null || value === "") return undefined;
  return value as VNodeChild;
}

function titleNode(): VNodeChild | undefined {
  return propValue(currentVNode(), "title");
}

function descriptionNode(): VNodeChild | undefined {
  return propValue(currentVNode(), "description");
}

function titleSlot(): (() => VNode[]) | undefined {
  return slotRenderer(currentVNode(), "title");
}

function descriptionSlot(): (() => VNode[]) | undefined {
  return slotRenderer(currentVNode(), "description");
}

/* 槽位优先，其次才是 title / description 属性；两边都可能是文本或节点。
 * 原生入口没有 vnode：文字直接从宿主桥的元素属性上读。 */
function titleContent(): VNodeChild | undefined {
  if (isCustomElement.value) {
    return hostSlides.value?.[currentIndex()]?.title || undefined;
  }
  return titleSlot()?.() ?? titleNode();
}

function descriptionContent(): VNodeChild | undefined {
  if (isCustomElement.value) {
    return hostSlides.value?.[currentIndex()]?.description || undefined;
  }
  return descriptionSlot()?.() ?? descriptionNode();
}

function hasContent(value: VNodeChild | undefined): boolean {
  if (value === undefined || value === null || value === false || value === "")
    return false;
  return !Array.isArray(value) || value.length > 0;
}

function hasTitle(): boolean {
  return hasContent(titleContent());
}

function hasDescription(): boolean {
  return hasContent(descriptionContent());
}

/*
 * 槽位和属性值都从这里渲染：直接插值会把 VNode 变成 [object Object]。
 * 内容在父级 render 里先算好，再作为 prop 传进来，插槽的响应式依赖仍挂在父级。
 */
const SlotContent = defineComponent({
  name: "EfCarouselSlotContent",
  props: {
    content: {
      type: null as unknown as PropType<VNodeChild | undefined>,
      default: undefined,
    },
  },
  setup(slotProps) {
    return () => slotProps.content ?? null;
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

/*
 * keyed 换位不会重新挂载，DOM 顺序变了但登记表还是旧的；
 * 父级只用一个观察器盯轨道，增删和换位都按实际 DOM 顺序重排。
 * 幻灯片自己不建观察器：n 张幻灯片看同一块区域是 n 份浪费。
 */
let trackObserver: MutationObserver | undefined;

function observeTrack() {
  const track = trackRef.value;
  if (!track) return;
  // 极旧环境没有 MutationObserver；父级 onUpdated 仍会排序，少了这层保险而已
  if (typeof MutationObserver === "undefined") return;
  trackObserver = new MutationObserver(() => orderSlides());
  trackObserver.observe(track, { childList: true });
}

onMounted(() => {
  mounted = true;
  countChanged = false;

  /* 原生入口：宿主桥的元素直接搬进轨道（没有 vnode 可渲染） */
  if (isCustomElement.value) {
    const track = trackRef.value;
    for (const slide of hostSlides.value ?? []) {
      if (track && !track.contains(slide.element)) {
        track.appendChild(slide.element);
      }
    }
  }

  observeTrack();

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
  trackObserver?.disconnect();
  resizeObserver?.disconnect();
  clearTimeout(settleTimer);
});
</script>

<template>
  <section
    v-bind="$attrs"
    class="ef-carousel"
    role="group"
    aria-roledescription="轮播"
    :aria-label="ariaLabel"
    :data-ratio="ratio"
  >
    <!-- 媒体与压在它上面的翻页钮；按钮在轨道外面，轨道滚的时候不跟着走 -->
    <div class="ef-carousel__media">
      <div
        ref="trackRef"
        class="ef-carousel__track"
        tabindex="0"
        @scroll.passive="onScroll"
        @keydown="onTrackKeydown"
      >
        <CarouselNodes :nodes="renderSlides()" />
      </div>

      <!--
        只有图标，可访问名称交给 IconButton 自己的 aria-label；
        再补一段隐藏文字只会让读屏多读一遍。
      -->
      <div class="ef-carousel__controls" @keydown="onKeydown">
        <IconButton
          variant="floating"
          :aria-label="previousLabel"
          :disabled="!loop && currentIndex() <= 0"
          @click="go(currentIndex() - 1)"
        >
          <ChevronLeft />
        </IconButton>
        <IconButton
          variant="floating"
          :aria-label="nextLabel"
          :disabled="!loop && currentIndex() >= lastIndex()"
          @click="go(currentIndex() + 1)"
        >
          <ChevronRight />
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
      </div>

      <div class="ef-carousel__live" aria-live="polite">
        <span class="ef-carousel__sr-only">{{ place() }}</span>
        <p v-if="hasTitle()" class="ef-carousel__title">
          <SlotContent :content="titleContent()" />
        </p>
        <p v-if="hasDescription()" class="ef-carousel__description">
          <SlotContent :content="descriptionContent()" />
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 根级默认值放进 :where()：特异性 0，使用方一个普通 class 就能换间距/颜色/布局 */
:where(.ef-carousel) {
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

/*
 * 设计规范的五个比例；写在轨道上（参考同样落在轨道），
 * 用 :where() 让使用方的普通 class 能改高度，不必抬特异性。
 */
:where(.ef-carousel[data-ratio="16/9"] .ef-carousel__track) { aspect-ratio: 16 / 9; }
:where(.ef-carousel[data-ratio="4/3"] .ef-carousel__track) { aspect-ratio: 4 / 3; }
:where(.ef-carousel[data-ratio="1/1"] .ef-carousel__track) { aspect-ratio: 1 / 1; }
:where(.ef-carousel[data-ratio="3/4"] .ef-carousel__track) { aspect-ratio: 3 / 4; }
:where(.ef-carousel[data-ratio="21/9"] .ef-carousel__track) { aspect-ratio: 21 / 9; }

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
