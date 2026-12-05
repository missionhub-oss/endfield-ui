<script lang="ts">
/*
 * ToolbarGroup 的公开类型。
 * 根节点是普通 div，接受原生属性（id、class、style、data-*、事件）；
 * 组自己的名称仍然必填，漏传在编译期就会被拦下。
 *
 * 自有 props 与原生 div 属性分两层写：defineProps 只拿第一层，
 * 第二层只扩展公开类型面。原因：defineProps<T>() 里 T 若同时 extends
 * 自有字段和 @vue-ignore 的导入类型，编译器可能整段丢掉运行时 props
 * （见 src/props-contract.test.ts），所以按 Input.vue 的写法拆开。
 * 原生属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { HTMLAttributes } from "vue";

/* 运行时只声明这两个；其余属性走 attrs。 */
type ToolbarGroupOwnProps = {
  /** 这一组管什么。必填，写成 aria-label。 */
  "aria-label": string;
  /** 整组禁用。 */
  disabled?: boolean;
};

/* 原生 div 属性：只进公开类型面，运行时靠 attrs 落到根节点。 */
type ToolbarGroupNativeProps = Omit<HTMLAttributes, "aria-label"> & {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};

/* 公开类型：设计规范里的 aria-label + 原生 div 属性，方便 TSX / h() 使用。 */
export type ToolbarGroupProps = ToolbarGroupOwnProps & ToolbarGroupNativeProps;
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

/*
 * 运行时只声明自有 props；ToolbarGroupProps 里的原生属性面只供类型检查，
 * 不会生成 prop，写错时会变成 attrs 继续落到根节点。
 */
const props = withDefaults(defineProps<ToolbarGroupOwnProps>(), {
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
 * 默认布局放进 @layer components，层内再用 :where 压到 0 优先级。
 *
 * 为什么要分层：Tailwind 4 把 utilities 放进 @layer utilities，而层外的规则
 * 按规范优先于所有层；只写 :where 的话，使用方按参考写 gap-4 / flex-col
 * 也改不动这里的 gap / 方向。放进 components 层后 utilities 排得更后，
 * 和参考 cn() 把 groupClass 与 className 合并成一条的效果一致。
 * 没有层叠层的项目里，无层级规则本来就排在所有层之上，覆盖能力不变。
 */
@layer components {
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
}
</style>
