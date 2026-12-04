<script lang="ts">
/* 公开类型：四种分节标题形态与侧签底色。 */
export type SectionTitleVariant = "standard" | "plain" | "band" | "side";
export type SectionTitleTone = "accent" | "muted";
export type SectionTitleLevel = 1 | 2 | 3 | 4 | 5 | 6;
</script>

<script setup lang="ts">
/*
 * 分节标题：版块开头的那一行。
 *
 * 用法：
 *   <SectionTitle latin="Field Log" meta="// 第七勘探队 2026.10.08">勘探日志</SectionTitle>
 *   <SectionTitle variant="plain">显示设置</SectionTitle>
 *   <SectionTitle variant="band" subtitle="Survey Division">
 *     Archive
 *     <template #illustration><MyCube /></template>
 *   </SectionTitle>
 *   <SectionTitle variant="side" tone="muted" latin="Gallery">影像资料</SectionTitle>
 *
 * 变体：
 *   standard 灰色滑块 + 斜箭头 + 英文，下接中文（默认）；
 *   plain 左侧一条短竖条，文档与设置页；
 *   band 通栏信号黄色带，亮暗版块之间的过渡；
 *   side 竖排侧签，贴在横向展开版块的左缘，窄屏回到横排。
 *
 * 插槽 #latin / #subtitle / #meta / #illustration 优先于同名 prop。
 */
import { computed, onBeforeUnmount, onMounted, ref, useSlots } from "vue";
import { ArrowCorner } from "../../icons/ArrowCorner";

const props = withDefaults(
  defineProps<{
    variant?: SectionTitleVariant;
    /** 英文结构层：standard 的栏目名、side 的大字。 */
    latin?: string;
    /** band 主题上方的小号副题。 */
    subtitle?: string;
    /** standard 顶部的微文字行，如 `// 新闻 2026.10.08`。 */
    meta?: string;
    /** 标题层级，默认 2（<h2>）。 */
    level?: SectionTitleLevel;
    /** standard 进入视口时播放一次入场，默认开启。 */
    animate?: boolean;
    /** 英文只是标题的翻译时对读屏隐藏，避免重复朗读。默认隐藏。 */
    latinHidden?: boolean;
    /** side 的底色：accent 信号黄，muted 浅灰。 */
    tone?: SectionTitleTone;
  }>(),
  {
    variant: "standard",
    level: 2,
    animate: true,
    latinHidden: true,
    tone: "accent",
  },
);

const slots = useSlots();

const hasLatin = computed(() => props.latin !== undefined || slots.latin !== undefined);
const hasSubtitle = computed(
  () => props.subtitle !== undefined || slots.subtitle !== undefined,
);
const hasMeta = computed(() => props.meta !== undefined || slots.meta !== undefined);
const hasIllustration = computed(() => slots.illustration !== undefined);

const reveal = computed(() => props.variant === "standard" && props.animate);
const header = ref<HTMLElement | null>(null);
const inView = ref(false);
let observer: IntersectionObserver | undefined;

/* 没有 IntersectionObserver 时直接显示终态，失败方向是“看见”而不是“空白”。 */
onMounted(() => {
  if (!reveal.value) return;
  if (typeof IntersectionObserver === "undefined") {
    inView.value = true;
    return;
  }
  const node = header.value;
  if (!node) return;
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      inView.value = true;
      observer?.disconnect();
    }
  });
  observer.observe(node);
});

onBeforeUnmount(() => observer?.disconnect());

const tag = computed(() => `h${props.level}`);
const pending = computed(() => reveal.value && !inView.value);
const playing = computed(() => reveal.value && inView.value);

/* animate=false 或非 standard 时返回 null，DOM 上不留空的 class。 */
const enterClass = computed(() => {
  if (!reveal.value) return null;
  return { "is-pending": pending.value, "is-playing": playing.value };
});

