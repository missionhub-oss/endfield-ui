<script lang="ts">
/*
 * 排期里的一个条目。直接放在 `ScheduleTrack` 里。
 *
 * 用法：
 *   <ScheduleItem start="2026-10-03" end="2026-10-12" title="管廊北段测绘" type="限时" />
 *   <ScheduleItem variant="system" start="2026-10-01" end="2026-10-31" title="每日巡检签到" />
 *   <ScheduleItem start="2026-10-05" end="2026-10-08" href="#survey">
 *     <template #title>测绘</template>
 *     <template #media><img src="…" alt="" /></template>
 *   </ScheduleItem>
 *
 * 起止超出排期范围的条目会被裁到范围内；整个都在范围外的不画。
 */
import type { Component } from "vue";

export type ScheduleItemVariant = "banner" | "system";

export type ScheduleItemProps = {
  /** 第一天，`YYYY-MM-DD`。 */
  start: string;
  /** 最后一天（包含）。 */
  end: string;
  /** 名称。 */
  title?: string;
  /** 类型小标签：右上角的白底描边小块。只有 banner 有。 */
  type?: string;
  /** banner 活动（默认）；system 系统类：炭灰底 + 行动色侧签 + 虚线。 */
  variant?: ScheduleItemVariant;
  /** 传了名称就是一个链接，点击范围铺满整个条目。 */
  href?: string;
  target?: string;
  rel?: string;
  /** 用这个元素代替 `<a>`（路由库的链接组件）。传了就按链接处理。 */
  as?: string | Component;
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import Tag from "./Tag.vue";
import { useSchedule } from "./Schedule.vue";
import { daysBetween } from "../../lib/date";

const props = withDefaults(defineProps<ScheduleItemProps>(), {
  variant: "banner",
});

const schedule = useSchedule("ScheduleItem");

const first = computed(() => daysBetween(schedule.value.start, props.start));
const last = computed(() => daysBetween(schedule.value.start, props.end));

/* 整个都在范围外：不画 */
const visible = computed(
  () =>
    !(
      last.value < 0 ||
      first.value >= schedule.value.days ||
      last.value < first.value
    ),
);

/* 超出范围的两头裁到范围内；每一列占一格 */
const from = computed(() => Math.max(first.value, 0) + 1);
const to = computed(() => Math.min(last.value, schedule.value.days - 1) + 2);
const gridColumn = computed(() => `${from.value} / ${to.value}`);
const clippedStart = computed(() => first.value < 0);
const clippedEnd = computed(() => last.value >= schedule.value.days);

const described = computed(() =>
  schedule.value.describe(props.start, props.end),
);

const banner = computed(() => props.variant === "banner");
const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const tag = computed(() => props.as ?? "a");
</script>

<template>
  <li
    v-if="visible"
    :data-variant="variant"
    :data-clipped-start="clippedStart ? '' : undefined"
    :data-clipped-end="clippedEnd ? '' : undefined"
    :style="{ gridColumn }"
    class="ef-schedule-item"
  >
    <template v-if="banner">
      <!-- 垫在条目下面的图，铺满并裁切；对读屏是装饰。插槽可能晚到，空着也不占位 -->
      <div class="ef-schedule-item__media" aria-hidden="true">
        <slot name="media" />
      </div>

      <span class="ef-schedule-item__title">
        <span class="ef-schedule-item__name">
          <component
            :is="tag"
            v-if="isLink"
            :href="href"
            :target="target"
            :rel="rel"
            class="ef-schedule-item__link"
          >
            <slot name="title">{{ title }}</slot>
          </component>
          <slot v-else name="title">{{ title }}</slot>
        </span>
      </span>

      <Tag variant="outline" size="sm" class="ef-schedule-item__type">
        <slot name="type"><span v-if="type !== undefined">{{ type }}</span></slot>
      </Tag>
    </template>

    <template v-else>
      <span class="ef-schedule-item__bar" aria-hidden="true" />
      <span class="ef-schedule-item__name">
        <component
          :is="tag"
          v-if="isLink"
          :href="href"
          :target="target"
          :rel="rel"
          class="ef-schedule-item__link"
        >
          <slot name="title">{{ title }}</slot>
        </component>
        <slot v-else name="title">{{ title }}</slot>
      </span>
      <span class="ef-schedule-item__dash" aria-hidden="true" />
    </template>

    <!-- 位置读不出来：名称后面补一句真正的起止日期 -->
    <span class="ef-schedule-item__describe">，{{ described }}</span>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-schedule-item {
  /* 条目自己是一个容器：窄到放不下类型标签时把它收掉 */
  container-type: inline-size;
  position: relative;
  isolation: isolate;
  display: flex;
  min-width: 0;
  overflow: clip;
  font-size: var(--ef-text-sm);

  &:has(:focus-visible) {
    outline: 2px solid var(--ef-focus);
    outline-offset: -2px;
  }

  /* 高对比模式下底色都没了，没垫图的条目只剩名称：补一圈线保住起止范围 */
  @media (forced-colors: active) {
    border: 1px solid CanvasText;
  }
}

.ef-schedule-item[data-variant="banner"] {
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
  background: var(--ef-surface-muted);
  padding: 0.5rem;
}

.ef-schedule-item[data-variant="system"] {
  /* 系统类条目在两个主题下都是炭灰底：control 系列本来就不随主题变 */
  align-items: center;
  gap: 0.5rem;
  background: var(--ef-control);
  padding-right: 0.5rem;
  color: var(--ef-on-control);
}

.ef-schedule-item__media {
  position: absolute;
  inset: 0;
  z-index: -1;

  /* 没有内容时别留一层空元素；插槽晚到也由 CSS 自己接住 */
  &:not(:has(> *)) {
    display: none;
  }

  :deep(*) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.ef-schedule-item__title {
  display: flex;
  height: 1.5rem;
  max-width: 100%;
  min-width: 0;
  align-items: center;
  background: var(--ef-surface-inverse);
  padding-inline: 0.5rem;
  color: var(--ef-ink-inverse);
  font-weight: 500;
}

.ef-schedule-item__name {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 链接铺满整个条目；焦点环画在条目上 */
.ef-schedule-item__link {
  display: block;
  color: inherit;
  text-decoration: none;
  outline: none;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
  }
}

.ef-schedule-item__type {
  flex-shrink: 0;
}

/* 没给类型标签时收起来；插槽晚到也由 CSS 自己接住 */
.ef-schedule-item__type:not(:has(> *)) {
  display: none;
}

.ef-schedule-item__bar {
  width: 0.375rem;
  flex-shrink: 0;
  align-self: stretch;
  background: var(--ef-action);
}

.ef-schedule-item__dash {
  min-width: 1rem;
  flex: 1;
  border-top: 1px dashed var(--ef-action);
}

.ef-schedule-item__describe {
  @include sr-only;
}

/* 窄到放不下类型标签时把它收掉，名称不被挤没 */
@container (max-width: 10rem) {
  .ef-schedule-item__type {
    display: none;
  }
}
</style>
