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
 * 限高时交给 ScrollArea：只有真的溢出时才有带名称的滚动区域和 Tab 停靠点；
 * 滚动容器始终在 <ol> 外层，列表语义和名称不会被 region 覆盖。
 */
import { computed, useAttrs } from "vue";
import ScrollArea from "./ScrollArea.vue";

const props = withDefaults(defineProps<TimelineProps>(), {
  line: "solid",
});

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

/* 列表要有可访问名：调用方给了就用，没给就用默认的“时间线”。 */
const listLabel = computed(() => {
  const label = attrs["aria-label"];
  return typeof label === "string" && label.trim().length > 0
    ? label
    : "时间线";
});

/*
 * class / style 给滚动外框；<ol> 继续接住 id、start、data-*、aria-*，
 * 和之前直接把原生属性透传到列表上的行为一致。
 */
const listAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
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
  <ScrollArea
    v-if="maxHeight !== undefined"
    class="ef-timeline"
    :class="attrs.class"
    :style="[attrs.style, rootStyle]"
    :aria-label="listLabel"
  >
    <ol
      v-bind="listAttrs"
      class="ef-timeline__list"
      role="list"
      :data-line="line"
      :aria-label="listLabel"
    >
      <slot />
    </ol>
  </ScrollArea>

  <ol
    v-else
    v-bind="attrs"
    class="ef-timeline ef-timeline__list"
    role="list"
    :data-line="line"
    :aria-label="listLabel"
  >
    <slot />
  </ol>
</template>

<style scoped lang="scss">
.ef-timeline {
  line-height: 1.5;
  color: var(--ef-ink);
}

/* 虚线：把轴换成一段 4px 实、4px 空的竖纹；实线时直接读轴的颜色 */
.ef-timeline__list[data-line="dashed"] {
  --ef-timeline-rail: repeating-linear-gradient(
    to bottom,
    var(--ef-line-strong) 0 0.25rem,
    transparent 0.25rem 0.5rem
  );
}

/*
 * 原生入口：自定义元素宿主把每条 <li> 单独包起来，TimelineItem 的
 * :last-child 会对每一项都成立，所有轴和下距都会消失。
 * 这里按 <ol> 的直接子元素重新判定：只有最后一个条目的轴和下距收起，
 * 其余条目恢复默认值；Vue 的 <li> 和原生宿主的 <li> 各一条选择器。
 */
.ef-timeline__list
  > :deep(
    .ef-timeline__item:not(:last-child) > .ef-timeline__axis > .ef-timeline__rail
  ),
.ef-timeline__list
  > :deep(
    :not(li):not(:last-child)
      > .ef-timeline__item
      > .ef-timeline__axis
      > .ef-timeline__rail
  ) {
  display: block;
}

.ef-timeline__list
  > :deep(.ef-timeline__item:not(:last-child) > .ef-timeline__body),
.ef-timeline__list
  > :deep(
    :not(li):not(:last-child) > .ef-timeline__item > .ef-timeline__body
  ) {
  padding-block-end: 1.5rem;
}

/* 原生入口的宿主默认 inline，包住块级 <li> 会把条目挤成行内盒 */
.ef-timeline__list > :deep(:not(li)) {
  display: block;
}

@media (forced-colors: active) {
  /* 系统把渐变换成单色时，虚线会变实线；仍能看见轴就够了 */
  .ef-timeline__list[data-line="dashed"] {
    --ef-timeline-rail: CanvasText;
  }
}
</style>
