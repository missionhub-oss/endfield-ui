<script lang="ts">
/*
 * ToolbarGroup 的公开类型。
 * 根节点是普通 div，接受原生属性（id、class、style、data-*、事件）；
 * 组自己的名称仍然必填，漏传在编译期就会被拦下。
 * @vue-ignore 只影响运行时：原生属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { HTMLAttributes } from "vue";

type ToolbarGroupOwnProps = {
  /** 这一组管什么。必填，写成 aria-label。 */
  "aria-label": string;
  /** 整组禁用。 */
  disabled?: boolean;
};

type ToolbarGroupNativeProps = Omit<HTMLAttributes, "aria-label"> & {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};

export interface ToolbarGroupProps
  extends ToolbarGroupOwnProps,
    /* @vue-ignore */ ToolbarGroupNativeProps {}
</script>

<script setup lang="ts">
/*
 * 工具栏里的一组钮：读屏里算成一组，看上去和普通的一排没有区别。
 *
 * 用法：
 *   <ToolbarGroup aria-label="单据" disabled>
 *     <ToolbarButton>打印</ToolbarButton>
 *     <ToolbarButton>导出</ToolbarButton>
 *   </ToolbarGroup>
 *
 * 要视觉上的分隔，在组和组之间放 ToolbarSeparator；组本身不画线。
 */
import { computed, provide, useAttrs } from "vue";
import {
  TOOLBAR_GROUP_DISABLED,
  useToolbarContext,
} from "./Toolbar.vue";

const props = withDefaults(defineProps<ToolbarGroupProps>(), {
  disabled: false,
});

const attrs = useAttrs();

/* Vue 运行时把带连字符的 prop 归一成 ariaLabel；类型里仍保留设计规范的写法 */
const ariaLabel = computed(
  () =>
    (props as unknown as { ariaLabel?: string }).ariaLabel ??
    (attrs["aria-label"] as string | undefined),
);
const toolbar = useToolbarContext();
const isDisabled = computed(() => props.disabled || toolbar.disabled.value);

/* 只传给组里的按钮，不改变按钮自己的 disabled 状态 */
provide(TOOLBAR_GROUP_DISABLED, isDisabled);
</script>

<template>
  <div
    role="group"
    :aria-label="ariaLabel"
    :data-orientation="toolbar.orientation.value"
    :data-disabled="isDisabled ? '' : undefined"
    :class="[
      'ef-toolbar-group',
      `ef-toolbar-group--${toolbar.orientation.value}`,
    ]"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
/*
 * 默认布局写在 :where 里（零特异性）：参考用 cn() 合并 className，
 * 使用方传 gap-4 / flex-col 之类的类就能改间距和方向，和那边的覆盖效果一致。
 */
:where(.ef-toolbar-group) {
  display: flex;
  gap: 0.125rem;
}

:where(.ef-toolbar-group--horizontal) {
  flex-wrap: wrap;
  align-items: center;
}

:where(.ef-toolbar-group--vertical) {
  flex-direction: column;
}
</style>
