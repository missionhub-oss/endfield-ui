<script lang="ts">
import type { Component, HTMLAttributes } from "vue";

/*
 * 一条轨：一个类目的条目排在一行里，时间重叠的自动错到下一行。
 *
 * 用法：
 *   <ScheduleTrack label="测绘" :icon="RouteIcon">
 *     <ScheduleItem start="2026-10-03" end="2026-10-12" title="管廊北段测绘" />
 *   </ScheduleTrack>
 *
 *   <ScheduleTrack label="信号" icon="◆">…</ScheduleTrack>
 *
 *   <ScheduleTrack label="测绘" class="track-region">
 *     <template #icon><RouteIcon /></template>
 *     ...
 *   </ScheduleTrack>
 *
 * 竖轨的颜色用 `--track-color` / `--track-ink` 两个变量换，例如
 *   .track-region { --track-color: var(--ef-region); --track-ink: var(--ef-neutral-900); }
 * 默认不把这两个变量写在元素上，所以一个 class 就能盖过组件自带的反色。
 */
type ScheduleTrackOwnProps = {
  /** 类目的名称：竖轨上的字，也是这条轨的可访问名称。 */
  label: string;
  /** 竖轨上的图标：组件、文本或 emoji；也可以用 #icon 插槽。 */
  icon?: Component | string | null;
};

/*
 * 原生属性不注册成 props，继续作为 attrs 落到 section 上。
 * aria-label 由 label 输出，所以从原生属性里去掉。
 */
type ScheduleTrackNativeProps = Omit<HTMLAttributes, "aria-label"> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

/*
 * 公开类型：组件自己的 props 和 section 原生属性一起进入 $props / TSX 检查；
 * @vue-ignore 只影响运行时，这些属性仍然走 fallthrough。
 */
export interface ScheduleTrackProps
  extends ScheduleTrackOwnProps,
    /* @vue-ignore */ ScheduleTrackNativeProps {}
</script>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  h,
  useSlots,
  type FunctionalComponent,
} from "vue";
import { useSchedule } from "./Schedule.vue";

const props = defineProps<ScheduleTrackProps>();

/* 文本 / emoji 交给 <component :is> 会变成同名自定义元素，必须单独按文本渲染 */
const iconText = computed(() =>
  typeof props.icon === "string" ? props.icon : null,
);
const iconComponent = computed(() =>
  typeof props.icon === "string" ? null : props.icon,
);

/*
 * 兜底内容用渲染函数输出：模板里的换行会变成文本节点，:empty 就不再成立，
 * 空槽会白占 1rem。返回 null 时 Vue 只留注释，注释不算内容。
 */
const IconContent: FunctionalComponent = () => {
  if (iconText.value) return iconText.value;
  return iconComponent.value ? h(iconComponent.value) : null;
};

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);
const slots = useSlots();

/*
 * Vue 里没有 #icon 插槽时别落 <slot>：它会带两个空文本锚点，:empty 永远不成立。
 * 原生自定义元素的插槽编译成 <slot> 占位、$slots 读不到，那边始终留着。
 * 不用 computed：插槽表不是响应式的，每次渲染现读。
 */
function hasIconSlot() {
  return isCustomElement || Boolean(slots.icon);
}

useSchedule("ScheduleTrack");
</script>

<template>
  <section :aria-label="label" class="ef-schedule-track">
    <!-- 竖轨冻在左边：底不透明，滚过去的条目才不会透出来；名称在 section 上 -->
    <div class="ef-schedule-track__rail" aria-hidden="true">
      <!-- 插槽优先；没有插槽时先看文本图标，再看组件；都没有就整块收掉 -->
      <span class="ef-schedule-track__icon"><slot v-if="hasIconSlot()" name="icon"><IconContent /></slot><IconContent v-else /></span>
      <span class="ef-schedule-track__label">{{ label }}</span>
    </div>

    <ul class="ef-schedule-track__items">
      <slot />
    </ul>
  </section>
</template>

<style scoped lang="scss">
.ef-schedule-track {
  display: flex;
}

.ef-schedule-track__rail {
  position: sticky;
  left: 0;
  z-index: 3;
  display: flex;
  width: 3rem;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  /* 和右边的条目之间留一条表面色的缝 */
  border-right: 4px solid var(--schedule-surface);
  /* 默认值放在 var() 兜底里：使用方的 class 设 --track-color 就能直接盖掉 */
  background: var(--track-color, var(--ef-surface-inverse));
  padding-block: 0.5rem;
  color: var(--track-ink, var(--ef-ink-inverse));
}

.ef-schedule-track__icon {
  display: flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;

  /*
   * 插槽可能晚到：没有内容时收起，不用 $slots 决定布局。
   * :empty 认文本节点，纯文字 / emoji 图标不会被当成空槽；注释节点不算内容。
   */
  &:empty {
    display: none;
  }

  :deep(svg) {
    width: 1rem;
    height: 1rem;
  }
}

.ef-schedule-track__label {
  font-size: var(--ef-text-xs);
  font-weight: 500;
  line-height: 1;
  /* 接参考的 tracking-label；令牌还没落地时用同一个 0.05em */
  letter-spacing: var(--ef-tracking-label, 0.05em);
  writing-mode: vertical-rl;
}

.ef-schedule-track__items {
  display: grid;
  min-height: 3rem;
  flex: 1;
  grid-auto-flow: row dense;
  grid-auto-rows: 3rem;
  grid-template-columns: repeat(
    var(--schedule-days),
    minmax(var(--schedule-day), 1fr)
  );
  row-gap: 0.25rem;
}
</style>
