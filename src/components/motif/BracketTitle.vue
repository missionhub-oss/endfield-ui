<script lang="ts">
/* 公开类型：标题层级。 */
export type BracketTitleLevel = 1 | 2 | 3 | 4 | 5 | 6;
</script>

<script setup lang="ts">
/*
 * 方括号标题 `[ 名称 ]`：人物、地点、物品的名称——“一个被归档的条目”。
 * 普通的分节标题用 SectionTitle。字号用 class / style 改，默认是名称用的 3.25rem。
 * 尺寸类 text-4xl / text-3xl / text-2xl / text-lg 自带配对行高，和参考的 Tailwind 字阶一致。
 *
 * 用法：
 *   <BracketTitle>北区仓储站</BracketTitle>
 *   <BracketTitle level="2" class="text-2xl">岑砚</BracketTitle>
 *   <BracketTitle :animate="false">调试时直接显示</BracketTitle>
 *
 * 括号和名称排在同一行内而不是弹性盒里：名称换行时，右括号跟在最后一个字后面。
 * 入场只淡入、不位移——行内的字做不了位移；括号先到，名称晚 100ms。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    /** 标题层级，默认 3（<h3>）。 */
    level?: BracketTitleLevel;
    /** 进入视口时播放一次入场，默认开启。 */
    animate?: boolean;
  }>(),
  { level: 3, animate: true },
);

const heading = ref<HTMLElement | null>(null);
const inView = ref(false);
let observer: IntersectionObserver | undefined;

/*
 * 观察只在 animate 打开且还没进过视口时需要；开关每次变化都重新同步，
 * 和参考 useInView 以 disabled 为 effect 依赖的行为一致。
 */
function syncObserver() {
  observer?.disconnect();
  observer = undefined;
  if (!props.animate || inView.value) return;
  const node = heading.value;
  if (!node) return;
  /* 无法观察（旧浏览器 / jsdom）时直接按终态显示，别把标题永远藏起来。 */
  if (typeof IntersectionObserver === "undefined") {
    inView.value = true;
    return;
  }
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      inView.value = true;
      observer?.disconnect();
      observer = undefined;
    }
  });
  observer.observe(node);
}

onMounted(syncObserver);
/* post：animate 与 level 同一拍变化时，等根节点换成新的 h 标签后再观察。 */
watch(() => props.animate, syncObserver, { flush: "post" });

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = undefined;
});

const tag = computed(() => `h${props.level}`);
const pending = computed(() => props.animate && !inView.value);
const playing = computed(() => props.animate && inView.value);

/* animate=false 时连 class 都不挂，宿主 DOM 保持干净。 */
const enterClass = computed(() => {
  if (!props.animate) return null;
  return { "is-pending": pending.value, "is-playing": playing.value };
});
</script>

<template>
  <component :is="tag" ref="heading" class="ef-bracket-title">
    <span
      class="ef-bracket-title__bracket ef-bracket-title__bracket--open"
      :class="enterClass"
      aria-hidden="true"
    >[</span>
    <span class="ef-bracket-title__name" :class="enterClass"><slot /></span>
    <span
      class="ef-bracket-title__bracket ef-bracket-title__bracket--close"
      :class="enterClass"
      aria-hidden="true"
    >]</span>
  </component>
</template>

<style scoped lang="scss">
/*
 * 默认字号 / 字重必须压过全局 h1–h6 重置（元素选择器 0,0,1），同时保留使用方用
 * class 覆盖的能力：:global 落在组件自己的 BEM 类上，特异性 0,1,0，与参考的
 * `text-4xl font-bold` 一致。scoped 的 :where 会把作用域属性一起归零，反而输给重置。
 */
:global(.ef-bracket-title) {
  margin: 0;
  font-size: var(--ef-text-4xl);
  font-weight: 700;
  line-height: 1;
  color: var(--ef-ink);
  overflow-wrap: anywhere;
}

/* 参考用 Tailwind 的 text-* 同时带字号和行高；这里给同一组尺寸类补上配对行高。 */
.ef-bracket-title {
  &.text-4xl {
    font-size: var(--ef-text-4xl);
    line-height: 1;
  }

  &.text-3xl {
    font-size: var(--ef-text-3xl);
    line-height: 1;
  }

  &.text-2xl {
    font-size: var(--ef-text-2xl);
    line-height: 1.1;
  }

  &.text-lg {
    font-size: var(--ef-text-lg);
    line-height: 1.2;
  }

  &__bracket {
    color: var(--ef-ink-tertiary);
    font-weight: 500;
  }

  &__bracket--open {
    margin-right: 0.4em;
  }

  &__bracket--close {
    margin-left: 0.4em;
  }
}

/* 进场前全透明；进场后括号和名称各自淡入。 */
.is-pending {
  opacity: 0;
}

.is-playing {
  animation: ef-fade-in var(--ef-duration-base) var(--ef-ease-exit) both;
}

.ef-bracket-title__name.is-playing {
  animation-delay: 100ms; /* 括号先到，名称随后 */
}
</style>
