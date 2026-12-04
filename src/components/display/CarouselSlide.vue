<script lang="ts">
/*
 * CarouselSlide 的公开类型。
 *
 * 根节点接受普通 div 属性（id、class、data-*、aria-*、事件）；
 * title / description 由 Carousel 读走画在媒体下方，复杂内容用同名槽位。
 * 固定的 role / aria-label / inert / data-current 由组件锁死，传了也会被覆盖。
 */
import type { HTMLAttributes } from "vue";

type CarouselSlideOwnProps = {
  /** 这一张的标题，显示在媒体下方。槽位 #title 优先。 */
  title?: string;
  /** 标题下面的一段正文。槽位 #description 优先。 */
  description?: string;
};

export type CarouselSlideProps = CarouselSlideOwnProps &
  Omit<HTMLAttributes, "title">;

/* 每个实例一个稳定 id；父组件靠它把登记表和 DOM 顺序对上 */
let nextSlideId = 0;
</script>

<script setup lang="ts">
/*
 * 轮播里的一张。直接放在 Carousel 里面。
 *
 *   <CarouselSlide title="线路测绘">
 *     <img src="/scene.jpg" alt="管廊剖面" />
 *   </CarouselSlide>
 *
 * 标题和说明由 Carousel 读走、画在媒体下方；这里只画媒体本身。
 * 不在眼前的那几张是 inert：里面的链接和视频控件 Tab 走不进去。
 */
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useSlots,
} from "vue";
import { carouselContextKey, type CarouselSlideRecord } from "./Carousel.vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<CarouselSlideOwnProps>();

const slots = useSlots();
const injectedContext = inject(carouselContextKey);
if (!injectedContext) {
  throw new Error("CarouselSlide 要直接放在 Carousel 里面");
}
/* 收窄后放进新 const，嵌套函数里也保持非空 */
const context = injectedContext;

const root = ref<HTMLElement | null>(null);
const id = nextSlideId++;
const renderTitleSlot = () => slots.title?.() ?? [];
const renderDescriptionSlot = () => slots.description?.() ?? [];
const record: CarouselSlideRecord = {
  id,
  element: null,
  title: () => props.title,
  description: () => props.description,
  // 槽位是否存在挂载后还会变；先按当下登记，onUpdated 里再同步
  titleSlot: slots.title ? renderTitleSlot : undefined,
  descriptionSlot: slots.description ? renderDescriptionSlot : undefined,
};

const position = computed(() =>
  context.slides.value.findIndex((slide) => slide.id === id),
);
/* 登记表在首帧/SSR 还没填满时，用父级本帧的插槽数量兜底 */
const count = computed(() =>
  Math.max(context.slides.value.length, context.renderedCount?.() ?? 0),
);
const current = computed(
  () => position.value >= 0 && position.value === context.activeIndex.value,
);
const label = computed(
  () => `第 ${Math.max(position.value + 1, 0)} 张，共 ${count.value} 张`,
);

/*
 * 注册放在 setup，不放到 onMounted：SSR 和无 JS 的首帧也要能算出自己的序号，
 * 否则所有幻灯片都会输出“第 0 张，共 0 张”并被 inert 掉。
 */
context.register(record);

/*
 * keyed 换位不会重新挂载：记录还停在旧的注册顺序里，
 * 而 position / aria-label / inert 都按记录下标算。
 * 盯住轨道里的子节点增删和换位，按 DOM 实际顺序把登记表也排一遍。
 */
let observer: MutationObserver | undefined;

function syncOrder() {
  const current = context.slides.value;
  if (current.length < 2) return;
  const next = [...current].sort((a, b) => {
    if (!a.element || !b.element || a.element === b.element) return 0;
    return a.element.compareDocumentPosition(b.element) &
      Node.DOCUMENT_POSITION_FOLLOWING
      ? -1
      : 1;
  });
  if (next.some((slide, position) => slide !== current[position])) {
    current.splice(0, current.length, ...next);
  }
}

/*
 * 命名槽位可能在挂载后才出现或消失。记录是普通对象，
 * 直接改字段不会通知父级；重新入册让仍读记录字段的消费者拿到新值。
 */
function syncSlots() {
  const wantsTitle = Boolean(slots.title);
  const wantsDescription = Boolean(slots.description);
  if (
    wantsTitle === Boolean(record.titleSlot) &&
    wantsDescription === Boolean(record.descriptionSlot)
  ) {
    return;
  }
  record.titleSlot = wantsTitle ? renderTitleSlot : undefined;
  record.descriptionSlot = wantsDescription ? renderDescriptionSlot : undefined;
  context.unregister(id);
  context.register(record);
}

onMounted(() => {
  record.element = root.value;

  const track = root.value?.parentElement;
  if (track) {
    observer = new MutationObserver(syncOrder);
    observer.observe(track, { childList: true });
  }
});

onUpdated(syncSlots);

onBeforeUnmount(() => {
  observer?.disconnect();
  context.unregister(id);
});
</script>

<template>
  <div
    ref="root"
    v-bind="$attrs"
    class="ef-carousel__slide"
    role="group"
    aria-roledescription="幻灯片"
    :aria-label="label"
    :inert="current ? undefined : true"
    :data-current="current ? '' : undefined"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
.ef-carousel__slide {
  position: relative;
  flex: 0 0 100%;
  inline-size: 100%;
  block-size: 100%;
  scroll-snap-align: start;
  overflow: clip;
}

/* 设计规范的 *:size-full *:object-cover：媒体铺满并裁切 */
.ef-carousel__slide > :deep(*) {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}
</style>
