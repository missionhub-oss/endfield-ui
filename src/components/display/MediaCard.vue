<script lang="ts">
/* 媒体区的四档宽高比；大图区不裁切内容，只裁外框。 */
import type { Component } from "vue";

export type MediaCardRatio = "16/9" | "4/3" | "1/1" | "3/4";

/* 这些 DOM 属性属于卡片本身；as 换成路由链接时也留在 <article> 上 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

const isRootAttr = (name: string) => {
  // RouterLink 的 ariaCurrentValue 也是 aria- 开头，但它属于链接
  if (name === "aria-current-value") return false;
  const lower = name.toLowerCase();
  return (
    lower === "class" ||
    lower === "style" ||
    lower.startsWith("data-") ||
    lower.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(lower)
  );
};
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
 *
 * 用路由库的链接组件时，把路由参数直接写在卡上：
 *   <MediaCard :as="RouterLink" :to="'/news/7'" title="…" />
 * 也接受字符串形式的全局组件名（as="RouterLink"），to 同样落到内层链接。
 * `to` 这类链接组件自己的参数会落到内层链接；class/id/aria/data/事件和
 * hidden/lang/dir/tabindex 等 DOM 属性仍归整张卡。
 */
import { computed, getCurrentInstance, useAttrs, useSlots } from "vue";
import PlayMark from "./PlayMark.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 媒体区宽高比，默认 16/9。 */
    ratio?: MediaCardRatio;
    /** 标题；#title 优先。 */
    title?: string | number;
    /** 微标行里的类目，组件在前面加 //；#category 优先。传 null 等于没传。 */
    category?: string | number | null;
    /** 微标行里的日期；#date 优先。传 null 等于没传。 */
    date?: string | number | null;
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
const attrs = useAttrs();

/* 空字符串当没传：否则会渲染出一个没有标签名的链接组件 */
const hasAs = computed(() => props.as !== undefined && props.as !== "");
const isLink = computed(() => props.href !== undefined || hasAs.value);
const headingTag = computed(() => `h${props.level}`);
const linkTag = computed(() => props.as || "a");

/*
 * 有 as 时，自定义链接组件（RouterLink 等）自己的参数要从 attrs 里拿走；
 * class/id/aria/data/事件和 DOM 属性是整张卡的，留在 article 上，别落到内层 <a>。
 * 字符串形式的全局组件名（as="RouterLink"）也走这里：它的 to 同样只能给内层链接。
 */
/* attrs 不是响应式对象：每次渲染现读，别放进 computed 缓存 */
function linkAttrs() {
  if (!hasAs.value) return {};
  return Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !isRootAttr(key)),
  );
}
function cardAttrs() {
  if (!hasAs.value) return attrs;
  return Object.fromEntries(
    Object.entries(attrs).filter(([key]) => isRootAttr(key)),
  );
}
/* 静态卡连 target/rel 都不该有绑定；只传 defined 的值，别盖掉 RouterLink 的 href */
function linkBind() {
  if (!isLink.value) return {};
  return {
    ...linkAttrs(),
    ...(props.href !== undefined ? { href: props.href } : {}),
    ...(props.target !== undefined ? { target: props.target } : {}),
    ...(props.rel !== undefined ? { rel: props.rel } : {}),
  };
}

/*
 * slots 不是响应式代理，别在 computed 里读：computed 没有可失效的依赖。
 * 每次渲染都算一遍，插槽增删后微标行才会跟着出现/消失。
 */
function hasSlot(name: "tag" | "category" | "date") {
  return slots[name] !== undefined;
}
function hasTag() {
  return props.tag !== undefined || hasSlot("tag");
}
function hasCategory() {
  return props.category != null || hasSlot("category");
}
function hasDate() {
  return props.date != null || hasSlot("date");
}
function hasMeta() {
  return hasCategory() || hasDate();
}

/* 原生自定义元素把插槽编译成 <slot> 占位，$slots 读不到内容；那边先保留容器，交给 :empty / :has 收口 */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

/* 空字符串也是“有值”：给原生元素一个标记，别把它和真正缺失的插槽一起收掉 */
function presentAttr(present: boolean) {
  return isCustomElement && present ? "" : undefined;
}
</script>

