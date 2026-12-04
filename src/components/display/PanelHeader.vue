<script lang="ts">
/** band 反转标题带（默认）；line 只有一条细线，更轻。同一个界面选一种。 */
export type PanelHeaderVariant = "band" | "line";
/** 标题层级；按它在页面里的位置给，不要为了字号跳级。 */
export type PanelHeaderLevel = 2 | 3 | 4 | 5 | 6;
</script>

<script setup lang="ts">
/*
 * 面板标题。
 *
 * 用法：
 *   <PanelHeader>测绘进度</PanelHeader>
 *   <PanelHeader variant="line">勘探说明</PanelHeader>
 *   <PanelHeader :level="2" extra="04">测绘进度</PanelHeader>
 *   <PanelHeader>
 *     测绘进度
 *     <template #extra><span class="mono">04</span></template>
 *   </PanelHeader>
 *
 * band 会把整条切成 data-theme="inverse" 的局部主题：里面的文字、按钮、
 * 焦点环都按这条带子的底色取值，使用方不用另做反色处理。
 */
import { computed, useSlots } from "vue";

const props = withDefaults(
  defineProps<{
    variant?: PanelHeaderVariant;
    /** 标题右侧的计数或一个小操作；#extra 插槽优先。 */
    extra?: string;
    /** 标题层级，默认 3。 */
    level?: PanelHeaderLevel;
  }>(),
  { variant: "band", level: 3 },
);

const slots = useSlots();

/* 标题带和页面相反：只有 band 需要整条反转，line 留在页面主题里 */
const isBand = computed(() => props.variant === "band");
const heading = computed(() => `h${props.level}`);
const hasExtra = computed(
  () => !!props.extra || slots.extra !== undefined,
);
</script>

<template>
  <div
    :class="['ef-panel-header', `ef-panel-header--${variant}`]"
    :data-theme="isBand ? 'inverse' : undefined"
    :data-variant="variant"
  >
    <!-- 亮色页面上是黄条压墨底，暗色页面上是深黄条压近白底 -->
    <span
      v-if="isBand"
      class="ef-panel-header__tick"
      aria-hidden="true"
    />

    <component :is="heading" class="ef-panel-header__title">
      <slot />
    </component>

    <div v-if="hasExtra" class="ef-panel-header__extra">
      <slot name="extra">{{ extra }}</slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ef-panel-header {
  line-height: 1.4;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-inline: 1rem;
  font-size: var(--ef-text-sm);
  font-weight: 500;
  color: var(--ef-ink);
}

/* 标题带：2rem 高，底和页面相反 */
.ef-panel-header--band {
  min-height: 2rem;
  background: var(--ef-surface);
}

/* 细线标题：比 band 松一档，下边一条线 */
.ef-panel-header--line {
  min-height: 2.5rem;
  border-bottom: 1px solid var(--ef-line);
}

/* 左端的短竖条；在反转主题里自动取强调色 */
.ef-panel-header__tick {
  position: absolute;
  top: 50%;
  left: 0;
  width: 0.25rem;
  height: 1rem;
  background: var(--ef-accent-ink);
  translate: 0 -50%;
}

.ef-panel-header__title {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 计数、标签、小操作：不参与标题文字，也不收缩 */
.ef-panel-header__extra {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
}

/* 反色标题带靠底色分层；高对比模式下补一条线和一个可见的竖条 */
@media (forced-colors: active) {
  .ef-panel-header--band {
    border-bottom: 1px solid ButtonText;
  }

  .ef-panel-header__tick {
    background: ButtonText;
  }
}
</style>
