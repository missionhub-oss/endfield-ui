<script lang="ts">
/*
 * 页头的公开类型。
 */
export type PageHeaderLevel = 1 | 2 | 3;

export type PageHeaderProps = {
  /** 页面的标题。也可以用 #title 插槽。 */
  title?: string;
  /** 标题的层级，默认 1（<h1>）。页头用在抽屉、分栏里时改小。 */
  level?: PageHeaderLevel;
  /** 标题上面的微文字行，如 `// ARCHIVE　共 128 条`。 */
  meta?: string;
  /** 标题下面的一段说明。 */
  description?: string;
  /** 底下加一条分隔线。 */
  divider?: boolean;
  /** 吸在滚动容器的顶上，带实底和底下那条线。 */
  sticky?: boolean;
  /** 挂上时播放一次入场；sticky 时不播。 */
  animate?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 页头：这是哪一页、怎么回去、在这一页能做什么。一页一个。
 *
 * 用法：
 *   <PageHeader
 *     meta="// ARCHIVE　共 128 条"
 *     title="档案"
 *     description="按站点和月份归档的现场记录。"
 *   >
 *     <template #breadcrumb><nav aria-label="面包屑">…</nav></template>
 *     <template #actions><Button variant="action">新建记录</Button></template>
 *   </PageHeader>
 *
 * 槽位：
 *   #breadcrumb  最上面的层级路径（本库不在这里 import 面包屑）
 *   #meta / #title / #description  对应三行字，插槽优先
 *   #back        标题左边的返回，通常放 PageHeaderBack
 *   #actions     右边的行动区
 *   #default     标题下面的一行：页签、统计块
 */
import { computed, useSlots } from "vue";

const props = withDefaults(defineProps<PageHeaderProps>(), {
  level: 1,
  divider: false,
  sticky: false,
  animate: true,
});

const slots = useSlots();

const hasMeta = computed(
  () => props.meta !== undefined || Boolean(slots.meta),
);

const headingTag = computed(() => `h${props.level}` as const);

/* 入场只动这三行字；面包屑、返回、行动区是能点的，位置在动的东西不好点 */
const reveal = computed(() => props.animate && !props.sticky);

/* 微文字行 → 标题 → 说明，依次晚 100ms；没有微文字行时从标题起 */
const metaClass = computed(() => ({
  "ef-page-header__enter": reveal.value,
}));
const titleClass = computed(() => ({
  "ef-page-header__enter": reveal.value,
  "ef-page-header__enter--delay-1": reveal.value && hasMeta.value,
}));
const descriptionClass = computed(() => ({
  "ef-page-header__enter": reveal.value,
  "ef-page-header__enter--delay-1": reveal.value && !hasMeta.value,
  "ef-page-header__enter--delay-2": reveal.value && hasMeta.value,
}));
</script>

<template>
  <header
    :class="[
      'ef-page-header',
      {
        'ef-page-header--divider': divider && !sticky,
        'ef-page-header--sticky': sticky,
      },
    ]"
    :data-sticky="sticky ? '' : undefined"
  >
    <slot name="breadcrumb" />

    <div class="ef-page-header__content">
      <p :class="['ef-page-header__meta', metaClass]"><slot name="meta"><template v-if="meta !== undefined">{{ meta }}</template></slot></p>

      <div class="ef-page-header__row">
        <!-- 标题这一组至少留 16rem：行动区挤不进来就整块折下去 -->
        <div class="ef-page-header__lead">
          <div class="ef-page-header__back"><slot name="back" /></div>

          <div class="ef-page-header__text">
            <component :is="headingTag" :class="['ef-page-header__title', titleClass]">
              <slot name="title">{{ title }}</slot>
            </component>
            <p :class="['ef-page-header__description', descriptionClass]"><slot name="description"><template v-if="description !== undefined">{{ description }}</template></slot></p>
          </div>
        </div>

        <div data-actions class="ef-page-header__actions"><slot name="actions" /></div>
      </div>
    </div>

    <slot />
  </header>
</template>

<style scoped lang="scss">
/* --- 外壳：按自身宽度响应，不看视口 -------------------------------- */

.ef-page-header {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  color: var(--ef-ink);
  container-type: inline-size;
}

.ef-page-header--divider:not(.ef-page-header--sticky) {
  border-bottom: 1px solid var(--ef-line);
  padding-bottom: 1.5rem;
}

/* 吸顶时带实底和底线；top 由使用方用 --ef-page-header-top 改 */
.ef-page-header--sticky {
  position: sticky;
  top: var(--ef-page-header-top, 0);
  z-index: var(--ef-z-float);
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-surface);
  padding-block: 1rem;
}

/* --- 三行字与标题行 ------------------------------------------------ */

.ef-page-header__content {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-page-header__meta {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.ef-page-header__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  column-gap: 1.5rem;
  row-gap: 1rem;
}

.ef-page-header__lead {
  display: flex;
  min-width: 0;
  flex: 1 1 16rem;
  align-items: flex-start;
  gap: 1rem;
}

/* 返回和行动区各占与标题第一行同高的一格，所以对的是第一行 */
.ef-page-header__back {
  display: flex;
  height: 2.5rem;
  flex-shrink: 0;
  align-items: center;
}

.ef-page-header__text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-page-header__title {
  min-width: 0;
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 2.5rem;
  overflow-wrap: anywhere;
}

.ef-page-header__description {
  max-width: 65ch;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.ef-page-header__actions {
  display: flex;
  min-height: 2.5rem;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

/* 槽位没给内容时，容器留在 DOM 里但不占位：自定义元素的原生插槽可能晚到 */
.ef-page-header__meta:empty,
.ef-page-header__description:empty,
.ef-page-header__back:empty,
.ef-page-header__actions:empty {
  display: none;
}

/* --- 容器够宽时：标题大一档，返回格与行动区对齐 48px 的第一行 ----- */

@container (min-width: 28rem) {
  .ef-page-header__back {
    height: 3rem;
  }

  .ef-page-header__title {
    font-size: var(--ef-text-3xl);
    line-height: 3rem;
  }

  .ef-page-header__actions {
    min-height: 3rem;
  }
}

/* --- 入场：三行字各自从左 8px 淡入归位 ------------------------------ */

.ef-page-header__enter {
  animation: ef-shift-in var(--ef-duration-base) var(--ef-ease-exit) both;
  --shift-x: calc(var(--ef-motion-shift-lg) * -1);
}

.ef-page-header__enter--delay-1 {
  animation-delay: 100ms;
}

.ef-page-header__enter--delay-2 {
  animation-delay: 200ms;
}

/* --- 高对比模式：分隔线是底色画的，换回系统的字色 ------------------ */

@media (forced-colors: active) {
  .ef-page-header--divider:not(.ef-page-header--sticky),
  .ef-page-header--sticky {
    border-bottom-color: CanvasText;
  }
}
</style>
