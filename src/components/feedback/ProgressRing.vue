<script lang="ts">
/*
 * ProgressRing 的公开类型：业务 props 之外，原生 div 属性
 * （aria-label、id、style、事件等）也在类型里；
 * 运行时它们经 $attrs 直接落到根节点。
 */
import type { HTMLAttributes } from "vue";

/** 组件自己的 props；原生属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type ProgressRingOwnProps = {
  /** 当前值。不传就是不确定进度：一段弧匀速旋转。 */
  value?: number;
  /** 最大值，默认 100。 */
  max?: number;
  /** 直径，像素，默认 48。 */
  size?: number;
  /** 线宽，像素，缺省取直径的 9%。 */
  thickness?: number;
  /** 在中心显示百分比的数值，不带 `%`。 */
  showValue?: boolean;
};

export type ProgressRingProps = ProgressRingOwnProps &
  Omit<HTMLAttributes, "children">;
</script>

<script setup lang="ts">
/*
 * 进度环：细圆环轨道 + 从 12 点方向顺时针的黄弧。
 * 用在紧凑的位置，或者围住一个头像、图标。
 *
 * 用法：
 *   <ProgressRing :value="64" show-value aria-label="同步进度" />
 *   <ProgressRing :size="72" :value="64" show-value aria-label="大号" />
 *   <ProgressRing :value="72" aria-label="甲组的进度">
 *     <span class="avatar">甲</span>
 *   </ProgressRing>
 *   <ProgressRing aria-label="正在连接" />          不传 value 就是不确定进度
 *
 * 传了默认插槽就显示它，不显示中间的数值。需要名称时传 aria-label。
 */
import { computed, getCurrentInstance, useSlots } from "vue";

const props = withDefaults(defineProps<ProgressRingOwnProps>(), {
  max: 100,
  size: 48,
  showValue: false,
});

const slots = useSlots();

/*
 * 中心盒子只在有内容时落 DOM，和参考一致。原生自定义元素把插槽编译成
 * <slot> 占位，setup 里 $slots 读不到内容，那边只能保留容器，交给 :empty 收口。
 */
/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

/* 线宽最小 2px：再细在高分屏上也看不清 */
const stroke = computed(() => props.thickness ?? Math.max(2, Math.round(props.size * 0.09)));
const radius = computed(() => (props.size - stroke.value) / 2);
const circumference = computed(() => 2 * Math.PI * radius.value);

const indeterminate = computed(() => props.value === undefined); // 不传值 = 不知道进度
const current = computed(() =>
  indeterminate.value ? 0 : Math.min(Math.max(props.value as number, 0), props.max),
); // 夹在 0 与 max 之间
const ratio = computed(() => (props.max > 0 ? current.value / props.max : 0));
const centerSize = computed(() => Math.round(props.size * 0.3)); // 中心数字跟着直径缩放

/*
 * 没有插槽也不显示数值时不落中心盒子，和参考“无内容就不建 span”一致；
 * 自定义元素要等晚到的插槽，保留容器由 :empty 收口。
 */
const hasCenter = computed(
  () =>
    isCustomElement ||
    slots.default !== undefined ||
    (props.showValue && !indeterminate.value),
);
</script>

<template>
  <div
    role="progressbar"
    :aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="indeterminate ? undefined : current"
    class="ef-progress-ring"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <!-- 整张图逆时针转 90°，弧的起点就落在 12 点方向 -->
    <svg
      :width="size"
      :height="size"
      :viewBox="`0 0 ${size} ${size}`"
      aria-hidden="true"
      focusable="false"
      class="ef-progress-ring__svg"
    >
      <circle
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        fill="none"
        :stroke-width="stroke"
        class="ef-progress-ring__track"
      />

      <!-- 不确定：一段四分之一的弧在转 -->
      <template v-if="indeterminate">
        <circle
          :cx="size / 2"
          :cy="size / 2"
          :r="radius"
          fill="none"
          :stroke-width="stroke"
          :stroke-dasharray="`${circumference / 4} ${circumference}`"
          class="ef-progress-ring__arc ef-progress-ring__arc--spin"
        />
        <!-- 减少动态效果时换成一圈虚线：静止的一段弧会被看成“进度 25%” -->
        <circle
          :cx="size / 2"
          :cy="size / 2"
          :r="radius"
          fill="none"
          :stroke-width="stroke"
          :stroke-dasharray="`${stroke} ${stroke * 2}`"
          class="ef-progress-ring__arc ef-progress-ring__arc--dashed"
        />
      </template>

      <!-- 确定：弧长按比例，偏移量是没走完的那一截 -->
      <circle
        v-else-if="ratio > 0"
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        fill="none"
        :stroke-width="stroke"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="circumference * (1 - ratio)"
        class="ef-progress-ring__arc"
      />
    </svg>

    <span v-if="hasCenter" class="ef-progress-ring__center">
      <slot>
        <span
          v-if="showValue && !indeterminate"
          class="ef-progress-ring__value"
          :style="{ fontSize: `${centerSize}px` }"
        >
          {{ Math.round(ratio * 100) }}
        </span>
      </slot>
    </span>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 根节点的布局和默认墨色一起归零特异性：参考用 tailwind-merge 让使用方的
 * `.hidden` / `.items-start` / `.shrink` 替换内建类，这里没有类合并器，
 * 只能把内建值压到 :where() 的 0 特异性，使用方任意一个类都能盖住。
 * 代价是全局 `div { ... }` 这类元素选择器（0,0,1）也会赢，属库级层顺序问题。
 */
:where(.ef-progress-ring) {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: var(--ef-ink);
}

.ef-progress-ring__svg {
  position: absolute;
  inset: 0;
  rotate: -90deg;
}

.ef-progress-ring__track { stroke: var(--ef-line); }

.ef-progress-ring__arc {
  stroke: var(--ef-action);
  transition: stroke-dashoffset var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-progress-ring__arc--spin {
  transform-origin: center;
  animation: ef-spin 1s linear infinite;
}

/* 虚线那一圈只在减少动态效果时露出来 */
.ef-progress-ring__arc--dashed { display: none; }

.ef-progress-ring__center {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

/*
 * Vue 入口有内容才建中心盒子；原生自定义元素的插槽晚到，容器先留着，
 * 没内容时由 :empty 收掉，行内基线才和参考一致。
 */
.ef-progress-ring__center:empty { display: none; }

.ef-progress-ring__value {
  position: relative;
  font-family: var(--ef-font-tech);
  font-weight: 700;
  line-height: 1;
  @include tabular;
}

@media (prefers-reduced-motion: reduce) {
  .ef-progress-ring__arc--spin { display: none; }
  .ef-progress-ring__arc--dashed { display: block; }
}

/*
 * 高对比模式：SVG 上写的颜色系统不换，轨道和弧还是主题里的浅灰和黄，
 * 压在使用方自己定的页面色上可能看不清。轨道收成一圈 1px 的细线，
 * 弧是系统的“选中”色、照旧是原来的线宽——细对粗，不靠两种系统色分得开。
 */
@media (forced-colors: active) {
  .ef-progress-ring__track {
    stroke: CanvasText;
    stroke-width: 1px;
  }

  .ef-progress-ring__arc { stroke: Highlight; }
}
</style>
