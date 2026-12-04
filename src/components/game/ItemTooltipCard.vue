<script lang="ts">
/*
 * ItemTooltipCard 的公开类型。
 *
 * ItemTooltipItem 是“物品详情数据”，不是组件：图标层、文案、获取途径都在里面。
 * 与 ItemIcon 的图层字段兼容，所以详情卡可以直接把物品对象交给 ItemIcon。
 */
import type { Component } from "vue";
import type { ItemIconLayers } from "./ItemIcon.vue";

export interface ItemTooltipObtainWay {
  id?: string;
  name: string;
  iconUrl?: string;
  href?: string;
}

export interface ItemTooltipItem extends ItemIconLayers {
  name: string;
  rarity: number;
  category?: string;
  usage?: string;
  description?: string;
  /** 实际 URL，由使用方转换自己的文章或路由地址。 */
  href?: string;
  obtainWays?: readonly ItemTooltipObtainWay[];
  noObtainWayHint?: string;
}

export interface ItemTooltipCardProps {
  item: ItemTooltipItem;
  fontFamily?: string;
  /** 获取途径分节标题，默认“获取途径”。 */
  obtainLabel?: string;
  /** 换成路由库的链接组件，例如 RouterLink。 */
  linkAs?: string | Component;
}
</script>

<script setup lang="ts">
/*
 * 物品详情卡：固定游戏灰配色，不随页面主题翻转。
 *
 * 用法：
 *   <ItemTooltipCard :item="item" />
 *   <ItemTooltipCard :item="item" obtain-label="来源" />
 *   <ItemTooltipCard :item="item" link-as="RouterLink" />
 *
 * 结构：稀有度标题带 → 深灰主图区（分类、装饰线、分层图标、彩色条、说明）
 *       → 获取途径列表。没有获取信息时整节不出现。
 *
 * 槽位：
 *   #text              所有正文的富文本出口（作用域：text / field）
 *   #header-link-icon  标题右侧详情入口
 *   #obtain-fallback   获取途径没有图标时的回退（作用域：way）
 *   #image             透传给 ItemIcon
 *
 * 官方纹理全部换成 CSS：标题纹理是斜线 + 光斑，正文底纹是渐隐 + 细网。
 */
import { computed, useSlots } from "vue";
import ItemIcon from "./ItemIcon.vue";

const props = withDefaults(
  defineProps<{
    item: ItemTooltipItem;
    fontFamily?: string;
    obtainLabel?: string;
    linkAs?: string | Component;
  }>(),
  { obtainLabel: "获取途径", linkAs: "a" },
);

const rarity = computed(() =>
  Number.isFinite(props.item.rarity)
    ? Math.min(6, Math.max(1, Math.trunc(props.item.rarity)))
    : 1,
);

/* 详情卡不画底板和角标：主图区只要主体、覆盖和瓶内内容 */
const layers = computed(() => ({
  ...props.item,
  iconBgUrl: "",
  iconMarkUrl: "",
}));

const obtainWays = computed(() => props.item.obtainWays ?? []);
const slots = useSlots();
const hasImageSlot = computed(() => Boolean(slots.image));
const hasText = computed(
  () => Boolean(props.item.usage || props.item.description),
);
const hasObtain = computed(
  () => obtainWays.value.length > 0 || Boolean(props.item.noObtainWayHint),
);

const rootStyle = computed(() =>
  props.fontFamily ? { fontFamily: props.fontFamily } : undefined,
);

/* 重复 id 也能各自渲染；索引只用于兜底 key */
function wayKey(way: { id?: string }, index: number) {
  return `${way.id ?? "way"}-${index}`;
}
</script>

