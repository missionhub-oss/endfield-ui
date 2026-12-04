<script lang="ts">
export type TimelineLine = "solid" | "dashed";

export type TimelineProps = {
  /** 节点之间那条轴：实线（默认）或虚线。 */
  line?: TimelineLine;
  /** 限高：超过就自己滚。数字按 px，字符串原样写入。 */
  maxHeight?: string | number;
};
</script>

<script setup lang="ts">
/*
 * 竖向时间线的容器，里面只放 TimelineItem，按时间顺序排。
 *
 *   <Timeline aria-label="勘探日程">
 *     <TimelineItem date="2026.09.21" title="路线勘定" />
 *     <TimelineItem status="current" date="2026.10.08" title="补给站扩建" />
 *   </Timeline>
 *
 *   <Timeline line="dashed" :max-height="240">…</Timeline>
 *
 * 限高时整条时间线自己滚，不把外面的面板撑高；轴与节点的对齐不变。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<TimelineProps>(), {
  line: "solid",
});

const rootStyle = computed(() =>
  props.maxHeight === undefined
    ? undefined
    : {
        maxHeight:
          typeof props.maxHeight === "number"
            ? `${props.maxHeight}px`
            : props.maxHeight,
      },
);
</script>

<template>
  <ol
    class="ef-timeline"
    :data-line="line"
    :data-scrollable="maxHeight !== undefined ? '' : undefined"
    :style="rootStyle"
    :tabindex="maxHeight !== undefined ? 0 : undefined"
  >
    <slot />
  </ol>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-timeline {
  line-height: 1.4;
  color: var(--ef-ink);
}

/* 虚线：把轴换成一段 4px 实、4px 空的竖纹；实线时直接读轴的颜色 */
.ef-timeline[data-line="dashed"] {
  --ef-timeline-rail: repeating-linear-gradient(
    to bottom,
    var(--ef-line-strong) 0 0.25rem,
    transparent 0.25rem 0.5rem
  );
}

/* 限高后自己滚：细滚动条、聚焦环画在内侧，避免被滚动容器裁掉 */
.ef-timeline[data-scrollable] {
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--ef-line-strong) transparent;
  @include focus-ring-inset;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--ef-line-strong);
  }
}

@media (forced-colors: active) {
  /* 系统把渐变换成单色时，虚线会变实线；仍能看见轴就够了 */
  .ef-timeline[data-line="dashed"] {
    --ef-timeline-rail: CanvasText;
  }
}
</style>
