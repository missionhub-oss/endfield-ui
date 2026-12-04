<script lang="ts">
export type DataRowTone = "neutral" | "info" | "accent" | "danger";
</script>

<script setup lang="ts">
/*
 * 数据行带里的一行：名称、走势、当前值、参考值。
 *
 * 用法：
 *   <DataRow name="钢材" :series="[42, 58, 51, 77]" value="+128"
 *     tone="info" reference="+140" category-color="var(--ef-special)" />
 *   <DataRow name="滤芯" value="−212" tone="danger"
 *     :favorite="on" @favorite-change="toggle" />
 *
 * 每一行是一个局部暗色主题；收藏同时传 favorite 和 onFavoriteChange（或监听
 * favorite-change）才是按钮，只传 favorite 是静态标记。
 *
 * 原生自定义元素看不到宿主上的 addEventListener 监听器，所以 <ef-data-row> 只要
 * 给了 favorite 就渲染收藏按钮，点击派发 favorite-change 的 CustomEvent，detail
 * 是 [favorite]；也可以设置元素的 onFavoriteChange 属性，组件会直接调用它。
 */
import { computed, getCurrentInstance, inject } from "vue";
import Sparkline from "./Sparkline.vue";
import {
  dataRowLayoutKey,
  type DataRowLayout,
} from "./DataRowList.vue";

const props = withDefaults(
  defineProps<{
    /** 这一行的名称；#name 优先。 */
    name?: string | number;
    /** 左缘的类目色条：一个 CSS 颜色值，通常传令牌变量。 */
    categoryColor?: string;
    /** 收藏。Vue 里只传它是静态标记；同时传 onFavoriteChange（或监听 favorite-change）才是按钮。原生元素给了它就算按钮。 */
    favorite?: boolean;
    /** 收藏切换的回调；也可以监听 favorite-change 事件。 */
    onFavoriteChange?: (favorite: boolean) => void;
    /** 收藏按钮的可访问名称，默认“收藏”。 */
    favoriteLabel?: string;
    /** 走势：一串数值，画成行内的小型面积图。 */
    series?: readonly number[];
    /** 当前值。正负号连同数值一起传：颜色之外还要有符号。 */
    value?: string | number;
    /** 当前值的含义：info 产出、accent 消耗、danger 异常、neutral 不表态。 */
    tone?: DataRowTone;
    /** 参考值（理论值、上限）。 */
    reference?: string | number;
  }>(),
  { favorite: undefined, favoriteLabel: "收藏", tone: "neutral" },
);

const emit = defineEmits<{
  /** 收藏切换了；原生自定义元素里对应 favorite-change 的 CustomEvent。 */
  "favorite-change": [favorite: boolean];
}>();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const instance = getCurrentInstance() as unknown as {
  isCE?: boolean;
} | null;
const layout = inject(
  dataRowLayoutKey,
  computed<DataRowLayout>(() => ({ trend: false, reference: false })),
);

const hasFavorite = computed(
  () => props.favorite !== undefined || props.onFavoriteChange !== undefined,
);
/* 原生自定义元素无法从宿主反查 addEventListener 的监听器；那边给了 favorite 就按可切换渲染 */
const favoriteIsButton = computed(
  () =>
    props.onFavoriteChange !== undefined ||
    (Boolean(instance?.isCE) && props.favorite !== undefined),
);
const categoryStyle = computed<Record<string, string> | undefined>(() =>
  props.categoryColor ? { "--data-row-category": props.categoryColor } : undefined,
);

/* 走势交给 Sparkline：它自己负责进入视口时的擦入和色调 */
const trendSeries = computed<readonly number[]>(() => props.series ?? []);
const hasTrend = computed(() => trendSeries.value.length > 1);

function toggleFavorite() {
  const next = !(props.favorite ?? false);
  emit("favorite-change", next);
  /* 原生自定义元素把 emit 换成了派发 CustomEvent，属性回调不会被 Vue 自己调 */
  if (instance?.isCE) props.onFavoriteChange?.(next);
}
</script>

