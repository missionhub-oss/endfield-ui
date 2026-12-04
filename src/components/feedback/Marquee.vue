<script setup lang="ts">
/*
 * 跑马灯：内容复制一份首尾相接，匀速走到一半后停顿一下再循环。
 *
 * 用法：
 *   <Marquee :duration="24" gap="4rem">
 *     <span class="huge">SURVEY ARCHIVE // FIELD NOTES</span>
 *   </Marquee>
 *   <Marquee paused>很长的单行通知</Marquee>
 *   <Marquee overflow-only>放得下就是一行普通文字</Marquee>
 *
 * 用在巨字和过长的单行文字上；系统开启“减少动态效果”时静止在起点。
 * 纯装饰的巨字给它加 aria-hidden；会动的内容要给一个停下来的办法（paused）。
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type HTMLAttributes,
} from "vue";

/*
 * 业务 prop 单独成一层，原生 div 属性放在被忽略的基类型里：
 * 编译后只有业务 prop 会生成运行时声明，aria-*、id、data-* 等仍走 attrs 透传。
 */
interface MarqueeOwnProps {
  /** 走完一程的秒数，默认 20。内容越长给得越大。 */
  duration?: number;
  /** 首尾两份内容之间的间隔，任意 CSS 长度，默认 `2rem`。 */
  gap?: string;
  /** 鼠标悬停或焦点落到里面时暂停，默认开。 */
  pauseOnHover?: boolean;
  /** 由使用方控制的暂停。 */
  paused?: boolean;
  /** 只在内容放不下时才动；放得下就是一行普通的文字。 */
  overflowOnly?: boolean;
}

interface MarqueeProps
  extends MarqueeOwnProps,
    /* @vue-ignore */ HTMLAttributes {}

const props = withDefaults(defineProps<MarqueeProps>(), {
  duration: 20,
  gap: "2rem",
  pauseOnHover: true,
  paused: false,
  overflowOnly: false,
});

const root = ref<HTMLElement | null>(null);
const copy = ref<HTMLElement | null>(null);
// 量出来之前先当它放得下：先静止、再动起来，比先动一下再停住自然
const fits = ref(true);
let observer: ResizeObserver | null = null;

const moving = computed(() => !(props.overflowOnly && fits.value));

function measure() {
  if (!props.overflowOnly || !root.value || !copy.value) return;
  fits.value = copy.value.getBoundingClientRect().width <= root.value.clientWidth;
}

/* 间隔用外边距：它不算进一份内容自己的宽度，量“放不放得下”时不用再扣掉 */
const copyStyle = computed(() =>
  moving.value ? { marginRight: props.gap } : undefined,
);

function observe() {
  observer?.disconnect();
  observer = null;
  if (!props.overflowOnly) {
    fits.value = true;
    return;
  }
  measure();
  if (typeof ResizeObserver === "undefined") return;
  observer = new ResizeObserver(measure);
  if (root.value) observer.observe(root.value);
  if (copy.value) observer.observe(copy.value);
}

onMounted(observe);
watch(() => props.overflowOnly, observe);
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div
    ref="root"
    :data-moving="moving ? '' : undefined"
    :class="['ef-marquee', { 'is-moving': moving }]"
  >
    <div
      :class="[
        'ef-marquee__track',
        {
          'is-animated': moving,
          'is-pausable': moving && pauseOnHover,
          'is-paused': paused,
        },
      ]"
      :style="moving ? { animationDuration: `${duration}s` } : undefined"
    >
      <div ref="copy" class="ef-marquee__copy" :style="copyStyle">
        <slot />
      </div>

      <!-- 副本只为首尾相接：对读屏隐藏、不可聚焦，减少动态效果时不显示 -->
      <div
        v-if="moving"
        aria-hidden="true"
        inert
        class="ef-marquee__copy ef-marquee__copy--duplicate"
        :style="copyStyle"
      >
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ef-marquee {
  display: flex;
  overflow: hidden;
}

.ef-marquee__track {
  display: flex;
  width: max-content;
  flex-shrink: 0;
}

/* 走完一半后停一下，再从头开始 */
.ef-marquee__track.is-animated {
  animation: ef-marquee 20s linear infinite;
}

/* 悬停时暂停；根自身或内部任一元素获得焦点时也暂停 */
.ef-marquee:hover .ef-marquee__track.is-pausable,
.ef-marquee:focus-within .ef-marquee__track.is-pausable,
.ef-marquee__track.is-paused {
  animation-play-state: paused;
}

.ef-marquee__copy {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

/* 减少动态效果：停在起点，副本也不显示 */
@media (prefers-reduced-motion: reduce) {
  .ef-marquee__track.is-animated { animation: none; }
  .ef-marquee__copy--duplicate { display: none; }
}
</style>
