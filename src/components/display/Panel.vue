<script lang="ts">
/*
 * Panel 的属性面：根节点是普通 div，接受全部 div 属性
 * （id、role、aria-*、data-*、事件监听器）；bordered 由组件自己管。
 * 公开别名 PanelProps 由 src/types/props.ts 从 $props 导出。
 * @vue-ignore 只影响运行时：这些属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { HTMLAttributes } from "vue";

interface PanelProps extends /* @vue-ignore */ HTMLAttributes {
  /** 1px 描边，默认有。关掉后只靠底色差分层。 */
  bordered?: boolean;
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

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

const props = withDefaults(defineProps<PanelProps>(), { bordered: true });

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
/* 背景/文字用 :where 把权重压到 0，使用方的单个 class 才能像参考的
   tailwind-merge 一样直接覆盖；默认仍是 raised 底 + 页面 ink。 */
:where(.ef-panel) {
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
}

/* 描边是唯一的分层手段；高对比模式下系统会替它换成可见线。
   :where 的 0 特异性会被构建产物中后置的 reset `* { border: 0 solid }` 抹掉，
   所以描边留在 :global 的普通 class（0,1,0）：压过 reset，又和消费方单个
   class 同级；消费方还可以用 --ef-panel-border 覆盖，不受样式加载顺序影响。 */
:global(.ef-panel--bordered) {
  border: var(--ef-panel-border, 1px solid var(--ef-line));
}
</style>