<template>
  <article
    class="ef-item-tooltip-card"
    :style="rootStyle"
    :data-rarity="rarity"
  >
    <header class="ef-item-tooltip-card__header">
      <span
        aria-hidden="true"
        class="ef-item-tooltip-card__header-texture"
      />
      <h2>{{ item.name }}</h2>

      <!-- 详情入口：默认画一个方框箭头；使用方可以换成自己的图标 -->
      <component
        :is="item.href ? linkAs : 'span'"
        v-if="item.href"
        :href="item.href"
        class="ef-item-tooltip-card__detail-link"
        :aria-label="item.name"
      >
        <slot name="header-link-icon">
          <span
            aria-hidden="true"
            class="ef-item-tooltip-card__detail-link-icon"
          />
        </slot>
      </component>
    </header>

    <div class="ef-item-tooltip-card__body">
      <span
        aria-hidden="true"
        class="ef-item-tooltip-card__detail-texture"
      />

      <div class="ef-item-tooltip-card__hero">
        <p class="ef-item-tooltip-card__category">{{ item.category }}</p>
        <span aria-hidden="true" class="ef-item-tooltip-card__marker" />
        <span aria-hidden="true" class="ef-item-tooltip-card__barcode" />

        <ItemIcon
          :layers="layers"
          :alt="item.name"
          loading="eager"
          class="ef-item-tooltip-card__icon"
          :image-slot="hasImageSlot"
        >
          <template #image="image">
            <slot name="image" v-bind="image" />
          </template>
        </ItemIcon>
      </div>

      <!-- 三条细色带：游戏详情卡右边缘的识别色 -->
      <span
        aria-hidden="true"
        class="ef-item-tooltip-card__color-strip"
      />

      <div v-if="hasText" class="ef-item-tooltip-card__text">
        <p v-if="item.usage">
          <slot name="text" :text="item.usage" field="usage">
            {{ item.usage }}
          </slot>
        </p>
        <p v-if="item.description" class="ef-item-tooltip-card__description">
          <slot name="text" :text="item.description" field="description">
            {{ item.description }}
          </slot>
        </p>
      </div>
    </div>

    <section v-if="hasObtain" :aria-label="obtainLabel">
      <h3 class="ef-item-tooltip-card__obtain-title">{{ obtainLabel }}</h3>
      <ul class="ef-item-tooltip-card__obtain-list">
        <li v-for="(way, index) in obtainWays" :key="wayKey(way, index)">
          <component
            :is="way.href ? linkAs : 'div'"
            :href="way.href"
            class="ef-item-tooltip-card__obtain-row"
          >
            <ItemIcon
              :layers="{ iconUrl: way.iconUrl ?? '' }"
              alt=""
              loading="eager"
              class="ef-item-tooltip-card__obtain-icon"
              :image-slot="hasImageSlot"
            >
              <template #fallback>
                <slot name="obtain-fallback" :way="way">
                  <!-- 回退图标：一个等距箱子，和游戏里的来源标记同义 -->
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M21 8.5v7a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 15.5v-7a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8.5Z" />
                    <path d="m3.3 7.2 8.7 5 8.7-5M12 22V12" />
                  </svg>
                </slot>
              </template>
              <template #image="image">
                <slot name="image" v-bind="image" />
              </template>
            </ItemIcon>

            <span class="ef-item-tooltip-card__obtain-name">
              <slot name="text" :text="way.name" field="obtain">
                {{ way.name }}
              </slot>
            </span>

            <!-- 有链接的获取途径才画双箭头；纯文本行不画 -->
            <svg
              v-if="way.href"
              aria-hidden="true"
              class="ef-item-tooltip-card__chevrons"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="m6 17 5-5-5-5m7 10 5-5-5-5" />
            </svg>
          </component>
        </li>
      </ul>

      <p v-if="item.noObtainWayHint" class="ef-item-tooltip-card__obtain-hint">
        <slot name="text" :text="item.noObtainWayHint" field="obtain-hint">
          {{ item.noObtainWayHint }}
        </slot>
      </p>
    </section>
  </article>
</template>

<style scoped lang="scss">
@use "./rarity" as *;

/*
 * 固定游戏灰：所有颜色都在根上声明成变量，主题切换不参与。
 * 标题的稀有度色由 _rarity 混入按 data-rarity 覆盖。
 */
.ef-item-tooltip-card {
  --ef-game-item-tooltip-card-bg: #cdcdcb;
  --ef-game-item-tooltip-body-bg: #2e3234;
  --ef-game-item-tooltip-ink: #555651;
  --ef-game-item-tooltip-muted: #70716d;
  --ef-game-item-tooltip-heading: #bdbebb;
  --ef-game-item-tooltip-rule: #a4a5a1;
  --ef-game-item-tooltip-row: #f6f5f3;
  --ef-game-item-tooltip-row-hover: #e3e4df;
  --ef-game-item-tooltip-chevron: #a1a39d;

  @include rarity-vars(--ef-game-item-tooltip-rarity);

  container-type: inline-size;
  isolation: isolate;
  overflow: hidden;
  border-radius: 2px;
  background: var(--ef-game-item-tooltip-card-bg);
  color: var(--ef-game-item-tooltip-ink);
  font-family: "HarmonyOS Sans SC", "HarmonyOS Sans", var(--ef-font-sans);
  font-weight: 500;
  font-synthesis: none;
  text-align: left;
  color-scheme: light;
  box-shadow:
    0 20px 25px -5px rgb(0 0 0 / 10%),
    0 8px 10px -6px rgb(0 0 0 / 10%);
}

