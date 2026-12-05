<script lang="ts">
/*
 * ItemTooltipCard 的公开类型。
 *
 * 用法：
 *   <ItemTooltipCard :item="item" />
 *   <ItemTooltipCard :item="item" :render-link="renderLink" />
 *   <ItemTooltipCard :item="item" class-name="my-card" />
 *
 * ItemTooltipItem 是“物品详情数据”，不是组件：图标层、文案、获取途径都在里面。
 * 与 ItemIcon 的图层字段兼容，所以详情卡可以直接把物品对象交给 ItemIcon。
 */
import type { Component, StyleValue, VNode, VNodeChild } from "vue";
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

/** 链接渲染器收到的内容，对应参考的 href / className / children / aria-label。 */
export interface ItemTooltipLinkProps {
  /** 数据里的实际地址；路由组件应在这里映射成自己的 to。 */
  href: string;
  className: string;
  /** 详情入口的可访问名称；获取途径行不传。 */
  "aria-label"?: string;
  /** 链接内容（图标与文字），是节点而不是工厂，和参考的 ReactNode 一致。 */
  children: VNode[];
}

export type ItemTooltipLinkRenderer = (
  props: ItemTooltipLinkProps,
) => VNodeChild;

/** 运行时 props：只放组件自己的字段，Vue 编译期会据此生成运行时声明。 */
export interface ItemTooltipOwnProps {
  item: ItemTooltipItem;
  fontFamily?: string;
  /** 获取途径分节标题，默认“获取途径”。 */
  obtainLabel?: string;
  /**
   * 换成链接组件，只收到 href / class / aria-label。
   * RouterLink 这类要 to 的组件用 renderLink 映射，或传一个接收 href 的适配组件。
   */
  linkAs?: string | Component;
  /** 比 linkAs 更自由：可把 href 映射成 to，并补 target/rel/onClick。 */
  renderLink?: ItemTooltipLinkRenderer;
  /** 追加到卡片根节点的类名；Vue 里也可以直接用 class。 */
  className?: string;
}

/** 公开 props：style 交给 Vue 的 attr 透传，与根上的字体样式合并。 */
export type ItemTooltipCardProps = ItemTooltipOwnProps & {
  /** 追加到卡片根节点的内联样式；Vue 里也可以直接用 style。 */
  style?: StyleValue;
};
</script>

<script setup lang="ts">
/*
 * 物品详情卡：固定游戏灰配色，不随页面主题翻转。
 *
 * 用法：
 *   <ItemTooltipCard :item="item" />
 *   <ItemTooltipCard :item="item" obtain-label="来源" />
 *   <ItemTooltipCard :item="item" :render-link="renderLink" />
 *   <ItemTooltipCard :item="item" class-name="my-card" style="width: 320px" />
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
 * 链接：linkAs 只收 href / class / aria-label，接收 href 的链接组件可直接用；
 * RouterLink 这类只认 to 的组件请用 renderLink 映射，或包一层接收 href 的适配组件。
 * renderLink 的 children 是已渲染的节点数组，对应参考的 ReactNode。
 *
 * 纹理：默认是原创占位；使用方可用 --ef-game-item-tooltip-header /
 * --ef-game-item-tooltip-detail / --ef-game-item-tooltip-link-icon 换成自己的图。
 * 在任意祖先或卡片自身写 data-ef-game-images="off" 会关掉图片，退回代码画的纹理和箭头。
 */
import { computed, h, useSlots, type FunctionalComponent } from "vue";
import ItemIcon, { pickItemIconLayers } from "./ItemIcon.vue";

/* 运行时只注册自有字段；className 也在这里，style 走 $attrs，与 ItemCard 一致 */
const props = withDefaults(defineProps<ItemTooltipOwnProps>(), {
  obtainLabel: "获取途径",
  linkAs: "a",
});

interface LinkWrapperProps {
  href: string;
  className: string;
  ariaLabel?: string;
  linkAs: string | Component;
  renderLink?: ItemTooltipLinkRenderer;
}

/*
 * 链接统一出口：默认按 linkAs 渲染；renderLink 在场时整条链接交给它，
 * 这样 RouterLink 能把 href 映射成 to，也能补 target/rel/onClick。
 */
const LinkWrapper: FunctionalComponent<LinkWrapperProps> = (
  linkProps,
  { slots },
) => {
  const children = slots.default?.() ?? [];

  if (linkProps.renderLink) {
    return linkProps.renderLink({
      href: linkProps.href,
      className: linkProps.className,
      "aria-label": linkProps.ariaLabel,
      children,
    });
  }

  const linkAttributes = {
    href: linkProps.href,
    class: linkProps.className,
    "aria-label": linkProps.ariaLabel,
  };
  const linkSlots = { default: () => children };

  return h(linkProps.linkAs, linkAttributes, linkSlots);
};

LinkWrapper.props = [
  "href",
  "className",
  "ariaLabel",
  "linkAs",
  "renderLink",
];

const rarity = computed(() =>
  Number.isFinite(props.item.rarity)
    ? Math.min(6, Math.max(1, Math.trunc(props.item.rarity)))
    : 1,
);