<template>
  <article
    v-bind="cardAttrs()"
    class="ef-media-card"
    :class="{
      'ef-media-card--link': isLink,
      'ef-media-card--custom-element': isCustomElement,
    }"
  >
    <div class="ef-media-card__media" :data-ratio="ratio">
      <slot name="media">
        <img v-if="src" :src="src" :alt="alt ?? ''" />
      </slot>

      <PlayMark v-if="video" size="md" class="ef-media-card__play" />

      <!-- 悬停：一条底边强调线从左充出。不放大、不上浮 -->
      <span v-if="isLink" class="ef-media-card__line" aria-hidden="true" />
    </div>

    <p
      v-if="hasTag() || hasMeta() || isCustomElement"
      class="ef-media-card__meta"
      :data-has-tag="presentAttr(hasTag())"
      :data-has-meta="presentAttr(hasMeta())"
    >
      <!--
        原生自定义元素：插槽内容进不了 $slots，外层壳常驻，交给 :empty / :has 收口。
        Vue 用法直接渲染内容和插槽，DOM 与参考一致（没有 display:contents 的壳）。
      -->
      <template v-if="isCustomElement">
        <span
          class="ef-media-card__meta-tag"
          :data-filled="presentAttr(tag !== undefined)"
        >
          <slot name="tag">
            <template v-if="tag !== undefined">{{ tag }}</template>
          </slot>
        </span>
        <span
          class="ef-media-card__meta-tech"
          :data-filled="presentAttr(hasMeta())"
        >
          <span aria-hidden="true">// </span>
          <span
            class="ef-media-card__meta-category"
            :data-filled="presentAttr(category != null)"
          >
            <slot name="category">
              <template v-if="category != null">{{ category }}</template>
            </slot>
          </span>
          <span class="ef-media-card__meta-sep">{{ "\u3000" }}</span>
          <span
            class="ef-media-card__meta-date"
            :data-filled="presentAttr(date != null)"
          >
            <slot name="date">
              <template v-if="date != null">{{ date }}</template>
            </slot>
          </span>
        </span>
      </template>

      <template v-else>
        <slot name="tag">
          <template v-if="tag !== undefined">{{ tag }}</template>
        </slot>
        <span v-if="hasMeta()" class="ef-media-card__meta-tech">
          <span aria-hidden="true">// </span>
          <slot name="category">
            <template v-if="category != null">{{ category }}</template>
          </slot>
          <template v-if="hasCategory() && hasDate()">{{ "\u3000" }}</template>
          <slot name="date">
            <template v-if="date != null">{{ date }}</template>
          </slot>
        </span>
      </template>
    </p>

    <component :is="headingTag" class="ef-media-card__title">
      <component
        :is="linkTag"
        v-if="isLink"
        class="ef-media-card__link"
        v-bind="linkBind()"
      >
        <span v-if="video" class="ef-media-card__spoken">{{ videoLabel }}：</span>
        <slot name="title">{{ title }}</slot>
      </component>
      <template v-else>
        <span v-if="video" class="ef-media-card__spoken">{{ videoLabel }}：</span>
        <slot name="title">{{ title }}</slot>
      </template>
    </component>
  </article>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-media-card {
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

  /* 只铺满媒体槽的直接子元素；包一层 <picture>/<figure> 时交给调用方 */
  > :deep(img),
  > :deep(svg),
  > :deep(video) {
    display: block;
    width: 100%;
    height: 100%;
  }

  > :deep(img),
  > :deep(video) {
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
  @include tabular;
}

/*
 * 原生自定义元素：light DOM 的空插槽在 Vue 侧读不到，交给 :empty / :has 收口。
 * Vue 用法里空字符串是“有内容”，不能被这些规则收掉。
 */
.ef-media-card--custom-element {
  /* 插槽外层的壳不占位 */
  .ef-media-card__meta-tag,
  .ef-media-card__meta-category,
  .ef-media-card__meta-date {
    display: contents;
  }

  .ef-media-card__meta-tag:empty:not([data-filled]),
  .ef-media-card__meta-category:empty:not([data-filled]),
  .ef-media-card__meta-date:empty:not([data-filled]) {
    display: none;
  }

  /* 只剩装饰性的 // 时，整块 tech 收掉；带值的空字符串由 data-filled 保住 */
  .ef-media-card__meta-tech:not([data-filled]):not(
      :has(.ef-media-card__meta-category:not(:empty))
    ):not(:has(.ef-media-card__meta-date:not(:empty))) {
    display: none;
  }

  /*
   * 全角分隔先常驻在 DOM 里（light-DOM 槽位晚解析，$slots 读不到两侧有没有内容），
   * 只有类目和日期都非空时才显示。data-filled 也算有值：空字符串是调用方明确给的。
   */
  .ef-media-card__meta-sep {
    display: none;
  }

  .ef-media-card__meta-tech:has(
      .ef-media-card__meta-category:not(:empty),
      .ef-media-card__meta-category[data-filled]
    ):has(
      .ef-media-card__meta-date:not(:empty),
      .ef-media-card__meta-date[data-filled]
    )
    .ef-media-card__meta-sep {
    display: inline;
  }

  /* 行里既没有标签也没有类目/日期时，整行收掉 */
  .ef-media-card__meta:not([data-has-tag]):not([data-has-meta]):not(
      :has(.ef-media-card__meta-tag:not(:empty))
    ):not(:has(.ef-media-card__meta-category:not(:empty))):not(
      :has(.ef-media-card__meta-date:not(:empty))
    ) {
    display: none;
  }
}

.ef-media-card__title {
  margin-top: 0.375rem;
  font-size: var(--ef-text-base);
  /* 参考只有标题带 text-base 的 1.6；根不再写死，媒体槽里的文字跟随调用方上下文 */
  line-height: var(--ef-text-base--line-height, 1.6);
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
