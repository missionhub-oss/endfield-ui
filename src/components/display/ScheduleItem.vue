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
 *   <ScheduleItem start="2026-10-12" end="2026-10-18" :as="RouterLink" to="/survey/south" title="测绘" />
 *
 * 起止超出排期范围的条目会被裁到范围内；整个都在范围外的不画。
 * 用 as 换成路由库链接时，li 自己的 id / data-* / aria-* / 监听器留在 li，
 * to、replace 等路由参数才转给链接。
 */
import type { Component } from "vue";

/* 这些原生属性属于条目本身：换成路由链接时也留在 <li> 上 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

const isRootAttr = (name: string) =>
  // RouterLink 的 ariaCurrentValue 也是 aria- 开头，但它属于链接
  name !== "aria-current-value" &&
  (name === "class" ||
    name === "style" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(name));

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
  /** 用这个元素代替 `<a>`（路由库的链接组件）。传了就按链接处理；to 等路由参数会转给它。 */
  as?: string | Component;
  /** 链接被点击时触发；非链接条目不挂点击处理（与参考一致）。 */
  onClick?: (event: MouseEvent) => void;
};
</script>

<script setup lang="ts">
import { computed, useAttrs, type StyleValue } from "vue";
import Tag from "./Tag.vue";
import { useSchedule } from "./Schedule.vue";
import { daysBetween } from "../../lib/date";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ScheduleItemProps>(), {
  variant: "banner",
});

const attrs = useAttrs();

/* attrs 不是响应式对象：每次渲染现读，别放进 computed 缓存 */
function restAttrs() {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
}

/* 没换元素时，li 像普通元素一样收下全部属性；as 只把路由参数留给链接 */
function rootAttrs() {
  if (props.as === undefined) return restAttrs();
  return Object.fromEntries(
    Object.entries(restAttrs()).filter(([name]) => isRootAttr(name)),
  );
}

function linkAttrs() {
  if (props.as === undefined) return {};
  return Object.fromEntries(
    Object.entries(restAttrs()).filter(([name]) => !isRootAttr(name)),
  );
}

/* 只传 defined 的值：href=undefined 会盖掉链接组件自己算好的地址 */
function linkBind() {
  return {
    ...linkAttrs(),
    ...(props.href !== undefined ? { href: props.href } : {}),
    ...(props.target !== undefined ? { target: props.target } : {}),
    ...(props.rel !== undefined ? { rel: props.rel } : {}),
  };
}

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

/* 使用方的 style 放在后面，和参考的 { gridColumn, ...style } 一样能盖掉定位 */
function rootStyle(): StyleValue {
  return [{ gridColumn: gridColumn.value }, attrs.style as StyleValue];
}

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
    v-bind="rootAttrs()"
    :data-variant="variant"
    :data-clipped-start="clippedStart ? '' : undefined"
    :data-clipped-end="clippedEnd ? '' : undefined"
    :style="rootStyle()"
    :class="['ef-schedule-item', $attrs.class]"
  >
    <template v-if="banner">
      <!-- 垫在条目下面的图，铺满并裁切；对读屏是装饰。插槽可能晚到，空着也不占位 -->
      <div class="ef-schedule-item__media" aria-hidden="true">
        <div class="ef-schedule-item__media-content" aria-hidden="true"><slot name="media" /></div>
      </div>

      <span class="ef-schedule-item__title">
        <span class="ef-schedule-item__name">
          <component
            :is="tag"
            v-if="isLink"
            v-bind="linkBind()"
            class="ef-schedule-item__link"
            @click="onClick"
          >
            <slot name="title">{{ title }}</slot>
          </component>
          <slot v-else name="title">{{ title }}</slot>
        </span>
      </span>

      <Tag variant="outline" size="sm" class="ef-schedule-item__type">
        <span class="ef-schedule-item__type-content"><slot name="type"><span v-if="type">{{ type }}</span></slot></span>
      </Tag>
    </template>

    <template v-else>
      <span class="ef-schedule-item__bar" aria-hidden="true" />
      <span class="ef-schedule-item__name">
        <component
          :is="tag"
          v-if="isLink"
          v-bind="linkBind()"
          class="ef-schedule-item__link"
          @click="onClick"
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

/* 变体样式保持类级特异性：消费方的裸 li 重置压不过它；
   要换内边距/底色就用自己的类或更高特异性的选择器。 */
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

  /* 没有内容时别留一层空元素；纯文本插槽也算有内容，插槽晚到也由 CSS 自己接住 */
  &:has(> .ef-schedule-item__media-content:empty) {
    display: none;
  }

  :deep(*) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

/* 隔一层再判空：:has() 只数元素子节点，纯文本插槽要包起来才看得见。壳不占位 */
.ef-schedule-item__media-content,
.ef-schedule-item__type-content {
  display: contents;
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
  font-weight: 500;
}

/* 链接铺满整个条目；焦点环画在条目上。保持行内，父级的省略号才能作用到文字 */
.ef-schedule-item__link {
  display: inline;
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

/* 没给类型标签时收起来；纯文本插槽和空字符串都算没有内容 */
.ef-schedule-item__type:has(> .ef-schedule-item__type-content:empty) {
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