const classes = computed(() => [
  "ef-section-title",
  `ef-section-title--${props.variant}`,
]);
</script>

<template>
  <header
    :class="classes"
    :data-variant="variant"
    :data-tone="variant === 'side' ? tone : undefined"
    ref="header"
  >
    <!-- plain：一条短竖条 + 标题，没有英文与装饰 -->
    <template v-if="variant === 'plain'">
      <span class="ef-section-title__plain-bar" aria-hidden="true" />
      <component :is="tag" class="ef-section-title__plain-title"><slot /></component>
    </template>

    <!-- band：通栏色带，按自身宽度分三档，不看视口 -->
    <template v-else-if="variant === 'band'">
      <div class="ef-section-title__band-inner">
        <div
          v-if="hasIllustration"
          class="ef-section-title__band-illustration"
          aria-hidden="true"
        ><slot name="illustration" /></div>
        <div class="ef-section-title__band-text">
          <p v-if="hasSubtitle" class="ef-section-title__subtitle">
            <slot name="subtitle">{{ subtitle }}</slot>
          </p>
          <component :is="tag" class="ef-section-title__band-title">
            <slot />
          </component>
        </div>
      </div>
    </template>

    <!-- side：竖排侧签，窄屏横排 -->
    <template v-else-if="variant === 'side'">
      <div
        v-if="hasIllustration"
        class="ef-section-title__side-illustration"
        aria-hidden="true"
      ><slot name="illustration" /></div>
      <component :is="tag" class="ef-section-title__side-title"><slot /></component>
      <p
        v-if="hasLatin"
        class="ef-section-title__side-latin"
        :aria-hidden="latinHidden ? 'true' : undefined"
      ><slot name="latin">{{ latin }}</slot></p>
    </template>

    <!-- standard：微文字 → 滑块与英文 → 中文标题 -->
    <template v-else>
      <p v-if="hasMeta" class="ef-section-title__meta" :class="enterClass">
        <slot name="meta">{{ meta }}</slot>
      </p>
      <div class="ef-section-title__row">
        <span class="ef-section-title__slider" aria-hidden="true">
          <span class="ef-section-title__slider-inner" :class="enterClass">
            <ArrowCorner class="ef-section-title__arrow" :class="enterClass" size="1.25rem" />
          </span>
        </span>
        <p
          v-if="hasLatin"
          class="ef-section-title__latin"
          :class="enterClass"
          :aria-hidden="latinHidden ? 'true' : undefined"
        ><slot name="latin">{{ latin }}</slot></p>
      </div>
      <component :is="tag" class="ef-section-title__title" :class="enterClass">
        <slot />
      </component>
    </template>
  </header>
</template>

