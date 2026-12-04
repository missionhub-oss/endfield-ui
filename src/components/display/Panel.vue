<script setup lang="ts">
/*
 * 面板：围住一组信息的容器。
 *
 * 用法：
 *   <Panel>
 *     <PanelHeader>测绘进度</PanelHeader>
 *     <PanelRows>
 *       <PanelRow label="采样点">128</PanelRow>
 *     </PanelRows>
 *   </Panel>
 *
 *   <Panel :bordered="false">只靠底色差分层</Panel>
 *
 * 规则：直角、没有阴影；底色只比页面差一档。不要面板套面板。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 1px 描边，默认有。关掉后只靠底色差分层。 */
    bordered?: boolean;
  }>(),
  { bordered: true },
);

const classes = computed(() => [
  "ef-panel",
  { "ef-panel--bordered": props.bordered },
]);
</script>

<template>
  <div :class="classes" :data-bordered="bordered ? '' : undefined">
    <slot />
  </div>
</template>

<style scoped lang="scss">
.ef-panel {
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
}

/* 描边是唯一的分层手段；高对比模式下系统会替它换成可见线 */
.ef-panel--bordered {
  border: 1px solid var(--ef-line);
}
</style>
