<script lang="ts">
/*
 * IconButton 的公开类型与属性面。
 *
 * defineProps 分两层：运行时的 IconButtonOwnProps 不 extends 任何导入类型，
 * 避免 @vue/compiler-sfc 把整段运行时 props 丢掉（src/props-contract.test.ts 守着）；
 * 原生 <button> 属性面用 @vue-ignore 只留在类型里，继续经 $attrs 落到根按钮。
 *
 * 不在这里导出 IconButtonProps：src/types/props.ts 会从默认导出的 $props
 * 生成同名别名，两处同名会让 index.ts 的 `export *` 冲突（与 Kbd.vue 同一约定）。
 */
import type { ButtonHTMLAttributes } from "vue";

export type IconButtonVariant = "plain" | "floating" | "accent" | "inverse";
export type IconButtonSize = "sm" | "md" | "lg";

/** 组件自己的 props；运行时只注册这些。 */
type IconButtonOwnProps = {
  /** 纯图标控件必须有的可访问名称。 */
  "aria-label": string;
  /** plain 方形浅灰、floating 圆形白底、accent 悬停变黄、inverse 悬停变墨底。 */
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /**
   * 开关类按钮的激活状态，同时输出 aria-pressed。
   * 用 null 表示“这不是开关”：普通图标按钮不该被读屏读成 toggle。
   */
  pressed?: boolean | null;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
};

/* 这三项由组件自己接管，从原生属性面去掉，避免同名声明打架。 */
type IconButtonNativeProps = Omit<
  ButtonHTMLAttributes,
  "aria-label" | "disabled" | "type"
> & {
  /** 测试与埋点常用的原生 data-* 钩子；Vue 的 ButtonHTMLAttributes 不含它们。 */
  [key: `data-${string}`]: unknown;
};

/** defineProps 的完整类型面：自有 props + 原生 <button> 属性。 */
type IconButtonProps = IconButtonOwnProps &
  /* @vue-ignore */ IconButtonNativeProps;
</script>

<script setup lang="ts">
/*
 * 纯图标按钮。
 *
 * 用法：
 *   <IconButton aria-label="关闭"><Close /></IconButton>
 *   <IconButton variant="accent" :pressed="on" aria-label="加粗"><b>B</b></IconButton>
 *   <IconButton aria-label="分享" class="my-icon-button"><Share /></IconButton>
 *
 * 必须有 aria-label：图标本身对读屏是隐藏的。
 *
 * 覆盖：几何、尺寸、圆角都在 0 特异性的 :where() 里，使用方写一个 class
 * 就能换宽高和圆角；配色走 --ef-icon-button-bg / -fg 系列变量，写 class
 * 改变量即可，不受样式表顺序影响。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<IconButtonProps>(), {
  variant: "plain",
  size: "md",
  pressed: null,
  disabled: false,
  type: "button",
});

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);

const classes = computed(() => [
  "ef-icon-button",
  `ef-icon-button--${props.variant}`,
  `ef-icon-button--${props.size}`,
  {
    "is-pressed": props.pressed === true,
    "is-disabled": props.disabled,
  },
]);
</script>

<template>
  <button
    :type="type"
    :class="classes"
    :disabled="disabled"
    :aria-label="ariaLabel"
    :aria-pressed="pressed === null ? undefined : pressed"
    :data-variant="variant"
    :data-size="size"
  >
    <slot />
  </button>
</template>

<style scoped lang="scss">
/* 几何、尺寸、圆角放进 :where()，特异性归零：
 * 使用方写一个 .my-icon-button 就能像参考的 className 一样换宽高和圆角，
 * 不用跟组件的 scoped 选择器比权重。reset 不声明这些属性，0 特异性也安全。
 */
:global(:where(.ef-icon-button)) {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--ef-radius-sm);
}

/*
 * 底色与文字色必须留在普通类（0,1,0）：reset 的 `button { background; color }`
 * 是 0,0,1 且构建后排在本文件之后，放进 :where() 会被它盖成透明。
 * 具体颜色先读变量，使用方写 class 改 --ef-icon-button-bg / -fg 即可覆盖。
 */