<style scoped lang="scss">
.ef-section-title {
  display: block;

  /* --- plain ------------------------------------------------------ */
  &--plain {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  &__plain-bar {
    width: 0.25rem;
    height: 1.5rem;
    flex-shrink: 0;
    background: var(--ef-ink);
  }

  &__plain-title {
    min-width: 0;
    margin: 0;
    font-size: var(--ef-text-2xl);
    font-weight: 700;
    line-height: 1.1;
    color: var(--ef-ink);
    overflow-wrap: anywhere;
  }

  /* --- band ------------------------------------------------------- */
  &--band {
    /* 按色带自身宽度响应：它可能被放进窄栏里 */
    container-type: inline-size;
    background: var(--ef-action);
    color: var(--ef-on-action);
  }

  &__band-inner {
    display: flex;
    align-items: center;
    gap: 1rem;
    min-height: 4rem;
    padding: 1rem;
  }

  &__band-illustration {
    display: none;
    flex-shrink: 0;
  }

  &__band-text {
    min-width: 0;
  }

  &__subtitle {
    margin: 0;
    font-family: var(--ef-font-latin);
    font-size: var(--ef-text-base);
    font-weight: 300;
    line-height: 1.25;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  &__band-title {
    margin: 0;
    font-family: var(--ef-font-latin);
    font-size: var(--ef-text-xl);
    font-weight: 500;
    line-height: 1.1;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  /* --- side ------------------------------------------------------- */
  &--side {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
  }

  &--side[data-tone="accent"] {
    background: var(--ef-action);
    color: var(--ef-on-action);
  }

  &--side[data-tone="muted"] {
    background: var(--ef-surface-muted);
    color: var(--ef-ink);
  }

  &__side-illustration {
    flex-shrink: 0;
  }

  &__side-title {
    margin: 0;
    font-size: var(--ef-text-sm);
    line-height: 1.4;
    font-weight: 500;
  }

  &__side-latin {
    max-width: 100%;
    margin: 0;
    font-family: var(--ef-font-latin);
    font-size: var(--ef-text-2xl);
    line-height: 1.1;
    font-weight: 500;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  /* --- standard --------------------------------------------------- */
  &__meta {
    margin: 0 0 0.5rem;
    font-family: var(--ef-font-tech);
    font-size: var(--ef-text-xs);
    line-height: 1.25;
    color: var(--ef-ink-secondary);
  }

  &__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 0.5rem;
  }

  &__slider {
    position: relative;
    display: block;
    width: 6.5rem;
    height: 2rem;
    flex-shrink: 0;
    overflow: hidden;
  }

  /* 滑块在亮暗两个主题下都是浅灰，所以箭头固定用墨色 */
  &__slider-inner {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-right: 0.375rem;
    background: var(--ef-neutral-300);
    color: var(--ef-neutral-900);
  }

  &__latin {
    max-width: 100%;
    margin: 0;
    font-family: var(--ef-font-latin);
    font-size: var(--ef-text-xl);
    font-weight: 500;
    line-height: 2rem;
    color: var(--ef-ink);
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  &__title {
    margin: 0.25rem 0 0;
    font-size: var(--ef-text-2xl);
    font-weight: 700;
    line-height: 1.1;
    color: var(--ef-ink);
    overflow-wrap: anywhere;
  }
}

/* --- 入场：滑块 → 箭头 → 文字，每步错开 100ms --------------------- */
.is-pending {
  opacity: 0;
}

.ef-section-title__slider-inner.is-pending {
  transform: translateX(-100%);
}

.ef-section-title__slider-inner.is-playing {
  animation: ef-slide-in var(--ef-duration-base) var(--ef-ease-exit) both;
}

.ef-section-title__arrow.is-pending {
  transform: rotate(-45deg);
}

.ef-section-title__arrow.is-playing {
  animation: ef-turn-in var(--ef-duration-base) var(--ef-ease-exit) both;
  animation-delay: 100ms;
}

.ef-section-title__latin.is-playing,
.ef-section-title__title.is-playing,
.ef-section-title__meta.is-playing {
  animation: ef-fade-in var(--ef-duration-base) var(--ef-ease-exit) both;
  animation-delay: 200ms;
}

/* --- 色带宽度的三档（容器查询） ---------------------------------- */
@container (min-width: 20rem) {
  .ef-section-title__band-title {
    font-size: var(--ef-text-2xl);
  }
}

@container (min-width: 24rem) {
  .ef-section-title__band-illustration {
    display: block;
  }
}

@container (min-width: 28rem) {
  .ef-section-title__band-inner {
    min-height: 6rem;
    gap: 1.5rem;
    padding-inline: 2.5rem;
  }

  .ef-section-title__subtitle {
    font-size: var(--ef-text-lg);
  }

  .ef-section-title__band-title {
    font-size: var(--ef-text-3xl);
    line-height: 1;
  }
}

/* --- 侧签：md 起改成竖排 ---------------------------------------- */
@media (min-width: 48rem) {
  .ef-section-title--side {
    align-self: stretch;
    padding-block: 1.5rem;
    padding-inline: 0.75rem;
    writing-mode: vertical-rl;
  }
}
</style>
