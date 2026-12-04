<script lang="ts">
/*
 * Carousel 的公开类型与子组件上下文。
 * 子组件 CarouselSlide 从这里拿到自己的序号、总数和“是不是当前这张”。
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
  /** 自动翻页。默认关闭；系统开了“减少动态效果”时自动停用。 */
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
 */
import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
  type PropType,
} from "vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { useControllableState } from "../../composables/useControllableState";
import IconButton from "../action/IconButton.vue";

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

/* 子组件按挂载顺序登记；轨道里的 DOM 顺序才是最终顺序，登记完再排一次 */
const slides = ref<CarouselSlideRecord[]>([]);

function sortSlides() {
  const track = trackRef.value;
  if (!track) return;
  const order = new Map<Element, number>();
  Array.from(track.children).forEach((element, position) => {
    order.set(element, position);
  });
  slides.value.sort((a, b) => {
    const ai = a.element ? (order.get(a.element) ?? 0) : 0;
    const bi = b.element ? (order.get(b.element) ?? 0) : 0;
    return ai - bi;
  });
}

function register(record: CarouselSlideRecord) {
  slides.value.push(record);
  // DOM 里的顺序可能和挂载顺序不同（比如 v-for 换了 key），下一拍对齐
  void nextTick(sortSlides);
}

function unregister(id: number) {
  slides.value = slides.value.filter((item) => item.id !== id);
}

const count = computed(() => slides.value.length);
const last = computed(() => Math.max(0, count.value - 1));
// 外部给的下标可能越界：显示和键盘都以夹紧后的值为准
const index = computed(() => Math.min(Math.max(rawIndex.value, 0), last.value));

