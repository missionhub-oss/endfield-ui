<script lang="ts">
/*
 * 一条轨：一个类目的条目排在一行里，时间重叠的自动错到下一行。
 *
 * 用法：
 *   <ScheduleTrack label="测绘" :style="{ '--track-color': 'var(--ef-action)' }">
 *     <ScheduleItem start="2026-10-03" end="2026-10-12" title="管廊北段测绘" />
 *   </ScheduleTrack>
 *
 * 竖轨的颜色用 `--track-color` / `--track-ink` 两个变量换。
 */
export type ScheduleTrackProps = {
  /** 类目的名称：竖轨上的字，也是这条轨的可访问名称。 */
  label: string;
};
</script>

<script setup lang="ts">
import { useSchedule } from "./Schedule.vue";

defineProps<ScheduleTrackProps>();

useSchedule("ScheduleTrack");
</script>

<template>
  <section :aria-label="label" class="ef-schedule-track">
    <!-- 竖轨冻在左边：底不透明，滚过去的条目才不会透出来；名称在 section 上 -->
    <div class="ef-schedule-track__rail" aria-hidden="true">
      <span class="ef-schedule-track__icon">
        <slot name="icon" />
      </span>
      <span class="ef-schedule-track__label">{{ label }}</span>
    </div>

    <ul class="ef-schedule-track__items">
      <slot />
    </ul>
  </section>
</template>

<style scoped lang="scss">
.ef-schedule-track {
  --track-color: var(--ef-surface-inverse);
  --track-ink: var(--ef-ink-inverse);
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
  background: var(--track-color);
  padding-block: 0.5rem;
  color: var(--track-ink);
}

.ef-schedule-track__icon {
  display: flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;

  /* 插槽可能晚到：没有子元素时收起，不用 $slots 决定布局 */
  &:not(:has(> *)) {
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
  letter-spacing: 0.05em;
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
