<script lang="ts">
export type CarouselSlideProps = {
  /** 这一张的标题，显示在媒体下方。槽位 #title 优先。 */
  title?: string;
  /** 标题下面的一段正文。槽位 #description 优先。 */
  description?: string;
};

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
import { computed, inject, onBeforeUnmount, onMounted, ref, useSlots } from "vue";
import { carouselContextKey, type CarouselSlideRecord } from "./Carousel.vue";

const props = defineProps<CarouselSlideProps>();

const slots = useSlots();
const context = inject(carouselContextKey);
if (!context) {
  throw new Error("CarouselSlide 要直接放在 Carousel 里面");
}

const root = ref<HTMLElement | null>(null);
const id = nextSlideId++;
const record: CarouselSlideRecord = {
  id,
  element: null,
  title: () => props.title,
  description: () => props.description,
  titleSlot: slots.title ? () => slots.title?.() ?? [] : undefined,
  descriptionSlot: slots.description
    ? () => slots.description?.() ?? []
    : undefined,
};

const position = computed(() =>
  context.slides.value.findIndex((slide) => slide.id === id),
);
const count = computed(() => context.slides.value.length);
const current = computed(
  () => position.value >= 0 && position.value === context.activeIndex.value,
);
const label = computed(
  () => `第 ${Math.max(position.value + 1, 0)} 张，共 ${count.value} 张`,
);

onMounted(() => {
  record.element = root.value;
  context.register(record);
});

onBeforeUnmount(() => {
  context.unregister(id);
});
</script>

<template>
  <div
    ref="root"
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
