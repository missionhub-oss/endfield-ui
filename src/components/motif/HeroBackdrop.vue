<script setup lang="ts">
/*
 * 工业风英雄区背景母题：切角装甲面、地形等高线、工程蓝图弧线、角标与斜纹收边。
 *
 * 用法：
 *   <section class="hero">
 *     <HeroBackdrop />
 *     <div class="hero__content">...</div>
 *   </section>
 *   <HeroBackdrop :contour="false" :hatch="false" />
 *
 * 默认铺满最近的定位祖先（父容器需设 position: relative 与 overflow: clip），
 * 纯装饰不拦截指针；颜色全部继承 --ef-* 令牌，亮色、暗色与反色主题自动适配。
 */
import { computed, useAttrs, useId } from "vue";
import Hatch from "./Hatch.vue";
import Texture from "./Texture.vue";

defineOptions({ inheritAttrs: false });

withDefaults(
  defineProps<{
    /** 是否显示右下角等高线底纹。 */
    contour?: boolean;
    /** 是否显示左上、右下斜纹角块与底边斜纹条。 */
    hatch?: boolean;
    /** 是否显示 SVG 工业蓝图切面、扫描弧线与定位准星。 */
    blueprint?: boolean;
    /** 是否显示环境径向光晕与底部柔和过渡。 */
    ambient?: boolean;
  }>(),
  {
    contour: true,
    hatch: true,
    blueprint: true,
    ambient: true,
  },
);

const uid = useId(); // 多实例同屏渲染时隔离 SVG 渐变 ID
const slashId = `ef-hero-slash-${uid}`;
const accentLineId = `ef-hero-accent-line-${uid}`;
const facetLeftId = `ef-hero-facet-left-${uid}`;
const facetRightId = `ef-hero-facet-right-${uid}`;

