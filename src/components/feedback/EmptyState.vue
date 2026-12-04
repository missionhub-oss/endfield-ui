<script lang="ts">
import type { Component } from "vue";

/* 标题层级：默认三级，跟着所在版块选。 */
export type EmptyStateLevel = 2 | 3 | 4 | 5 | 6;
</script>

<script setup lang="ts">
/*
 * 空状态：没有内容时的占位。说清楚为什么为空、接下来能做什么。
 *
 * 用法：
 *   <EmptyState title="暂无记录" description="完成一次测绘后，这里会出现记录。" />
 *   <EmptyState title="没有匹配的记录" description="换一个关键词再试。">
 *     <template #action><Button variant="light">清除筛选</Button></template>
 *   </EmptyState>
 *   <EmptyState title="无法读取" :bordered="false" :icon="null" />
 *   <EmptyState title="自定义图形">
 *     <template #icon><MyGraphic /></template>
 *   </EmptyState>
 *
 * icon 不传是默认的取景角 + 准星；传 null 去掉；#icon 插槽优先。
 * title / description 都可以用插槽替换。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 一句话说明现状：“暂无记录”。 */
    title?: string;
    /** 一句话说明原因或下一步。 */
    description?: string;
    /** 图形：不传用默认，传 null 去掉；#icon 插槽优先。 */
    icon?: Component | null;
    /** 虚线描边，默认有。 */
    bordered?: boolean;
    /** 标题层级，默认 3（<h3>）。 */
    level?: EmptyStateLevel;
    /** 挂上时淡入一次，不“啪”地一下出现。默认开启。 */
    animate?: boolean;
  }>(),
  { bordered: true, level: 3, animate: true },
);

const heading = computed(() => `h${props.level}` as const);
</script>

<template>
  <div
    :class="[
      'ef-empty-state',
      { 'ef-empty-state--bordered': bordered, 'is-animated': animate },
    ]"
  >
    <!-- 取景角 + 准星：图鉴用它表示“未获得”，空状态沿用这个符号 -->
    <div aria-hidden="true" class="ef-empty-state__graphic">
      <slot name="icon">
        <component :is="icon" v-if="icon" :size="56" />
        <svg
          v-else-if="icon === undefined"
          width="56"
          height="56"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="butt"
          stroke-linejoin="miter"
          focusable="false"
        >
          <path d="M4 14V4h10M34 4h10v10M44 34v10H34M14 44H4V34" />
          <path d="M24 18v12M18 24h12" />
        </svg>
      </slot>
    </div>

    <component :is="heading" class="ef-empty-state__title">
      <slot name="title"><template v-if="title">{{ title }}</template></slot>
    </component>

    <p class="ef-empty-state__description">
      <slot name="description"><template v-if="description">{{ description }}</template></slot>
    </p>

    <slot />

    <div class="ef-empty-state__action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ef-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.5rem 1.5rem;
  text-align: center;
  color: var(--ef-ink);
}

.ef-empty-state--bordered {
  border: 1px dashed var(--ef-line-strong);
}

/* 入场只是淡入，不加位移：挂上就播，不等进视口 */
.ef-empty-state.is-animated {
  animation: ef-fade-in var(--ef-duration-base) var(--ef-ease-exit) both;
}

.ef-empty-state__graphic:empty,
.ef-empty-state__description:empty,
.ef-empty-state__action:empty { display: none; }

.ef-empty-state__graphic {
  margin-bottom: 1rem;
  color: var(--ef-ink-tertiary);
}

.ef-empty-state__title {
  font-size: var(--ef-text-base);
  font-weight: 500;
}

.ef-empty-state__description {
  max-width: 40ch;
  margin-top: 0.25rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.ef-empty-state__action { margin-top: 1.25rem; }

@media (forced-colors: active) {
  .ef-empty-state--bordered { border-color: CanvasText; }
  .ef-empty-state__graphic,
  .ef-empty-state__title { color: CanvasText; }
  .ef-empty-state__description { color: GrayText; }
}
</style>
