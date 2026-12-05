<script lang="ts">
/*
 * 属性面：根是普通 div，接受全部 div 属性（id、role、aria-*、data-*、事件监听器）。
 * title 换成组件自己的标题文案，所以从原生属性里摘掉。
 * @vue-ignore 只影响运行时：这些属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { Component, HTMLAttributes } from "vue";

/* 标题层级：默认三级，跟着所在版块选。 */
export type EmptyStateLevel = 2 | 3 | 4 | 5 | 6;

interface EmptyStateProps
  extends /* @vue-ignore */ Omit<HTMLAttributes, "title"> {
  /** 一句话说明现状：“暂无记录”。 */
  title?: string;
  /** 一句话说明原因或下一步。 */
  description?: string;
  /** 图形：不传用默认，传 null 去掉；#icon 插槽优先。 */
  icon?: Component | null | "null";
  /**
   * 虚线描边，默认有。
   * 原生 HTML 的布尔属性只能表达“有/无”，写 bordered="false" 仍然为真，
   * 所以这里同时接受字符串形式，把 "false" 当作关闭。
   */
  bordered?: boolean | "" | "true" | "false";
  /** 标题层级，默认 3（<h3>）。 */
  level?: EmptyStateLevel;
  /**
   * 挂上时淡入一次，不“啪”地一下出现。默认开启。
   * 与 bordered 同理，接受原生属性里的 "false"。
   */
  animate?: boolean | "" | "true" | "false";
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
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
 * 自定义图形按它自己的尺寸显示，默认图形固定 56px。
 * title / description 都可以用插槽替换。
 */
import { computed, getCurrentInstance } from "vue";

const props = withDefaults(defineProps<EmptyStateProps>(), {
  bordered: true,
  level: 3,
  animate: true,
});

const heading = computed(() => `h${props.level}` as const);

/*
 * 说明和行动只有有内容时才落 DOM；原生自定义元素把插槽编译成 <slot> 占位，
 * $slots 读不到内容，那边保留容器，交给 :empty 收口。
 */
/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);
/* icon 不传走默认图形，传 null 去掉；#icon 插槽在模板里补。
   原生属性只能给字符串，icon="null" 与 JS 的 :icon="null" 同等处理。 */
const graphic = computed(() =>
  props.icon === "null" ? null : props.icon,
);
const showGraphic = computed(() => graphic.value !== null);

/*
 * pill 式布尔：原生 HTML 写 bordered="false" 时 Vue 的 Boolean 转换只认空串，
 * 字符串 "false" 会原样留在 prop 里并被视为真值，所以这里再归一化一次。
 */
const hasBorder = computed(
  () => props.bordered !== false && props.bordered !== "false",
);
const hasAnimation = computed(
  () => props.animate !== false && props.animate !== "false",
);
</script>

<template>
  <div
    :class="[
      'ef-empty-state',
      {
        'ef-empty-state--bordered': hasBorder,
        'is-animated': hasAnimation,
      },
    ]"
  >
    <!-- 取景角 + 准星：图鉴用它表示“未获得”，空状态沿用这个符号 -->
    <!-- 原生自定义元素里 $slots 是空的，icon=null 时也要留出口给 #icon；
         没内容时容器为空，交给下面的 :empty 收掉 -->
    <div
      v-if="showGraphic || $slots.icon || isCustomElement"
      aria-hidden="true"
      class="ef-empty-state__graphic"
    >
      <slot name="icon">
        <component :is="graphic" v-if="graphic" />
        <svg
          v-else-if="graphic === undefined"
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

    <p
      v-if="description || $slots.description || isCustomElement"
      class="ef-empty-state__description"
    >
      <slot name="description"><template v-if="description">{{ description }}</template></slot>
    </p>

    <slot />

    <div v-if="$slots.action || isCustomElement" class="ef-empty-state__action">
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

/* 原生自定义元素的插槽晚到，没内容时用 :empty 把留下的占位收掉 */
.ef-empty-state__graphic:empty,
.ef-empty-state__description:empty,
.ef-empty-state__action:empty { display: none; }

.ef-empty-state__graphic {
  margin-bottom: 1rem;
  color: var(--ef-ink-tertiary);
}

/* 行高跟着参考的 text-base / text-sm 字阶走，不继承 reset 的 1.5 */
.ef-empty-state__title {
  font-size: var(--ef-text-base);
  font-weight: 500;
  line-height: 1.6;
}

.ef-empty-state__description {
  max-width: 40ch;
  margin-top: 0.25rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

.ef-empty-state__action { margin-top: 1.25rem; }

@media (forced-colors: active) {
  .ef-empty-state--bordered { border-color: CanvasText; }
  .ef-empty-state__graphic,
  .ef-empty-state__title,
  /* 说明是正文：参考没有降低它的颜色，压成次要色会被读成禁用 */
  .ef-empty-state__description { color: CanvasText; }
}
</style>