const attrs = useAttrs();
const rootAttrs = computed(() => {
  const { class: _class, style: _style, "aria-hidden": _ariaHidden, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="rootAttrs"
    class="ef-hero-backdrop"
    :class="attrs.class"
    :style="attrs.style"
    aria-hidden="true"
  >
    <div class="ef-hero-backdrop__planes" />
    <Texture v-if="contour" variant="contour" class="ef-hero-backdrop__contour" />
    <Hatch v-if="hatch" class="ef-hero-backdrop__corner ef-hero-backdrop__corner--tl" />
    <Hatch v-if="hatch" class="ef-hero-backdrop__corner ef-hero-backdrop__corner--br" />

    <svg
      v-if="blueprint"
      class="ef-hero-backdrop__blueprint"
      viewBox="0 0 1440 810"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient :id="slashId" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
          <stop offset="35%" stop-color="currentColor" stop-opacity="0.16" />
          <stop offset="70%" stop-color="currentColor" stop-opacity="0.16" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="accentLineId" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="var(--ef-action)" stop-opacity="0" />
          <stop offset="45%" stop-color="var(--ef-action)" stop-opacity="0.48" />
          <stop offset="100%" stop-color="var(--ef-action)" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="facetLeftId" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.045" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="facetRightId" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.055" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- 切角工业结构面 -->
      <polygon points="0,0 520,0 380,220 0,220" :fill="`url(#${facetLeftId})`" />
      <polygon points="1020,0 1440,0 1440,340 1180,340" :fill="`url(#${facetRightId})`" />
      <polygon points="0,635 280,635 390,810 0,810" :fill="`url(#${facetLeftId})`" />

      <!-- 工程对角构图参考线 -->
      <line x1="-60" y1="680" x2="1520" y2="255" :stroke="`url(#${slashId})`" stroke-width="1" />
      <line x1="160" y1="840" x2="1480" y2="486" :stroke="`url(#${slashId})`" stroke-width="1" />
      <line x1="-40" y1="220" x2="540" y2="220" :stroke="`url(#${slashId})`" stroke-width="1" />
      <line x1="380" y1="220" x2="520" y2="0" stroke="currentColor" stroke-opacity="0.11" stroke-width="1" />
      <line x1="1020" y1="0" x2="1180" y2="340" stroke="currentColor" stroke-opacity="0.09" stroke-width="1" />
      <line x1="1180" y1="340" x2="1440" y2="340" stroke="currentColor" stroke-opacity="0.09" stroke-width="1" />

      <!-- 测绘弧线与刻度 -->
      <circle
        cx="1040"
        cy="410"
        r="470"
        stroke="currentColor"
        stroke-opacity="0.075"
        stroke-width="1"
        stroke-dasharray="4 10"
      />
      <circle cx="1040" cy="410" r="590" stroke="currentColor" stroke-opacity="0.055" stroke-width="1" />
      <path
        d="M 555 245 A 515 515 0 0 1 825 112"
        stroke="var(--ef-action)"
        stroke-opacity="0.34"
        stroke-width="1.5"
      />
      <path
        d="M 1295 700 A 515 515 0 0 1 920 804"
        stroke="currentColor"
        stroke-opacity="0.14"
        stroke-width="1.5"
      />

      <!-- 信号强调基准线 -->
      <line x1="68" y1="635" x2="364" y2="635" :stroke="`url(#${accentLineId})`" stroke-width="1.5" />
      <rect x="68" y="632" width="22" height="4" fill="var(--ef-action)" fill-opacity="0.85" />
      <rect x="96" y="632" width="6" height="4" fill="var(--ef-action)" fill-opacity="0.45" />

      <!-- 四角取景折角 -->
      <path d="M 40 76 L 40 40 L 76 40" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
      <path d="M 1400 76 L 1400 40 L 1364 40" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
      <path d="M 40 734 L 40 770 L 76 770" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
      <path d="M 1400 734 L 1400 770 L 1364 770" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />

      <!-- 结构交点定位准星 -->
      <g stroke="currentColor" stroke-opacity="0.24" stroke-width="1">
        <path d="M 380 213 V 227 M 373 220 H 387" />
        <path d="M 1180 333 V 347 M 1173 340 H 1187" />
        <path d="M 280 628 V 642 M 273 635 H 287" />
      </g>
      <g stroke="var(--ef-action)" stroke-opacity="0.72" stroke-width="1.25">
        <path d="M 548 164 V 176 M 542 170 H 554" />
        <path d="M 1344 134 V 146 M 1338 140 H 1350" />
      </g>
    </svg>

    <div v-if="ambient" class="ef-hero-backdrop__ambient" />
    <Hatch v-if="hatch" class="ef-hero-backdrop__strip" />
  </div>
</template>

<style scoped lang="scss">
/* 默认铺满最近的定位祖先；零特异性方便调用方覆盖定位 */
:where(.ef-hero-backdrop) {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.ef-hero-backdrop {
  pointer-events: none;
  user-select: none;
  overflow: hidden;
  color: var(--ef-ink);

  @media (forced-colors: active), print {
    display: none;
  }
}

.ef-hero-backdrop__planes {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      118deg,
      color-mix(in srgb, var(--ef-surface-muted) 68%, transparent) 0%,
      color-mix(in srgb, var(--ef-surface-muted) 26%, transparent) 32%,
      transparent 32.15%
    ),
    linear-gradient(
      -26deg,
      color-mix(in srgb, var(--ef-ink) 3.2%, transparent) 0%,
      color-mix(in srgb, var(--ef-ink) 1.4%, transparent) 22%,
      transparent 22.15%
    );
}

.ef-hero-backdrop__contour {
  --contour-color: color-mix(in srgb, var(--ef-ink) 11%, transparent);
  --contour-size: clamp(32rem, 52vw, 56rem);
  --contour-position: 100% 100%;
}

.ef-hero-backdrop__corner {
  position: absolute;
  --hatch-color: color-mix(in srgb, var(--ef-ink) 6.5%, transparent);
  --hatch-width: 1.5px;
}

.ef-hero-backdrop__corner--tl {
  top: 0;
  left: 0;
  width: clamp(14rem, 26vw, 24rem);
  height: clamp(6rem, 12vw, 11rem);
  clip-path: polygon(0 0, 100% 0, 72% 100%, 0 100%);
  opacity: 0.72;
}

.ef-hero-backdrop__corner--br {
  right: 0;
  bottom: 0.625rem;
  width: clamp(12rem, 22vw, 22rem);
  height: clamp(4.5rem, 8vw, 7.5rem);
  clip-path: polygon(28% 0, 100% 0, 100% 100%, 0 100%);
  opacity: 0.65;
}

.ef-hero-backdrop__blueprint {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.ef-hero-backdrop__ambient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      ellipse 46% 56% at 74% 46%,
      color-mix(in srgb, var(--ef-action) 7.5%, transparent),
      transparent 70%
    ),
    linear-gradient(
      to bottom,
      transparent 0%,
      transparent 84%,
      color-mix(in srgb, var(--ef-surface-raised) 56%, transparent) 100%
    );
}

.ef-hero-backdrop__strip {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 0.625rem;
  border-top: 1px solid color-mix(in srgb, var(--ef-line) 85%, transparent);
  --hatch-color: color-mix(in srgb, var(--ef-ink) 8%, transparent);
}
</style>
