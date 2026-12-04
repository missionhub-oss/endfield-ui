<script lang="ts">
/* 标题层级：跟着所在版块选，默认三级。 */
export type CompletionBannerLevel = 2 | 3 | 4 | 5 | 6;
</script>

<script setup lang="ts">
/*
 * 完成横幅：一个阶段全部完成时，头部区域做一次明暗反转。
 * 只在真正的里程碑上用；日常的“保存成功”用 Alert 就够了。
 *
 * 用法：
 *   <CompletionBanner title="第三阶段已完成" description="共 6 项，用时 3 天" />
 *   <CompletionBanner title="例行检修已完成">
 *     <template #action><Button size="sm">查看报告</Button></template>
 *   </CompletionBanner>
 *   <CompletionBanner title="全部完成" :word="null" />     去掉背后的描边词
 *
 * 整块是一个 data-theme="inverse" 的局部主题：亮色页面上是墨底黄字，
 * 暗色页面上是近白底深字，action 里的按钮按这块底色取值。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = withDefaults(
  defineProps<{
    /** 一句话说明完成了什么：“第三阶段已完成”。 */
    title?: string;
    /** 背后的巨型描边词，默认 `COMPLETED`。纯装饰；传 null 去掉。 */
    word?: string | null;
    /** 标题下的一行说明。 */
    description?: string;
    /** 标题层级，默认 3（<h3>）。 */
    level?: CompletionBannerLevel;
    /** 进入视口时播放一次入场：色带从左擦入，随后出字。默认开启。 */
    animate?: boolean;
  }>(),
  { word: "COMPLETED", level: 3, animate: true },
);

const heading = computed(() => `h${props.level}` as const);

/* --- 入场：第一次进视口才播，只播一次 --------------------------------- */

const root = ref<HTMLElement | null>(null);
const inView = ref(false);
let observer: IntersectionObserver | null = null;

onMounted(() => {
  if (!props.animate) return;
  // 没法判断进没进视口时直接播，不会一直裁着
  if (typeof IntersectionObserver === "undefined") {
    inView.value = true;
    return;
  }
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      inView.value = true;
      observer?.disconnect();
    }
  });
  if (root.value) observer.observe(root.value);
});

onBeforeUnmount(() => observer?.disconnect());

const pending = computed(() => props.animate && !inView.value);
const playing = computed(() => props.animate && inView.value);
</script>

<template>
  <div
    ref="root"
    role="status"
    data-theme="inverse"
    :class="[
      'ef-completion-banner',
      { 'is-pending': pending, 'is-playing': playing },
    ]"
  >
    <!-- 描边词贴右下角、向左淡出，不从标题和说明后面穿过；容器窄到放不下时去掉 -->
    <span class="ef-completion-banner__word" aria-hidden="true">
      <slot name="word"><template v-if="word !== null">{{ word }}</template></slot>
    </span>

    <div class="ef-completion-banner__body">
      <div class="ef-completion-banner__text">
        <component :is="heading" class="ef-completion-banner__title">
          <slot name="title"><template v-if="title">{{ title }}</template></slot>
        </component>
        <p class="ef-completion-banner__description">
          <slot name="description"><template v-if="description">{{ description }}</template></slot>
        </p>
        <slot />
      </div>

      <div class="ef-completion-banner__action">
        <slot name="action" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ef-completion-banner {
  container-type: inline-size;
  position: relative;
  isolation: isolate;
  overflow: clip;
  background: var(--ef-surface);
  color: var(--ef-ink);
}

/* 进视口前先裁掉：挂上的一瞬间不露出来 */
.ef-completion-banner.is-pending {
  clip-path: inset(0 100% 0 0);
}

/* 入场：整块从左擦入，背后的描边词自然最后露出来 */
.ef-completion-banner.is-playing {
  animation: ef-wipe-in var(--ef-duration-base) var(--ef-ease-exit) both;
}

.ef-completion-banner__word {
  position: absolute;
  right: -0.5rem;
  bottom: -0.75rem;
  z-index: -10;
  display: none;
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-5xl);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  white-space: nowrap;
  text-transform: uppercase;
  color: transparent;
  /* 描边比默认的重一些，在这块底上才看得出来 */
  -webkit-text-stroke: 1.5px color-mix(in srgb, var(--ef-ink) 28%, transparent);
  mask-image: linear-gradient(to left, black 45%, transparent);
  pointer-events: none;
  user-select: none;
}

.ef-completion-banner__body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding: 1rem;
}

.ef-completion-banner__text {
  min-width: 0;
  padding-left: 0.75rem;
  border-left: 4px solid var(--ef-accent-ink);
}

/* 字和按钮等色带过去之后再出 */
.ef-completion-banner.is-playing .ef-completion-banner__text {
  animation: ef-shift-in var(--ef-duration-base) var(--ef-ease-exit) 200ms both;
  --shift-x: calc(var(--ef-motion-shift-lg) * -1);
}

.ef-completion-banner__title {
  font-size: var(--ef-text-lg);
  font-weight: 700;
  overflow-wrap: anywhere;
  color: var(--ef-accent-ink);
}

.ef-completion-banner__description {
  margin-top: 0.25rem;
  font-size: var(--ef-text-sm);
  color: color-mix(in srgb, var(--ef-ink) 70%, transparent);
}

.ef-completion-banner__action {
  flex-shrink: 0;
}

/* 词、说明、行动都可能没有：空的时候让开 */
.ef-completion-banner__word:empty,
.ef-completion-banner__description:empty,
.ef-completion-banner__action:empty { display: none; }

.ef-completion-banner.is-playing .ef-completion-banner__action {
  animation: ef-fade-in var(--ef-duration-base) var(--ef-ease-exit) 200ms both;
}

/* 容器宽到 28rem 以上：放大一档，背后的描边词才露出来 */
@container (min-width: 28rem) {
  .ef-completion-banner__word { display: block; }
  .ef-completion-banner__body { padding: 1.25rem 1.5rem; }
  .ef-completion-banner__title { font-size: var(--ef-text-xl); }
}

@media (forced-colors: active) {
  .ef-completion-banner__word { display: none; }
  .ef-completion-banner__title { color: CanvasText; }
  .ef-completion-banner__description { color: GrayText; }
  .ef-completion-banner__text { border-left-color: CanvasText; }
}
</style>