/*
 * 详情卡不画底板和角标：主图区只要主体、覆盖和瓶内内容。
 * 先过 pickItemIconLayers 把脏数据里的非字符串层归一成空串，
 * 否则 ItemIcon 对 iconUrl 调 trim 会直接抛错。
 */
const layers = computed(() => ({
  ...pickItemIconLayers(props.item),
  iconBgUrl: "",
  iconMarkUrl: "",
}));

const obtainWays = computed(() => props.item.obtainWays ?? []);
const slots = useSlots();

/*
 * 插槽对象不是响应式的；必须在渲染时读，动态增删 #image 才会跟着更新。
 * ItemIcon 只认显式 image-slot，这里晚一拍会留下空图或陈旧适配器。
 */
function hasImageSlot() {
  return Boolean(slots.image);
}

const hasText = computed(
  () => Boolean(props.item.usage || props.item.description),
);
const hasObtain = computed(
  () => obtainWays.value.length > 0 || Boolean(props.item.noObtainWayHint),
);

/* 只追加 className；style 与 fontFamily 由模板上的 style 绑定合并 */
const rootClass = computed(() => [
  "ef-item-tooltip-card",
  props.className,
]);

const rootStyle = computed(() =>
  props.fontFamily ? { fontFamily: props.fontFamily } : undefined,
);

/* 详情入口由模板的 item.href 守卫；类名和可访问名一起交给链接渲染器 */
const detailLinkProps = computed(() => ({
  href: props.item.href ?? "",
  className: "ef-item-tooltip-card__detail-link",
  ariaLabel: props.item.name,
  linkAs: props.linkAs,
  renderLink: props.renderLink,
}));

/* 只有非空 href 才走链接；空串保持普通 div，不绑定 href 属性 */
function obtainRowProps(way: ItemTooltipObtainWay) {
  return way.href
    ? {
        href: way.href,
        className: "ef-item-tooltip-card__obtain-row",
        linkAs: props.linkAs,
        renderLink: props.renderLink,
      }
    : { class: "ef-item-tooltip-card__obtain-row" };
}

/* 获取图标同样收窄成字符串：脏数据里的数字/对象不能让 ItemIcon 抛错 */
function obtainIconLayers(way: ItemTooltipObtainWay) {
  return { iconUrl: typeof way.iconUrl === "string" ? way.iconUrl : "" };
}

/* 重复 id 也能各自渲染；索引只用于兜底 key */
function wayKey(way: { id?: string }, index: number) {
  return `${way.id ?? "way"}-${index}`;
}
</script>

<template>
  <article
    :class="rootClass"
    :style="rootStyle"
    :data-rarity="rarity"
  >
    <header class="ef-item-tooltip-card__header">
      <span
        aria-hidden="true"
        class="ef-item-tooltip-card__header-texture"
      />
      <h2>{{ item.name }}</h2>

      <!-- 详情入口：有地址才渲染链接；默认图可换，关图时退回方框箭头 -->
      <component
        :is="LinkWrapper"
        v-if="item.href"
        v-bind="detailLinkProps"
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
          :image-slot="hasImageSlot()"
        >
          <template v-if="hasImageSlot()" #image="image">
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
            :is="way.href ? LinkWrapper : 'div'"
            v-bind="obtainRowProps(way)"
          >
            <ItemIcon
              :layers="obtainIconLayers(way)"
              alt=""
              loading="eager"
              class="ef-item-tooltip-card__obtain-icon"
              :image-slot="hasImageSlot()"
            >
              <template #fallback>
                <slot name="obtain-fallback" :way="way">
                  <!-- 回退图标与参考的 package-search 一致：箱子 + 放大镜 -->
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M12 22V12M20.27 18.27 22 20" />
                    <path d="M21 10.498V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l.98-.559" />
                    <path d="M3.29 7 12 12l8.71-5M7.5 4.27l8.997 5.148" />
                    <circle cx="18.5" cy="16.5" r="2.5" />
                  </svg>
                </slot>
              </template>
              <template v-if="hasImageSlot()" #image="image">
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

/* 没有官方素材时用的原创链接图标占位 */
$link-icon-placeholder: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10.5 13.5 8.2 15.8a3.5 3.5 0 0 1-4.95-4.95l2.3-2.3'/%3E%3Cpath d='M13.5 10.5l2.3-2.3a3.5 3.5 0 0 1 4.95 4.95l-2.3 2.3'/%3E%3Cpath d='m9 15 6-6'/%3E%3C/svg%3E");

/*
 * 正文底图占位：64×252，上透明、下纸灰，按参考的九宫格切片。
 * 采样点取参考 detail.png 的 alpha 曲线（0/30/60/90/120/150/180/210/222），
 * 底色用 #d3d3d3：经 brightness(1.1) 后约 #e8e8e8，和参考纸底一致。
 */
