<script lang="ts">
/*
 * CarouselSlide 的公开类型。
 *
 * 根节点接受普通 div 属性（id、class、data-*、aria-*、事件）；
 * title / description 由 Carousel 读走画在媒体下方，可以是字符串、数字或 VNode，
 * 复杂内容也可以用同名槽位。
 * 固定的 role / aria-label / inert / data-current 由组件锁死，传了也会被覆盖。
 */
import type { HTMLAttributes, VNodeChild } from "vue";

type CarouselSlideOwnProps = {
  /** 这一张的标题，显示在媒体下方。槽位 #title 优先。 */
  title?: VNodeChild;
  /** 标题下面的一段正文。槽位 #description 优先。 */
  description?: VNodeChild;
};

/*
 * 公开类型：连同原生 div 的属性一起接受，class / style / id / data-* / 事件都有补全。
 * title 由组件自己接管（用作说明区标题），从原生属性里去掉。
 * 定义在普通 <script> 里，是纯类型面；运行时 props 只用下面那份自有字段，
 * 不把两类字段塞进同一个 defineProps 泛型（Vue 编译器会把整段运行时声明丢掉）。
 */
export type CarouselSlideProps = CarouselSlideOwnProps &
  Omit<HTMLAttributes, "title"> & {
    /** 原生 data-* 属性。 */
    [key: `data-${string}`]: unknown;
  };

/* 每个实例一个稳定 id；父组件靠它把登记表和 DOM 顺序对上 */
let nextSlideId = 0;
</script>

<script setup lang="ts">
/*
 * 轮播里的一张。必须直接放在 Carousel 里面。
 *
 * 用法：
 *   <CarouselSlide title="线路测绘">
 *     <img src="/scene.jpg" alt="管廊剖面" />
 *   </CarouselSlide>
 *
 *   <CarouselSlide :title="h('strong', '线路测绘')">…</CarouselSlide>
 *
 * 标题和说明由 Carousel 读走、画在媒体下方；这里只画媒体本身。
 * 不在眼前的那几张是 inert：里面的链接和视频控件 Tab 走不进去。
 */
import { computed, inject, onBeforeUnmount, onMounted, ref } from "vue";
import { carouselContextKey, type CarouselSlideRecord } from "./Carousel.vue";

defineOptions({ inheritAttrs: false });

/*
 * 仍然要在运行时声明 title / description：它们是组件的公开 prop，
 * 只由父级读取并画在媒体下方，自己不用，所以不接返回值。
 */
defineProps<CarouselSlideOwnProps>();

const injectedContext = inject(carouselContextKey);
if (!injectedContext) {
  throw new Error("CarouselSlide 要直接放在 Carousel 里面");
}
/* 收窄后放进新 const，嵌套函数里也保持非空 */
const context = injectedContext;

const root = ref<HTMLElement | null>(null);
const id = nextSlideId++;
/*
 * 记录只是父级排序用的壳：标题/说明由 Carousel 直接读插槽 vnode，
 * 所以这里不再缓存槽位函数，条件槽位增删也不用重新登记。
 */
const record: CarouselSlideRecord = {
  id,
  element: null,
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

onMounted(() => {
  record.element = root.value;
});

onBeforeUnmount(() => {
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
/* 基础布局放进 :where()：使用方的普通 class 能改尺寸/定位，和参考的 className 覆盖一致 */
:where(.ef-carousel__slide) {
  position: relative;
  flex: 0 0 100%;
  inline-size: 100%;
  block-size: 100%;
  scroll-snap-align: start;
  overflow: clip;
}

/*
 * 设计规范的 *:size-full *:object-cover：媒体铺满并裁切。
 * 这一条有意保留类级特异性（和参考的 *:size-full 一样），否则会被全局 reset 的
 * `img { height: auto }` 盖掉；调用方要按内容定尺寸，用更高特异性的选择器或内联样式。
 */
.ef-carousel__slide > :deep(*) {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}
</style>
