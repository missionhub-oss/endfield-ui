<script lang="ts">
/*
 * Panel 的属性面：根节点是普通 div，接受全部 div 属性
 * （id、role、aria-*、data-*、事件监听器）；bordered 由组件自己管。
 * 公开别名 PanelProps 由 src/types/props.ts 从 $props 导出。
 * @vue-ignore 只影响运行时：这些属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { HTMLAttributes } from "vue";

interface PanelProps extends /* @vue-ignore */ HTMLAttributes {
  /**
   * 1px 描边，默认有。关掉后只靠底色差分层。
   * 原生 HTML 的布尔属性只能表达“有/无”，写 bordered="false" 仍然为真，
   * 所以这里同时接受字符串形式，把 "false" 当作关闭。
   */
  bordered?: boolean | "" | "true" | "false";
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

/* 原生 HTML 不能传布尔：bordered="false" 会被 Vue 的 Boolean 转换当成真值，
   这里把字符串 "false" 一并视为关闭，同时兼容 Vue 的 :bordered="false"。 */
const isBordered = computed(
  () => props.bordered !== false && props.bordered !== "false",
);

const classes = computed(() => [
  "ef-panel",
  { "ef-panel--bordered": isBordered.value },
]);
</script>

<template>
  <div :class="classes" :data-bordered="isBordered ? '' : undefined">
    <slot />
  </div>
</template>

<style scoped lang="scss">
/* 底色/文字与参考的普通 utility class 同为 (0,1,0)：不会被页面上的
   元素选择器（例如 div { background }）压过；普通单类按加载顺序覆盖。
   需要与顺序无关时，用 --ef-panel-bg / --ef-panel-ink 变量。 */
:global(.ef-panel) {
  background: var(--ef-panel-bg, var(--ef-surface-raised));
  color: var(--ef-panel-ink, var(--ef-ink));
}

/* 描边是唯一的分层手段；高对比模式下系统会替它换成可见线。
   :where 的 0 特异性会被构建产物中后置的 reset `* { border: 0 solid }` 抹掉，
   所以描边留在 :global 的普通 class（0,1,0）：压过 reset，又和消费方单个
   class 同级；消费方还可以用 --ef-panel-border 覆盖，不受样式加载顺序影响。 */
:global(.ef-panel--bordered) {
  border: var(--ef-panel-border, 1px solid var(--ef-line));
}

/* 原生入口的宿主 <ef-panel> 默认是 inline；面板在参考里是块级 div，
   块级化之后给宿主加 padding/border 才不会再产生上下 24px 的行盒。
   根因在 src/web.ts 的统一宿主策略，这里先守住本组件。 */
:global(:where(ef-panel)) {
  display: block;
}
</style>