.ef-item-tooltip-card *,
.ef-item-tooltip-card *::before,
.ef-item-tooltip-card *::after {
  box-sizing: border-box;
}

.ef-item-tooltip-card p,
.ef-item-tooltip-card h2,
.ef-item-tooltip-card h3 {
  margin: 0;
  overflow-wrap: anywhere;
}

/* 链接默认继承文字色；具体焦点环由各自规则给 */
.ef-item-tooltip-card :is(a) {
  color: inherit;
  text-decoration: none;
}

/* --- 标题带 -------------------------------------------------------- */

.ef-item-tooltip-card__header {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 3rem;
  overflow: hidden;
  padding: 0.5rem 1.25rem;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ef-game-item-tooltip-rarity) 78%, #303234) 0%,
    color-mix(in srgb, var(--ef-game-item-tooltip-rarity) 78%, #4b415a) 45%,
    color-mix(in srgb, var(--ef-game-item-tooltip-rarity) 78%, #8e8b85) 100%
  );
  color: #fff;
}

.ef-item-tooltip-card__header h2 {
  position: relative;
  flex: 1;
  min-width: 0;
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.25;
}

/* 官方标题纹理的代码替身：细斜线 + 左上光斑 */
.ef-item-tooltip-card__header-texture {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      112deg,
      rgb(255 255 255 / 7%) 0 1px,
      transparent 1px 0.3125rem
    ),
    radial-gradient(
      70% 160% at 18% 0%,
      rgb(255 255 255 / 22%),
      transparent 62%
    );
  opacity: 0.78;
  pointer-events: none;
}

.ef-item-tooltip-card__detail-link {
  position: relative;
  flex-shrink: 0;
  border-radius: 2px;
  transition: opacity 150ms;
}

.ef-item-tooltip-card__detail-link:hover {
  opacity: 0.75;
}

.ef-item-tooltip-card__detail-link:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

/* 方框箭头：设计规范在关掉图片时用的同一种画法 */
.ef-item-tooltip-card__detail-link-icon {
  display: block;
  width: 2rem;
  height: 2rem;
  border: 2px solid currentColor;
  border-radius: 2px;
  pointer-events: none;
}

.ef-item-tooltip-card__detail-link-icon::before {
  display: block;
  width: 0.625rem;
  height: 0.625rem;
  margin: 0.5625rem 0 0 0.375rem;
  border: solid currentColor;
  border-width: 2px 2px 0 0;
  transform: rotate(45deg);
  content: "";
}

/* --- 主图区 -------------------------------------------------------- */

.ef-item-tooltip-card__body {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 16rem;
  background: var(--ef-game-item-tooltip-body-bg);
}

/* 正文底纹：从深灰往下渐隐到纸灰，再叠一层细网 */
.ef-item-tooltip-card__detail-texture {
  position: absolute;
  inset: 3.75rem 0 0;
  background:
    linear-gradient(
      to bottom,
      transparent 0 2.5rem,
      var(--ef-game-item-tooltip-card-bg) 7.875rem
    ),
    repeating-linear-gradient(
      115deg,
      rgb(0 0 0 / 2.5%) 0 1px,
      transparent 1px 0.375rem
    );
  pointer-events: none;
}

.ef-item-tooltip-card__hero {
  position: relative;
  min-height: 10rem;
  padding: 0.5rem 1.25rem 0;
}

.ef-item-tooltip-card__category {
  position: relative;
  z-index: 1;
  max-width: 58%;
  color: #aeb1aa;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5;
}

.ef-item-tooltip-card__marker {
  display: block;
  width: 5rem;
  height: 2.5rem;
  margin-top: 0.75rem;
  border-left: 2px solid #72756e;
  opacity: 0.35;
}

