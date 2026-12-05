<script lang="ts">
/* 公开尺寸类型：和 PlayMark 共用三档。 */
import type { ButtonHTMLAttributes } from "vue";
import type { PlayMarkSize } from "./PlayMark.vue";

export type PlayButtonSize = PlayMarkSize;

/*
 * 公开类型：自有字段写在字面量里，原生 <button> 属性用 @vue-ignore
 * 挡在运行时之外，继续经 $attrs 落到根按钮。
 * defineProps 的 $props 会带上两者，src/types/props.ts 的 PlayButtonProps
 * 因此自动获得 id / form / name / value / onClick / data-* 等补全；
 * 不在组件里再导出同名类型，避免和自动生成的别名撞名（那是共享文件）。
 */
type PlayButtonProps = {
  /** 默认“播放”。一页有好几个时写明播的是什么；运行时传 null 表示不要可访问名称。 */
  "aria-label"?: string;
  size?: PlayMarkSize;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
} & /* @vue-ignore */ Omit<ButtonHTMLAttributes, "aria-label"> & {
  /** 测试与埋点常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};
</script>

<script setup lang="ts">
/*
 * 播放钮：和播放记号同一个画法的按钮，给“点了就在原地播放”的封面用。
 *
 * 用法：
 *   <PlayButton />
 *   <PlayButton size="lg" aria-label="播放：秋季勘探计划 · 预告" />
 *   <PlayButton disabled aria-label="播放（不可用）" />
 *   <PlayButton class="promo-play" />          普通 class 可改宽高、圆角和底色
 *
 * 悬停时三角让一步；小号的点击区用伪元素向外补到 40px。
 */
import { computed } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";

/*
 * 手动绑定 attrs：调用方手写的 data-size 不能改掉尺寸，
 * 和参考把 data-size={size} 写在 {...props} 之后一致。
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PlayButtonProps>(), {
  size: "md",
  disabled: false,
  type: "button",
});

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed<string | undefined>(() => {
  const label = (props as unknown as { ariaLabel?: string | null }).ariaLabel;
  // 只有未传时才回退“播放”；显式 null 表示不要可访问名称
  if (label === undefined) return "播放";
  return label ?? undefined;
});
</script>

<template>
  <button
    v-bind="$attrs"
    class="ef-play-button"
    :type="type"
    :disabled="disabled"
    :aria-label="ariaLabel"
    :data-size="size"
  >
    <TriangleRight class="ef-play-button__triangle" />
  </button>
</template>

<style scoped lang="scss">
/*
 * 几何放进 @layer components：Tailwind v4 把工具类放在更靠后的
 * @layer utilities，使用方写 size-10 / rounded-* 时不用提高特异性就能盖掉；
 * 没有层叠层的项目里，无层规则的优先级本就高于所有层，普通 class 也总能覆盖。
 * 层内再用 :where 压到 0 优先级，不靠选择器权重和调用方抢。
 *
 * 底色和文字色不能放进层里：reset 的 `button { background; color }` 是
 * 无层规则，会压过带层的声明，按钮会变透明。它们留在普通 class 上（0,1,0），
 * 既压过 reset 的元素选择器，又低于使用方的复合 class。
 */
@layer components {
  :where(.ef-play-button) {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--ef-play-button-size, 2rem);
    height: var(--ef-play-button-size, 2rem);
    border-radius: var(--ef-radius-xs);
  }

  /* 三档尺寸只改变量：使用方写 class 改 --ef-play-button-size 也能覆盖。 */
  :where(.ef-play-button[data-size="sm"]) {
    --ef-play-button-size: 1.5rem;
    --ef-play-button-icon-size: 0.75rem;
  }

  :where(.ef-play-button[data-size="md"]) {
    --ef-play-button-size: 2rem;
    --ef-play-button-icon-size: 1rem;
  }

  :where(.ef-play-button[data-size="lg"]) {
    --ef-play-button-size: 2.5rem;
    --ef-play-button-icon-size: 1.25rem;
  }

  /* 24px 小于触屏的最小点击区，用伪元素向外补到 40px */
  .ef-play-button[data-size="sm"]::after {
    content: "";
    position: absolute;
    inset: -0.5rem;
  }

  /* 三角尺寸只读变量：使用方的 class 改它，普通 svg 规则就能盖掉。 */
  :where(.ef-play-button__triangle) {
    width: var(--ef-play-button-icon-size, 1rem);
    height: var(--ef-play-button-icon-size, 1rem);
  }
}

/* 底色与文字色留在无层规则里，压过 reset 的 button 选择器。 */
:global(.ef-play-button) {
  background: var(--ef-action);
  color: var(--ef-on-action);
  /* 和参考的 transition-colors 一致：底色与三角的 currentColor 一起过渡 */
  transition-property:
    color,
    background-color,
    border-color,
    outline-color,
    fill,
    stroke,
    text-decoration-color;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);
}

/* 焦点环写完整选择器：@include focus-ring 放在 :global 里会丢掉 :focus-visible。 */
:global(.ef-play-button:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

:global(.ef-play-button:not(:disabled):active) {
  background: var(--ef-action-pressed);
}

:global(.ef-play-button:disabled) {
  cursor: not-allowed;
  background: var(--ef-disabled);
  color: var(--ef-on-disabled);
}

/* 悬停：记号让一步，和 text 按钮的斜箭头悬停时挪一下是同一种做法 */
.ef-play-button__triangle {
  transition: translate var(--ef-duration-base) var(--ef-ease-standard);
}

/* 只在有指针的设备上留悬停位移：触屏点一下不会把三角粘在右移状态 */
@media (hover: hover) {
  .ef-play-button:not(:disabled):hover .ef-play-button__triangle {
    translate: 0.125rem 0;
  }
}

/* 按下反馈在所有设备上都保留；0.125rem 与参考的 translate-x-0.5 一致。 */
.ef-play-button:not(:disabled):active .ef-play-button__triangle {
  translate: 0.125rem 0;
}
</style>
