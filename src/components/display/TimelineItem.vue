<script lang="ts">
import type { LiHTMLAttributes } from "vue";

export type TimelineStatus = "past" | "current" | "upcoming" | "danger";

interface TimelineItemOwnProps {
  /**
   * past 已过：实心菱形，默认；
   * current 当前：黄色菱形，标题加粗；
   * upcoming 未到：空心菱形，文字降为次级色；
   * danger 危险：红色菱形，标题用危险色。
   */
  status?: TimelineStatus;
  /** 节点旁的日期或时间，等宽小字。槽位 #date 优先；null / false 视为没有日期。 */
  date?: string | number | null | false;
  /** 标题。槽位 #title 优先；两者都没有时不渲染标题行。 */
  title?: string;
}

/*
 * 公开类型：连同原生 <li> 的属性一起接受，id、aria-*、data-* 和事件都有补全。
 * 原生属性只参与类型，不生成运行时 prop，继续走 attrs 透传。
 */
export interface TimelineItemProps
  extends TimelineItemOwnProps,
    /* @vue-ignore */ Omit<LiHTMLAttributes, "title"> {}
</script>

<script setup lang="ts">
/*
 * 时间线的一项：左边菱形节点和竖轴，右边日期、标题、说明。
 *
 *   <TimelineItem date="2026.10.08" title="补给站扩建">
 *     第二阶段施工中，预计持续两周。
 *   </TimelineItem>
 *
 *   <TimelineItem status="danger" title="终端离线" />
 *
 * 轴只画在节点之间，不从节点后面穿过，空心菱形才是空的；最后一项不画轴。
 */
import { computed, useSlots } from "vue";

const props = withDefaults(defineProps<TimelineItemProps>(), {
  status: "past",
});

const slots = useSlots();

/*
 * 日期槽位也算有日期：字号跟第一行文字走，节点才能对齐它。
 * null / false 跟 undefined 一样视为没有日期；布尔值一并挡掉，
 * 避免 date="" 被 Vue 的 Boolean 转换后显示成 "true"。
 */
const hasDate = computed(() => {
  const value = props.date as unknown;
  return (
    (value !== undefined &&
      value !== null &&
      value !== false &&
      value !== true) ||
    slots.date !== undefined
  );
});
const hasTitle = computed(
  () => props.title !== undefined || slots.title !== undefined,
);
const hasDescription = computed(() => slots.default !== undefined);
</script>

<template>
  <li
    class="ef-timeline__item"
    :data-status="status"
    :aria-current="status === 'current' ? 'step' : undefined"
  >
    <span
      class="ef-timeline__axis"
      :class="{ 'ef-timeline__axis--dated': hasDate }"
      aria-hidden="true"
    >
      <span class="ef-timeline__node-box">
        <span class="ef-timeline__node" />
      </span>
      <!-- 轴只画在节点之间；最后一项由 :last-child 收掉 -->
      <span class="ef-timeline__rail" />
    </span>

    <div class="ef-timeline__body">
      <div v-if="hasDate" class="ef-timeline__date">
        <slot name="date">{{ date }}</slot>
      </div>
      <div v-if="hasTitle" class="ef-timeline__title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div v-if="hasDescription" class="ef-timeline__description">
        <slot />
      </div>
    </div>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-timeline__item {
  display: flex;
  gap: 0.75rem;
}

/*
 * 字号跟第一行文字走：有日期时节点上沿对齐日期，没有时对齐标题。
 * 行高也要一起换：日期 12px/1.25，无日期 16px/1.6，1lh 节点框才和参考同高。
 */
.ef-timeline__axis {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  font-size: var(--ef-text-base);
  line-height: 1.6;
}

.ef-timeline__axis--dated {
  font-size: var(--ef-text-xs);
  line-height: 1.25;
}

/* 1lh 让节点框和第一行同高；min-height 兜住字体没有 lh 单位的环境 */
.ef-timeline__node-box {
  display: flex;
  align-items: center;
  justify-content: center;
  inline-size: 1rem;
  block-size: 1lh;
  min-block-size: 1rem;
}

.ef-timeline__node {
  inline-size: 11px;
  block-size: 11px;
  rotate: 45deg;
}

/* 已过：实心墨色菱形。高对比模式下底色会被系统换掉，改用页面字色 */
.ef-timeline__item[data-status="past"] .ef-timeline__node {
  background: var(--ef-ink);
}

/* 当前：信号黄底 + 1px 墨边；标题加粗 */
.ef-timeline__item[data-status="current"] .ef-timeline__node {
  border: 1px solid var(--ef-ink);
  background: var(--ef-action);
}

/* 未到：空心，两级细边 */
.ef-timeline__item[data-status="upcoming"] .ef-timeline__node {
  border: 2px solid var(--ef-ink-tertiary);
}

/* 危险：实心红菱形，比已过的那颗更醒目 */
.ef-timeline__item[data-status="danger"] .ef-timeline__node {
  border: 1px solid var(--ef-danger);
  background: var(--ef-danger);
}

/* 轴：两像素宽，从节点下方一直连到下一项；虚线由 Timeline 给变量 */
.ef-timeline__rail {
  inline-size: 2px;
  flex: 1;
  background: var(--ef-timeline-rail, var(--ef-line-strong));
}

.ef-timeline__item:last-child .ef-timeline__rail {
  display: none;
}

.ef-timeline__body {
  min-inline-size: 0;
  flex: 1;
  padding-block-end: 1.5rem;
}

.ef-timeline__item:last-child .ef-timeline__body {
  padding-block-end: 0;
}

.ef-timeline__date {
  line-height: 1.25;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  @include tabular;
}

/* 标题跟随宿主正文的 1.5，不继承 Timeline 容器的紧凑 1.4。 */
.ef-timeline__title {
  line-height: 1.5;
  overflow-wrap: anywhere;
}

/* past / current 显式用墨色，单独使用或外层改字色时也不跟着变。 */
.ef-timeline__item[data-status="past"] .ef-timeline__title,
.ef-timeline__item[data-status="current"] .ef-timeline__title {
  color: var(--ef-ink);
}

.ef-timeline__item[data-status="current"] .ef-timeline__title {
  font-weight: 700;
}

.ef-timeline__item[data-status="upcoming"] .ef-timeline__title {
  color: var(--ef-ink-secondary);
}

.ef-timeline__item[data-status="danger"] .ef-timeline__title {
  font-weight: 500;
  color: var(--ef-danger);
}

.ef-timeline__description {
  line-height: 1.4;
  margin-block-start: 0.25rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

@media (forced-colors: active) {
  .ef-timeline__item[data-status="past"] .ef-timeline__node,
  .ef-timeline__item[data-status="danger"] .ef-timeline__node {
    background: CanvasText;
  }
  /* 只换填充，1px 描边留给系统色，菱形轮廓才不会和填充糊成一块。 */
  .ef-timeline__item[data-status="current"] .ef-timeline__node {
    background: Highlight;
  }
  .ef-timeline__rail {
    background: CanvasText;
  }
}
</style>