.ef-item-tooltip-card__barcode {
  display: block;
  width: 6rem;
  height: 6px;
  margin-top: 0.25rem;
  background: repeating-linear-gradient(
    90deg,
    #aeb1aa 0 5px,
    transparent 5px 7px
  );
  opacity: 0.35;
}

.ef-item-tooltip-card .ef-item-tooltip-card__icon {
  position: absolute;
  top: -2.25rem;
  right: 0.5rem;
  width: 11rem;
  height: 11rem;
  filter: drop-shadow(0 4px 4px rgb(0 0 0 / 15%));
  pointer-events: none;
}

/* 图标只负责看，不接指针；内部图层也不响应 */
.ef-item-tooltip-card__icon :deep(img) {
  pointer-events: none;
}

.ef-item-tooltip-card__color-strip {
  position: absolute;
  top: 0.5rem;
  right: 0;
  width: 4px;
  height: 3rem;
  background: linear-gradient(
    180deg,
    #00ffa2 0 33.333%,
    #ff00f0 33.333% 66.667%,
    #fffa00 66.667% 100%
  );
  pointer-events: none;
}

.ef-item-tooltip-card__text {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.5rem 1.25rem 0.75rem;
  font-size: 0.875rem;
  line-height: 1.375;
  white-space: pre-wrap;
}

.ef-item-tooltip-card__description {
  color: var(--ef-game-item-tooltip-muted);
}

/* --- 获取途径 ------------------------------------------------------ */

.ef-item-tooltip-card__obtain-title {
  padding: 0.375rem 1.25rem;
  border-top: 2px solid var(--ef-game-item-tooltip-rule);
  background: var(--ef-game-item-tooltip-heading);
  text-align: center;
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1.5rem;
}

.ef-item-tooltip-card__obtain-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ef-item-tooltip-card__obtain-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.25rem;
  padding: 0.5rem 1.25rem;
  border-top: 1px solid var(--ef-game-item-tooltip-rule);
  background: var(--ef-game-item-tooltip-row);
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.25rem;
}

a.ef-item-tooltip-card__obtain-row {
  transition: background-color 150ms;
}

a.ef-item-tooltip-card__obtain-row:hover {
  background: var(--ef-game-item-tooltip-row-hover);
}

a.ef-item-tooltip-card__obtain-row:focus-visible {
  outline: 2px solid #525350;
  outline-offset: -2px;
}

.ef-item-tooltip-card__obtain-icon {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
}

/* 有图标时压成深灰剪影，和文字同一层级 */
.ef-item-tooltip-card__obtain-icon :deep(img) {
  filter: brightness(0);
  opacity: 0.65;
}

.ef-item-tooltip-card__obtain-icon :deep(svg) {
  display: block;
  width: 1.25rem;
  height: 1.25rem;
}

.ef-item-tooltip-card__obtain-name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.ef-item-tooltip-card__chevrons {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  color: var(--ef-game-item-tooltip-chevron);
}

.ef-item-tooltip-card__obtain-hint {
  padding: 0.5rem 1.25rem;
  border-top: 1px solid var(--ef-game-item-tooltip-rule);
  font-size: 0.875rem;
}

/* 窄容器里主图按比例缩，分类文字让出图标宽度 */
@container (max-width: 319px) {
  .ef-item-tooltip-card .ef-item-tooltip-card__icon {
    width: min(11rem, 55cqw);
    height: min(11rem, 55cqw);
  }

  .ef-item-tooltip-card__category {
    max-width: max(3rem, calc(100cqw - min(11rem, 55cqw) - 1.75rem));
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-item-tooltip-card a {
    transition: none;
  }
}

/* 高对比模式：底色全部交给系统，装饰纹理不画 */
@media (forced-colors: active) {
  .ef-item-tooltip-card {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
    box-shadow: none;
  }

  .ef-item-tooltip-card__header,
  .ef-item-tooltip-card__body,
  .ef-item-tooltip-card__obtain-title,
  .ef-item-tooltip-card__obtain-row {
    background: Canvas;
    color: CanvasText;
  }

  .ef-item-tooltip-card__header-texture,
  .ef-item-tooltip-card__detail-texture,
  .ef-item-tooltip-card__marker,
  .ef-item-tooltip-card__barcode,
  .ef-item-tooltip-card__color-strip {
    display: none;
  }

  .ef-item-tooltip-card__category,
  .ef-item-tooltip-card__description,
  .ef-item-tooltip-card__chevrons {
    color: CanvasText;
  }
}
</style>