<template>
  <div
    class="ef-data-row"
    role="row"
    data-theme="dark"
    :data-tone="tone"
    :data-favorite="favorite ? '' : undefined"
    :style="categoryStyle"
  >
    <span
      v-if="categoryColor"
      class="ef-data-row__category"
      data-category=""
      aria-hidden="true"
    />

    <div class="ef-data-row__name" role="rowheader">
      <button
        v-if="favoriteIsButton"
        type="button"
        class="ef-data-row__favorite"
        :aria-label="favoriteLabel"
        :aria-pressed="favorite ?? false"
        @click="toggleFavorite"
      >
        <span
          class="ef-data-row__dot"
          :class="favorite ? 'is-on' : 'is-off'"
        />
      </button>
      <span
        v-else-if="hasFavorite"
        class="ef-data-row__dot"
        :class="favorite ? 'is-on' : 'is-off'"
        aria-hidden="true"
      />
      <span class="ef-data-row__name-text">
        <slot name="name">{{ name }}</slot>
        <span v-if="favorite && !favoriteIsButton" class="ef-data-row__spoken">
          （已收藏）
        </span>
      </span>
    </div>

    <div v-if="layout.trend" class="ef-data-row__trend" role="cell">
      <Sparkline
        v-if="hasTrend"
        class="ef-data-row__spark"
        :data="trendSeries"
        :tone="tone === 'danger' ? 'danger' : 'info'"
      />
    </div>

    <div class="ef-data-row__value" role="cell">
      <slot name="value">{{ value }}</slot>
    </div>

    <div v-if="layout.reference" class="ef-data-row__reference" role="cell">
      <slot name="reference">{{ reference }}</slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-data-row {
  position: relative;
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  column-gap: 1rem;
  min-height: 2.75rem;
  padding-left: 1rem;
  padding-right: 0.75rem;
  /* 参考的行没有自己的行高，继承页面默认 1.5；画布固定了 1.25，这里还原 */
  line-height: 1.5;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
}

.ef-data-row__category {
  position: absolute;
  inset-block: 0;
  left: 0;
  width: 0.25rem;
  background: var(--data-row-category);
}

.ef-data-row__name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.625rem;
}

.ef-data-row__name-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-data-row__favorite {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 9999px;
  @include focus-ring;

  /* 圆只有 16px，点击区用伪元素向外补到 36px */
  &::after {
    content: "";
    position: absolute;
    inset: -0.625rem;
  }
}

.ef-data-row__dot {
  display: block;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  border-radius: 9999px;
}

/* 未收藏是一个空心的圆环：形状也不同，不只靠颜色 */
.ef-data-row__dot.is-off { border: 2px solid var(--ef-ink-tertiary); }
.ef-data-row__dot.is-on { background: var(--ef-action); }

.ef-data-row__trend {
  display: none;
  height: 2rem;
}

.ef-data-row__spark {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* 参考的擦入是 ease-out；Sparkline 默认 ease，这里只把行内这一处曲线校准 */
.ef-data-row__trend :deep(.ef-sparkline--playing) {
  animation-timing-function: var(--ef-ease-exit);
}

.ef-data-row__value,
.ef-data-row__reference {
  text-align: right;
  font-family: var(--ef-font-tech);
  white-space: nowrap;
  @include tabular;
}

.ef-data-row__value {
  font-weight: 700;
  color: var(--ef-ink);
}

.ef-data-row__reference { color: var(--ef-ink-secondary); }

.ef-data-row[data-tone="info"] .ef-data-row__value { color: var(--ef-info); }
.ef-data-row[data-tone="accent"] .ef-data-row__value { color: var(--ef-accent-ink); }
.ef-data-row[data-tone="danger"] .ef-data-row__value { color: var(--ef-danger); }

.ef-data-row__reference { display: none; }

@container (min-width: 24rem) {
  .ef-data-row__reference { display: block; }
}

@container (min-width: 32rem) {
  .ef-data-row__trend { display: block; }
}

.ef-data-row__spoken { @include sr-only; }

@media (forced-colors: active) {
  /* 实心圆在高对比模式下底色会被系统换掉，改用系统的“选中”色 */
  .ef-data-row__dot.is-on { background: Highlight; }

  .ef-data-row[data-tone] .ef-data-row__value { color: CanvasText; }
}
</style>
