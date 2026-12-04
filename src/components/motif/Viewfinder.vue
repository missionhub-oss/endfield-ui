<script lang="ts">
/* 公开类型：取景角臂长、四角读数与组件 Props。 */
export type ViewfinderSize = "sm" | "md";
export type ViewfinderCorner =
  | "topLeft"
  | "topRight"
  | "bottomLeft"
  | "bottomRight";
export type ViewfinderReadouts = Partial<Record<ViewfinderCorner, string | number>>;

export type ViewfinderProps = {
  /** 取景角的臂长：16px 或 24px。 */
  size?: ViewfinderSize;
  /** 正中放一个小准星，标出焦点。 */
  crosshair?: boolean;
  /** 挂上时取景角落位一次；默认不动。晚一点播用 --bracket-delay。 */
  animate?: boolean;
  /** 四角读数；比插槽优先级低。必须写真实数据，没有就不放。 */
  readouts?: ViewfinderReadouts;
};
</script>

<script setup lang="ts">
/*
 * 取景角：框住一张图、一片地图区域、一个焦点，标的是“范围”，不是选中。
 * 里面放被框住的内容；压在深色画面上时给它加 data-theme="dark"。
 *
 * 用法：
 *   <Viewfinder><img alt="地形图" src="…" /></Viewfinder>
 *   <Viewfinder size="md" crosshair :readouts="{ topLeft: '320 × 180' }">…</Viewfinder>
 *   <Viewfinder animate>…</Viewfinder>
 *
 * 取景角与准星是装饰，读数是真实信息、读屏读得到。
 * 只用在展示性的画面上，一屏一处。
 */
import { computed, useSlots } from "vue";

const props = withDefaults(
  defineProps<ViewfinderProps>(),
  { size: "sm", crosshair: false, animate: false },
);

const slots = useSlots();

const classes = computed(() => [
  "ef-viewfinder",
  `ef-viewfinder--${props.size}`,
]);

/* 插槽名用 kebab：topLeft → readout-top-left。 */
function slotName(corner: ViewfinderCorner) {
  return `readout-${corner.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`;
}

/* 0 也是有效读数，所以只排除 undefined。 */
function hasReadout(corner: ViewfinderCorner) {
  return slots[slotName(corner)] !== undefined || props.readouts?.[corner] !== undefined;
}
</script>

<template>
  <div :class="classes" :data-size="size">
    <slot />

    <!-- 取景角画在一个绝对定位的装饰层上，不占内容的位置。 -->
    <span
      class="ef-viewfinder__brackets"
      :class="{ 'is-animated': animate }"
      aria-hidden="true"
    />

    <svg
      v-if="crosshair"
      class="ef-viewfinder__crosshair"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 0v12M0 6h12" />
    </svg>

    <span
      v-if="hasReadout('topLeft')"
      class="ef-viewfinder__readout ef-viewfinder__readout--tl"
      data-corner="topLeft"
    ><slot name="readout-top-left">{{ readouts?.topLeft }}</slot></span>
    <span
      v-if="hasReadout('topRight')"
      class="ef-viewfinder__readout ef-viewfinder__readout--tr"
      data-corner="topRight"
    ><slot name="readout-top-right">{{ readouts?.topRight }}</slot></span>
    <span
      v-if="hasReadout('bottomLeft')"
      class="ef-viewfinder__readout ef-viewfinder__readout--bl"
      data-corner="bottomLeft"
    ><slot name="readout-bottom-left">{{ readouts?.bottomLeft }}</slot></span>
    <span
      v-if="hasReadout('bottomRight')"
      class="ef-viewfinder__readout ef-viewfinder__readout--br"
      data-corner="bottomRight"
    ><slot name="readout-bottom-right">{{ readouts?.bottomRight }}</slot></span>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 宿主只负责定位与文字色；画面本身由使用方给。 */
:where(.ef-viewfinder) {
  color: var(--ef-ink);
}

.ef-viewfinder {
  position: relative;

  &__brackets {
    position: absolute;
    inset: 0.75rem; /* 取景角离画面边缘 12px */
    color: currentColor;
    --bracket-color: currentColor;
    --bracket-offset: 0px;
    --bracket-width: 1.5px;
    --bracket-arm: 1rem; /* sm：16px */
    @include corner-brackets;

    pointer-events: none;
    user-select: none;

    &.is-animated::after {
      animation: ef-bracket-in var(--ef-duration-fast) var(--ef-ease-exit) both;
      animation-delay: var(--bracket-delay, 0s);
    }
  }

  &--md &__brackets {
    --bracket-arm: 1.5rem; /* md：24px */
  }

  /* 准星：画面正中一个 12px 的信号黄十字。 */
  &__crosshair {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0.75rem;
    height: 0.75rem;
    translate: -50% -50%;
    color: var(--ef-accent-ink);
    pointer-events: none;
    user-select: none;
  }

  /* 四角读数：真信息，读屏可读；不挡鼠标。 */
  &__readout {
    position: absolute;
    font-family: var(--ef-font-tech);
    font-size: var(--ef-text-xs);
    line-height: 1;
    color: var(--ef-ink-secondary);
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }

  &__readout--tl { top: 1.25rem; left: 1.25rem; }
  &__readout--tr { top: 1.25rem; right: 1.25rem; text-align: right; }
  &__readout--bl { bottom: 1.25rem; left: 1.25rem; }
  &__readout--br { right: 1.25rem; bottom: 1.25rem; text-align: right; }

  /* 强制色下背景图与准星会被系统抹掉，读数和内容保留。 */
  @media (forced-colors: active) {
    .ef-viewfinder__brackets,
    .ef-viewfinder__crosshair {
      display: none;
    }
  }

  /* 打印时取景角与准星是装饰，不该落在纸上；读数保留。 */
  @media print {
    .ef-viewfinder__brackets,
    .ef-viewfinder__crosshair {
      display: none;
    }
  }
}
</style>