$detail-texture-placeholder: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='252' viewBox='0 0 64 252'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d3d3d3' stop-opacity='0'/%3E%3Cstop offset='0.119' stop-color='%23d3d3d3' stop-opacity='0.039'/%3E%3Cstop offset='0.238' stop-color='%23d3d3d3' stop-opacity='0.161'/%3E%3Cstop offset='0.357' stop-color='%23d3d3d3' stop-opacity='0.357'/%3E%3Cstop offset='0.476' stop-color='%23d3d3d3' stop-opacity='0.604'/%3E%3Cstop offset='0.595' stop-color='%23d3d3d3' stop-opacity='0.843'/%3E%3Cstop offset='0.714' stop-color='%23d3d3d3' stop-opacity='0.957'/%3E%3Cstop offset='0.833' stop-color='%23d3d3d3'/%3E%3Cstop offset='1' stop-color='%23d3d3d3'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='252' fill='url(%23g)'/%3E%3C/svg%3E");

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
  /*
   * 游戏皮肤字体：先尝试 HarmonyOS，再回落到全库 sans 令牌。
   * 参考的最终 fallback 是 generic sans-serif；这里保留库字体约定，
   * 差异仅在未安装 HarmonyOS 时的中间 fallback，属全库字体策略。
   */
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

/*
 * 标题纹理替换点：--ef-game-item-tooltip-header 可换成使用方自己的图；
 * 没传时用原创斜线 + 光斑占位（NOTICE 不携带官方素材）。
 */
.ef-item-tooltip-card__header-texture {
  position: absolute;
  inset: 0;
  background: var(
      --ef-game-item-tooltip-header,
      repeating-linear-gradient(
        112deg,
        rgb(255 255 255 / 7%) 0 1px,
        transparent 1px 0.3125rem
      ),
      radial-gradient(
        70% 160% at 18% 0%,
        rgb(255 255 255 / 22%),
        transparent 62%
      )
    )
    center / 100% 100% no-repeat;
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

/*
 * 详情入口图标替换点：--ef-game-item-tooltip-link-icon 可换成使用方自己的图；
 * 没传时用 data: SVG 链接图标占位，关图时再退回方框箭头。
 */
.ef-item-tooltip-card__detail-link-icon {
  display: block;
  width: 2rem;
  height: 2rem;
  background: var(--ef-game-item-tooltip-link-icon, $link-icon-placeholder)
    center / contain no-repeat;
  pointer-events: none;
}

/* --- 主图区 -------------------------------------------------------- */

.ef-item-tooltip-card__body {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 16rem;
  background: var(--ef-game-item-tooltip-body-bg);
}

/*
 * 正文底图替换点：--ef-game-item-tooltip-detail 传九宫格图，按 222/8/14/8 切片；
 * 没传时用 64×252 的 SVG 渐变占位，和参考关图时的渐变起止一致。
 */
.ef-item-tooltip-card__detail-texture {
  position: absolute;
  inset: 3.75rem 0 0;
  border: solid transparent;
  border-width: 7.875rem 0.3125rem 0;
  border-image-source: var(
    --ef-game-item-tooltip-detail,
    $detail-texture-placeholder
  );
  border-image-slice: 222 8 14 8 fill;
  border-image-repeat: stretch;
  filter: brightness(1.1);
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

  /* 高对比模式用系统色剪影，不依赖图片本身的颜色 */
  .ef-item-tooltip-card__detail-link-icon {
    background: ButtonText;
    mask: var(--ef-game-item-tooltip-link-icon, $link-icon-placeholder)
      center / contain no-repeat;
  }
}

/*
 * 关掉官方图片：标题纹理不画；正文底图换成代码渐变；
 * 详情入口换成代码画的方框箭头。选择器同时覆盖卡片自身和任意祖先。
 */
.ef-item-tooltip-card__header-texture:is(
  [data-ef-game-images="off"],
  [data-ef-game-images="off"] *
) {
  display: none;
  background: none;
}

.ef-item-tooltip-card__detail-texture:is(
  [data-ef-game-images="off"],
  [data-ef-game-images="off"] *
) {
  border: 0;
  border-image: none;
  border-radius: 0 0 4px 4px;
  background: linear-gradient(
    to bottom,
    transparent,
    var(--ef-game-item-tooltip-card-bg) 7.875rem
  );
  background-origin: padding-box;
}

.ef-item-tooltip-card__detail-link-icon:is(
  [data-ef-game-images="off"],
  [data-ef-game-images="off"] *
) {
  background: none;
  border: 2px solid currentColor;
  border-radius: 2px;
}

.ef-item-tooltip-card__detail-link-icon:is(
    [data-ef-game-images="off"],
    [data-ef-game-images="off"] *
  )::before {
  display: block;
  width: 0.625rem;
  height: 0.625rem;
  margin: 0.5625rem 0 0 0.375rem;
  border: solid currentColor;
  border-width: 2px 2px 0 0;
  transform: rotate(45deg);
  content: "";
}

@media (forced-colors: active) {
  .ef-item-tooltip-card__detail-link-icon:is(
    [data-ef-game-images="off"],
    [data-ef-game-images="off"] *
  ) {
    background: none;
    mask: none;
  }
}
</style>
