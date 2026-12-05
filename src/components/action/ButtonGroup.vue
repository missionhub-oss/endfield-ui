<script lang="ts">
/*
 * ButtonGroup 的公开类型：与参考的 ButtonGroupAlign / Orientation / Gap 同名，
 * 使用方可以从主入口直接 import。运行时的 own props 用不 extends 导入类型的
 * 本地类型（src/props-contract.test.ts 守着编译器丢 props 的坑）；
 * 原生 div 属性面用 @vue-ignore 只留在类型里，继续走 $attrs。
 */
import type { HTMLAttributes } from "vue";

/** 横排时靠哪边。 */
export type ButtonGroupAlign = "start" | "end" | "between";
/** 横排或竖排。 */
export type ButtonGroupOrientation = "horizontal" | "vertical";
/** 按钮之间 8px 或 12px。 */
export type ButtonGroupGap = "sm" | "md";

/** 组件自己的 props；运行时只注册这些。 */
type ButtonGroupOwnProps = {
  /** 横排时靠哪边，默认 end：主要行动放最右。 */
  align?: ButtonGroupAlign;
  /** 竖排时按钮等宽，主要行动放最下。 */
  orientation?: ButtonGroupOrientation;
  /** 按钮之间 8px 或 12px。 */
  gap?: ButtonGroupGap;
};

/** defineProps 的完整类型面：自有 props + 原生 div 属性 + data-* 钩子。 */
type ButtonGroupProps = ButtonGroupOwnProps &
  /* @vue-ignore */ Omit<HTMLAttributes, "children"> & {
    /** 测试与埋点常用的原生 data-* 钩子；Vue 的 HTMLAttributes 不含它们。 */
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 并排的一组按钮。
 *
 * 用法：
 *   <ButtonGroup>
 *     <Button variant="light">取消</Button>
 *     <Button variant="action">确认</Button>
 *   </ButtonGroup>
 *   <ButtonGroup orientation="vertical" aria-label="窄栏里的操作">…</ButtonGroup>
 *
 * 主要行动写在最后（最右或最下），一组里最多一个 action。
 * class 覆盖靠 0 特异性布局规则：使用方写 flex-nowrap / gap-* 就能改掉默认。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  align: "end",
  orientation: "horizontal",
  gap: "md",
});

const classes = computed(() => [
  "ef-button-group",
  `ef-button-group--${props.orientation}`,
  // 参考竖排分支不读取 align，只保留横排的左右对齐。
  ...(props.orientation === "horizontal"
    ? [`ef-button-group--align-${props.align}`]
    : []),
  `ef-button-group--gap-${props.gap}`,
]);
</script>

<template>
  <div role="group" :class="classes" :data-orientation="orientation">
    <slot />
  </div>
</template>

<style scoped lang="scss">
/*
 * 布局全部放进 :where()（0 特异性）：参考用 tailwind-merge 把 className
 * 放在最后一组类里，使用方写一个 .my-group 就能改方向、间距、对齐；
 * 这里用选择器权重做到同样的事，不依赖样式表顺序。
 */
:global(:where(.ef-button-group)) {
  display: flex;
}

/* 横排才换行并纵向居中，参考的竖排分支保持默认 nowrap。 */
:global(:where(.ef-button-group--horizontal)) {
  flex-wrap: wrap;
  align-items: center;
}

:global(:where(.ef-button-group--gap-sm)) { gap: 0.5rem; }
:global(:where(.ef-button-group--gap-md)) { gap: 0.75rem; }
:global(:where(.ef-button-group--align-start)) { justify-content: flex-start; }
:global(:where(.ef-button-group--align-end)) { justify-content: flex-end; }
:global(:where(.ef-button-group--align-between)) { justify-content: space-between; }

/* 竖排：主轴换列，交叉轴拉伸让按钮等宽（参考不读 align，横排的对齐类不会挂上） */
:global(:where(.ef-button-group--vertical)) {
  flex-direction: column;
  align-items: stretch;
}

/*
 * 原生入口的宿主 <ef-button-group> 默认 inline：内层是块级 flex 根时
 * 宿主会多出行盒。这里让宿主也按块级盒参与布局，组宽与内层一致。
 * 根因在共享的 src/web.ts 宿主策略；元素选择器 0 特异性，使用方 class 可覆盖。
 */
:global(:where(ef-button-group)) {
  display: block;
}
</style>