provide(carouselContextKey, {
  activeIndex: index,
  slides,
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

watch(index, syncTrack);

function onScroll() {
  clearTimeout(settleTimer);
  // 滚动停稳之后才算换了张；翻页钮触发的滚动会路过中间几张，途中不能改下标
  settleTimer = setTimeout(() => {
    const track = trackRef.value;
    if (!track || track.clientWidth === 0) return;
    const stopped = Math.round(track.scrollLeft / track.clientWidth);
    setIndex(Math.min(Math.max(stopped, 0), last.value));
  }, 120);
}

/* --- 翻页 ---------------------------------------------------------- */

function go(next: number) {
  if (count.value === 0) return;
  const target = props.loop
    ? ((next % count.value) + count.value) % count.value
    : Math.min(Math.max(next, 0), last.value);
  setIndex(target);

  // 到头后刚按的按钮马上要禁用：把焦点交给轨道，键盘还能用方向键翻回去
  if (
    !props.loop &&
    (target === 0 || target === last.value) &&
    document.activeElement instanceof HTMLButtonElement &&
    trackRef.value?.parentElement?.contains(document.activeElement)
  ) {
    trackRef.value.focus({ preventScroll: true });
  }
}

function onKeydown(event: KeyboardEvent) {
  const next = (
    {
      ArrowLeft: index.value - 1,
      ArrowRight: index.value + 1,
      Home: 0,
      End: last.value,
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
const paused = computed(
  () => hovering.value || focusing.value || pageHidden.value || reducedMotion.value,
);

let autoplayTimer: ReturnType<typeof setTimeout> | undefined;

function stopAutoplay() {
  clearTimeout(autoplayTimer);
  autoplayTimer = undefined;
}

function scheduleAutoplay() {
  stopAutoplay();
  if (!props.autoplay || paused.value || count.value < 2) return;
  autoplayTimer = setTimeout(advance, Math.max(1000, props.autoplayInterval));
}

function advance() {
  if (!props.autoplay || paused.value || count.value < 2) return;
  const next = index.value + 1;
  // 不循环时停在最后一张；循环时回到第一张
  if (next > last.value) {
    if (!props.loop) return;
    go(0);
    return;
  }
  go(next);
}

watch(
  [() => props.autoplay, () => props.autoplayInterval, count, index, paused],
  scheduleAutoplay,
  { flush: "post" },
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

/* --- 标题与说明：从当前 CarouselSlide 上读 ------------------------- */

const currentSlide = computed(() => slides.value[index.value]);
const currentTitle = computed(() => currentSlide.value?.title());
const currentDescription = computed(() => currentSlide.value?.description());
const currentTitleSlot = computed(() => currentSlide.value?.titleSlot);
const currentDescriptionSlot = computed(
  () => currentSlide.value?.descriptionSlot,
);
const hasTitle = computed(
  () => !!currentTitleSlot.value || !!currentTitle.value,
);
const hasDescription = computed(
  () => !!currentDescriptionSlot.value || !!currentDescription.value,
);

/* 把子组件传来的槽位渲染出来；槽位是函数，不能直接当文本插进去 */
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

// Vue 运行时把带连字符的 prop 归一成 ariaLabel；类型里仍保留设计规范的写法
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);
const place = computed(() => `第 ${index.value + 1} 张，共 ${count.value} 张`);
const dashLabel = computed(
  () => `第 ${index.value + 1} 项，共 ${count.value} 项`,
);

/* --- 生命周期 ------------------------------------------------------ */

let resizeObserver: ResizeObserver | undefined;

onMounted(() => {
  motionQuery?.addEventListener("change", onMotionChange);
  document.addEventListener("visibilitychange", onVisibilityChange);

  // 初始下标可能不是 0：挂上后直接对到那一张
  void nextTick(() => syncTrack(index.value));

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      const track = trackRef.value;
      if (!track) return;
      // 轨道位置是像素，宽度一变就会错开；重新对到当前这一张，不要动画
      track.scrollTo({
        left: index.value * track.clientWidth,
        behavior: "instant",
      });
    });
    if (trackRef.value) resizeObserver.observe(trackRef.value);
  }

  scheduleAutoplay();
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
    @pointerenter="hovering = true"
    @pointerleave="hovering = false"
    @focusin="focusing = true"
    @focusout="onFocusOut"
  >
    <div class="ef-carousel__media">
      <div
        ref="trackRef"
        class="ef-carousel__track"
        tabindex="0"
        @scroll.passive="onScroll"
        @keydown="onTrackKeydown"
      >
        <slot />
      </div>

      <!-- 压在媒体左下角的一对圆钮；放在轨道外面，轨道滚的时候不跟着走 -->
      <div class="ef-carousel__controls" @keydown="onKeydown">
        <IconButton
          variant="floating"
          :aria-label="previousLabel"
          :disabled="!loop && index <= 0"
          @click="go(index - 1)"
        >
          <ChevronLeft />
          <!-- 地基 IconButton 目前不落 aria-label：补一段隐藏文字，读屏名称不变 -->
          <span class="ef-carousel__sr-only">{{ previousLabel }}</span>
        </IconButton>
        <IconButton
          variant="floating"
          :aria-label="nextLabel"
          :disabled="!loop && index >= last"
          @click="go(index + 1)"
        >
          <ChevronRight />
          <span class="ef-carousel__sr-only">{{ nextLabel }}</span>
        </IconButton>
      </div>
    </div>

    <div class="ef-carousel__caption">
      <!-- 看得见的计数和短横只给眼睛：同样的话下面的说明区会播报 -->
      <div class="ef-carousel__meta" aria-hidden="true">
        <span class="ef-carousel__count">{{ index + 1 }} / {{ count }}</span>
        <span
          v-if="indicator"
          class="ef-carousel__dashes"
          role="img"
          :aria-label="dashLabel"
        >
          <span
            v-for="position in count"
            :key="position"
            class="ef-carousel__dash"
            :class="{ 'is-current': position - 1 === index }"
            :data-current="position - 1 === index ? '' : undefined"
          />
        </span>
      </div>

      <div class="ef-carousel__live" aria-live="polite">
        <span class="ef-carousel__sr-only">{{ place }}</span>
        <p v-if="hasTitle" class="ef-carousel__title">
          <SlotContent v-if="currentTitleSlot" :render="currentTitleSlot" />
          <template v-else>{{ currentTitle }}</template>
        </p>
        <p v-if="hasDescription" class="ef-carousel__description">
          <SlotContent
            v-if="currentDescriptionSlot"
            :render="currentDescriptionSlot"
          />
          <template v-else>{{ currentDescription }}</template>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-carousel {
  line-height: 1.2;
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

.ef-carousel__count {
  line-height: 1.25;
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  white-space: nowrap;
  color: var(--ef-ink-secondary);
  @include tabular;
}

/* 放不下时各根等比收窄，不顶出容器 */
.ef-carousel__dashes {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-width: 0;
  max-width: 100%;
}

.ef-carousel__dash {
  width: 1rem;
  height: 0.125rem;
  flex-shrink: 1;
  background: var(--ef-line-strong);
  transition:
    width var(--ef-duration-base) var(--ef-ease-standard),
    background-color var(--ef-duration-base) var(--ef-ease-standard);

  /* 当前一根除了换色还加长一倍，不只靠颜色 */
  &.is-current {
    width: 2rem;
    background: var(--ef-accent-ink);
  }
}

.ef-carousel__live {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-carousel__title {
  font-size: var(--ef-text-lg);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.ef-carousel__description {
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.ef-carousel__sr-only {
  @include sr-only;
}

@media (forced-colors: active) {
  .ef-carousel__dash {
    background: CanvasText;
  }
  .ef-carousel__dash.is-current {
    background: Highlight;
  }
}
</style>
