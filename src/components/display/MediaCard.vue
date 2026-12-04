<script lang="ts">
/* 媒体区的四档宽高比；大图区不裁切内容，只裁外框。 */
import type { Component } from "vue";

export type MediaCardRatio = "16/9" | "4/3" | "1/1" | "3/4";
</script>

<script setup lang="ts">
/*
 * 媒体卡：图片 + 微标行 + 标题。标题和标签都在图片之外。
 *
 * 用法：
 *   <MediaCard href="/news/7" title="第七勘探区的首批测绘数据已归档"
 *     category="新闻" date="2026.10.08">
 *     <template #media><img :src="cover" alt="" /></template>
 *   </MediaCard>
 *
 *   <MediaCard href="/video/1" title="秋季勘探计划 · 预告" video>
 *     <template #media><img :src="cover" alt="" /></template>
 *     <template #tag><Tag size="sm">PV</Tag></template>
 *   </MediaCard>
 *
 * 整卡只有一个可点击元素：标题是链接，点击范围铺满整张卡。
 * 不要在卡里再放按钮或链接。
 */
import { computed, useSlots } from "vue";
import PlayMark from "./PlayMark.vue";

const props = withDefaults(
  defineProps<{
    /** 媒体区宽高比，默认 16/9。 */
    ratio?: MediaCardRatio;
    /** 标题；#title 优先。 */
    title?: string | number;
    /** 微标行里的类目，组件在前面加 //；#category 优先。 */
    category?: string | number;
    /** 微标行里的日期；#date 优先。 */
    date?: string | number;
    /** 类型标签（如 PV）；#tag 优先。 */
    tag?: string | number;
    /** 这张卡是一段影像：媒体区左下角多一个播放记号。 */
    video?: boolean;
    /** video 时加在标题前、读屏才听得到的那个词，默认“视频”。 */
    videoLabel?: string;
    /** 传了就整卡可点。 */
    href?: string;
    target?: string;
    rel?: string;
    /** 用这个元素代替标题里的 <a>（路由库的链接组件）。 */
    as?: string | Component;
    /** 标题的层级，默认 h3。 */
    level?: 2 | 3 | 4 | 5 | 6;
    /** 没有 #media 时用这张图铺满媒体区。 */
    src?: string;
    /** 图的可访问文字；媒体卡通常配标题，留空即可。 */
    alt?: string;
  }>(),
  { ratio: "16/9", video: false, videoLabel: "视频", level: 3 },
);

const slots = useSlots();

const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const headingTag = computed(() => `h${props.level}`);
const linkTag = computed(() => props.as ?? "a");

const hasTag = computed(() => props.tag !== undefined || slots.tag !== undefined);
const hasCategory = computed(
  () => props.category !== undefined || slots.category !== undefined,
);
const hasDate = computed(
  () => props.date !== undefined || slots.date !== undefined,
);
const hasMeta = computed(() => hasCategory.value || hasDate.value);
</script>

<template>
  <article
    class="ef-media-card"
    :class="{ 'ef-media-card--link': isLink }"
    :data-ratio="ratio"
  >
    <div class="ef-media-card__media" :data-ratio="ratio">
      <slot name="media">
        <img v-if="src" :src="src" :alt="alt ?? ''" />
      </slot>

      <PlayMark v-if="video" size="md" class="ef-media-card__play" />

      <!-- 悬停：一条底边强调线从左充出。不放大、不上浮 -->
      <span v-if="isLink" class="ef-media-card__line" aria-hidden="true" />
    </div>

    <p v-if="hasTag || hasMeta" class="ef-media-card__meta">
      <slot name="tag">{{ tag }}</slot>
      <span v-if="hasMeta" class="ef-media-card__meta-tech">
        <span aria-hidden="true">// </span>
        <slot name="category">{{ category }}</slot>
        <template v-if="hasCategory && hasDate">　</template>
        <slot name="date">{{ date }}</slot>
      </span>
    </p>

    <component :is="headingTag" class="ef-media-card__title">
      <component
        :is="isLink ? linkTag : 'span'"
        :class="isLink ? 'ef-media-card__link' : undefined"
        :href="isLink ? href : undefined"
        :target="isLink ? target : undefined"
        :rel="isLink ? rel : undefined"
      >
        <span v-if="video" class="ef-media-card__spoken">{{ videoLabel }}：</span>
        <slot name="title">{{ title }}</slot>
      </component>
    </component>
  </article>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-media-card {
  line-height: 1.6;
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  color: var(--ef-ink);
}

.ef-media-card--link {
  @include focus-ring-within;
}

.ef-media-card__media {
  position: relative;
  overflow: clip;
  border-radius: var(--ef-radius-md);
  background: var(--ef-surface-muted);

  :deep(img),
  :deep(svg),
  :deep(video) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.ef-media-card__media[data-ratio="16/9"] { aspect-ratio: 16 / 9; }
.ef-media-card__media[data-ratio="4/3"] { aspect-ratio: 4 / 3; }
.ef-media-card__media[data-ratio="1/1"] { aspect-ratio: 1 / 1; }
.ef-media-card__media[data-ratio="3/4"] { aspect-ratio: 3 / 4; }

/* 内缩 8px：不贴着圆角，也不挡底边那条悬停线 */
.ef-media-card__play {
  position: absolute;
  bottom: 0.5rem;
  left: 0.5rem;
  pointer-events: none;
}

.ef-media-card__line {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 0.25rem;
  transform: scaleX(0);
  transform-origin: left;
  background: var(--ef-action);
  transition: transform var(--ef-duration-base) var(--ef-ease-standard);
  pointer-events: none;
}

.ef-media-card--link:hover .ef-media-card__line,
.ef-media-card--link:has(.ef-media-card__link:focus-visible) .ef-media-card__line {
  transform: scaleX(1);
}

/* 行高按类型标签的高度留足：一排里有的带标签、有的不带，标题仍然对齐 */
.ef-media-card__meta {
  line-height: 1.25;
  display: flex;
  min-height: 1.25rem;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 0.5rem;
  row-gap: 0.25rem;
  margin-top: 0.75rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.ef-media-card__meta-tech {
  font-family: var(--ef-font-tech);
}

.ef-media-card__title {
  margin-top: 0.375rem;
  font-size: var(--ef-text-base);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.ef-media-card__link {
  color: inherit;
  text-decoration: none;
  outline: none;

  /* 点击范围铺满整张卡；article 是定位祖先 */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
  }
}

.ef-media-card__spoken { @include sr-only; }

@media (forced-colors: active) {
  .ef-media-card--link:has(.ef-media-card__link:focus-visible) {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }

  .ef-media-card__line { background: Highlight; }
}
</style>
