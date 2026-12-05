<script lang="ts">
import type { HTMLAttributes } from "vue";

/* 记号的三档：24 / 32 / 40px，三角占一半。 */
export type PlayMarkSize = "sm" | "md" | "lg";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type PlayMarkOwnProps = {
  size?: PlayMarkSize;
};

/*
 * 公开类型：连同原生 <span> 的属性一起接受，id / title / class / style /
 * data-* 和事件都有补全；aria-hidden 仍可由调用方覆盖，和参考一致。
 * 原生属性只用 @vue-ignore 挡在运行时之外：传进来的属性继续经 $attrs
 * 落到根 span，defineProps 的 $props 仍然带着它们。
 */
export type PlayMarkProps = PlayMarkOwnProps &
  /* @vue-ignore */ HTMLAttributes & {
    /** 测试与埋点常用的原生 data-* 钩子。 */
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 播放记号：黄色小方块 + 墨色三角，只是一个记号，不能点，对读屏隐藏。
 *
 * 用法：
 *   <PlayMark />
 *   <PlayMark size="lg" />
 *
 * 整张卡已经是一个链接时用它（媒体卡的 video）；要它自己能点用 PlayButton。
 */
import { TriangleRight } from "../../icons/TriangleRight";

// 手动绑定 attrs：size 写出的 data-size 必须压过调用方手写的同名属性。
defineOptions({ inheritAttrs: false });

withDefaults(defineProps<PlayMarkOwnProps>(), { size: "md" });
</script>

<template>
  <span
    class="ef-play-mark"
    aria-hidden="true"
    v-bind="$attrs"
    :data-size="size"
  >
    <TriangleRight />
  </span>
</template>

<style scoped lang="scss">
/*
 * 默认样式放进 @layer components：Tailwind v4 把工具类放在更靠后的
 * @layer utilities，使用方写 size-12 / bg-* / rounded-* 时不用提高特异性
 * 就能盖掉内建值，和参考 cn() 合并单个 class 的效果一致。
 * 没有层叠层的项目里，无层规则的优先级本来就高于所有层，普通 class 也总能覆盖。
 * 层内再用 :where 压到 0 优先级，不靠选择器权重和调用方抢。
 *
 * 尺寸走自定义属性，三档规则只改值：盒子 class 改了 width / height，
 * 里面的三角要跟着变时，同一条自定义属性在 :where(svg) 上继续生效。
 * 有意不随主题变：它压在图上。黄色压在浅色图上时，认它靠的是里面的三角。
 */
@layer components {
  :where(.ef-play-mark) {
    --ef-play-mark-size: 2rem;
    --ef-play-mark-icon-size: 1rem;

    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--ef-play-mark-size);
    height: var(--ef-play-mark-size);
    border-radius: var(--ef-radius-xs);
    background: var(--ef-action);
    color: var(--ef-on-action);
  }

  /*
   * 三角尺寸只读变量，不写死在 [data-size] 的复合选择器里：
   * 使用方改盒子的普通 class 时，再写一条同名的 svg 规则就能盖掉它。
   */
  :where(.ef-play-mark) :deep(svg) {
    width: var(--ef-play-mark-icon-size, 1rem);
    height: var(--ef-play-mark-icon-size, 1rem);
  }

  :where(.ef-play-mark[data-size="sm"]) {
    --ef-play-mark-size: 1.5rem;
    --ef-play-mark-icon-size: 0.75rem;
  }

  :where(.ef-play-mark[data-size="md"]) {
    --ef-play-mark-size: 2rem;
    --ef-play-mark-icon-size: 1rem;
  }

  :where(.ef-play-mark[data-size="lg"]) {
    --ef-play-mark-size: 2.5rem;
    --ef-play-mark-icon-size: 1.25rem;
  }
}
</style>
