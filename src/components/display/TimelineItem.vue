<script lang="ts">
export type TimelineStatus = "past" | "current" | "upcoming" | "danger";

export type TimelineItemProps = {
  /**
   * past 已过：实心菱形，默认；
   * current 当前：黄色菱形，标题加粗；
   * upcoming 未到：空心菱形，文字降为次级色；
   * danger 危险：红色菱形，标题用危险色。
   */
  status?: TimelineStatus;
  /** 节点旁的日期或时间，等宽小字。槽位 #date 优先。 */
  date?: string | number;
  /** 标题。槽位 #title 优先。 */
  title?: string;
};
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

/* 日期槽位也算有日期：字号跟第一行文字走，节点才能对齐它 */
const hasDate = computed(
  () => props.date !== undefined || slots.date !== undefined,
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
      <div class="ef-timeline__title">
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

/* 字号跟第一行文字走：有日期时节点上沿对齐日期，没有时对齐标题 */
.ef-timeline__axis {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  font-size: var(--ef-text-base);
}

.ef-timeline__axis--dated {
  font-size: var(--ef-text-xs);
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

.ef-timeline__title {
  overflow-wrap: anywhere;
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
  .ef-timeline__item[data-status="current"] .ef-timeline__node {
    border-color: Highlight;
    background: Highlight;
  }
  .ef-timeline__rail {
    background: CanvasText;
  }
}
</style>