:global(.ef-icon-button) {
  background: var(--ef-icon-button-bg, var(--ef-surface-sunken));
  color: var(--ef-icon-button-fg, var(--ef-ink-secondary));
  box-shadow: var(--ef-icon-button-shadow, none);
  /* 和参考的 transition-colors 同一组属性：焦点环、边框、图标描边一起补间 */
  transition-property:
    color, background-color, border-color, outline-color, text-decoration-color,
    fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);
}

/* 焦点环写完整选择器：@include focus-ring 包在 :global 里会丢掉 :focus-visible */
:global(.ef-icon-button:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

@media (forced-colors: active) {
  :global(.ef-icon-button) {
    border: 1px solid ButtonText;
  }
}

/* 尺寸；小号 32px 小于触屏最小点击区，用伪元素向外补到 40px */
:global(:where(.ef-icon-button--sm)) {
  width: 2rem;
  height: 2rem;
}
:global(:where(.ef-icon-button--sm)::after) {
  content: "";
  position: absolute;
  inset: -0.25rem;
}
:global(:where(.ef-icon-button--sm) svg) {
  width: 1rem;
  height: 1rem;
}
:global(:where(.ef-icon-button--md)) {
  width: 2.5rem;
  height: 2.5rem;
}
:global(:where(.ef-icon-button--md) svg) {
  width: 1.25rem;
  height: 1.25rem;
}
:global(:where(.ef-icon-button--lg)) {
  width: 3rem;
  height: 3rem;
}
:global(:where(.ef-icon-button--lg) svg) {
  width: 1.5rem;
  height: 1.5rem;
}

/* floating 是圆钮，方形三种保持 4px 微圆角 */
:global(:where(.ef-icon-button--floating)) {
  border-radius: 9999px;
}

/*
 * 四种变体只给变量，状态规则统一写一份：消费方覆盖变量即可换色，
 * 不必重复一遍 hover / active / pressed / disabled。
 */
:global(:where(.ef-icon-button--plain)) {
  --ef-icon-button-bg: var(--ef-surface-sunken);
  --ef-icon-button-fg: var(--ef-ink-secondary);
  --ef-icon-button-bg-hover: var(--ef-surface-muted);
  --ef-icon-button-fg-hover: var(--ef-ink);
  --ef-icon-button-bg-state: var(--ef-surface-muted);
  --ef-icon-button-fg-state: var(--ef-ink);
  --ef-icon-button-bg-press: var(--ef-line);
}

/* floating 有意不随主题翻转：它要压在图像和深色版块上 */
:global(:where(.ef-icon-button--floating)) {
  --ef-icon-button-bg: var(--ef-neutral-50);
  --ef-icon-button-fg: var(--ef-neutral-900);
  --ef-icon-button-bg-hover: var(--ef-neutral-200);
  --ef-icon-button-fg-hover: var(--ef-neutral-900);
  --ef-icon-button-bg-state: var(--ef-neutral-200);
  --ef-icon-button-fg-state: var(--ef-neutral-900);
  --ef-icon-button-bg-press: var(--ef-neutral-300);
  --ef-icon-button-shadow: var(--ef-shadow-sm);
  --ef-icon-button-bg-disabled: var(--ef-neutral-50);
  --ef-icon-button-fg-disabled: var(--ef-neutral-400);
  --ef-icon-button-shadow-disabled: var(--ef-shadow-sm);
}

:global(:where(.ef-icon-button--accent)) {
  --ef-icon-button-bg: var(--ef-surface-sunken);
  --ef-icon-button-fg: var(--ef-ink-secondary);
  --ef-icon-button-bg-hover: var(--ef-action);
  --ef-icon-button-fg-hover: var(--ef-on-action);
  --ef-icon-button-bg-state: var(--ef-action);
  --ef-icon-button-fg-state: var(--ef-on-action);
  --ef-icon-button-bg-press: var(--ef-action-pressed);
}

:global(:where(.ef-icon-button--inverse)) {
  --ef-icon-button-bg: var(--ef-surface-sunken);
  --ef-icon-button-fg: var(--ef-ink-secondary);
  --ef-icon-button-bg-hover: var(--ef-surface-inverse);
  --ef-icon-button-fg-hover: var(--ef-accent-ink-inverse);
  --ef-icon-button-bg-state: var(--ef-surface-inverse);
  --ef-icon-button-fg-state: var(--ef-accent-ink-inverse);
  --ef-icon-button-bg-press: var(--ef-surface-inverse);
}

/*
 * 悬停只在真有指针的设备上生效：触屏点一下不会把底色粘住。
 * 已激活（is-pressed）时不套 hover：参考的 pressed 类里没有 hover 变体，
 * 激活色必须压过悬停色。
 */
@media (hover: hover) {
  :global(.ef-icon-button:hover:not(.is-disabled):not(.is-pressed)) {
    background: var(--ef-icon-button-bg-hover, var(--ef-icon-button-bg));
    color: var(--ef-icon-button-fg-hover, var(--ef-icon-button-fg));
  }
}

/* 按下瞬间压深一档；禁用时由后面的禁用规则接管 */
:global(.ef-icon-button:active:not(.is-disabled):not(.is-pressed)) {
  background: var(--ef-icon-button-bg-press, var(--ef-icon-button-bg));
}
:global(.ef-icon-button.is-pressed) {
  background: var(--ef-icon-button-bg-state, var(--ef-icon-button-bg));
  color: var(--ef-icon-button-fg-state, var(--ef-icon-button-fg));
}
/* is-pressed 的 :active 权重比上面两条高：pressed 时按下仍要看到压深 */
:global(.ef-icon-button.is-pressed:active:not(.is-disabled)) {
  background: var(--ef-icon-button-bg-press, var(--ef-icon-button-bg));
}

/* 它打开的浮层还开着时保持墨底；Reka 把 data-state 写在触发按钮上，
   data-popup-open 是同一语义的兼容写法。只有 inverse 有这个状态。 */
:global(.ef-icon-button--inverse[data-state="open"]),
:global(.ef-icon-button--inverse[data-popup-open]) {
  background: var(--ef-icon-button-bg-state, var(--ef-icon-button-bg));
  color: var(--ef-icon-button-fg-state, var(--ef-icon-button-fg));
}

/* 禁用 */
:global(.ef-icon-button.is-disabled) {
  cursor: not-allowed;
  background: var(--ef-icon-button-bg-disabled, var(--ef-icon-button-bg));
  color: var(--ef-icon-button-fg-disabled, var(--ef-ink-disabled));
  box-shadow: var(--ef-icon-button-shadow-disabled, none);
}

/*
 * 高对比模式：没激活的补线；激活的整块用系统的选中色。
 * 参考先判 disabled：既禁用又激活时不套用 Highlight 底色。
 * :active 选择器带 :not() 后特异性更高，这里补上同款按下选择器保证系统色仍然胜出。
 */
@media (forced-colors: active) {
  /* 1px 的线让伪元素的起点向内缩了 1px，多补 1px 才还是 40px 点击区 */
  :global(:where(.ef-icon-button--sm)::after) {
    inset: -0.3125rem;
  }
  :global(.ef-icon-button.is-pressed:not(.is-disabled)),
  :global(.ef-icon-button.is-pressed:not(.is-disabled):active) {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
  }
  :global(.ef-icon-button.is-disabled) {
    border-color: GrayText;
    color: GrayText;
  }
}

/*
 * 原生入口的宿主 <ef-icon-button> 默认是 inline：普通流里会按页面行高
 * 撑出 40×24 的盒子，按钮上下溢出宿主。让宿主也 inline-flex 并与按钮同高，
 * 盒尺寸就回到 40×40。根因在共享的 src/web.ts / light DOM 宿主模型，
 * 这里先守住本组件（与 Kbd / ItemGrid 同样的做法）；元素选择器 0 特异性，
 * 使用方自己的 class 仍然盖得住。
 */
:global(:where(ef-icon-button)) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
}
</style>
