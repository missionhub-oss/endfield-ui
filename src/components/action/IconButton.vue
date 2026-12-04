<script lang="ts">
export type IconButtonVariant = "plain" | "floating" | "accent" | "inverse";
export type IconButtonSize = "sm" | "md" | "lg";
</script>

<script setup lang="ts">
/*
 * 纯图标按钮。
 *
 * 用法：
 *   <IconButton aria-label="关闭"><Close /></IconButton>
 *   <IconButton variant="accent" :pressed="on" aria-label="加粗"><b>B</b></IconButton>
 *
 * 必须有 aria-label：图标本身对读屏是隐藏的。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /**
     * 纯图标控件必须写 `aria-label`（原生属性，直接透传到 <button>）。
     * 这里不把它声明成 prop，因为 Vue 对带连字符的 prop 支持不直观。
     */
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
  }>(),
  { variant: "plain", size: "md", pressed: null, disabled: false, type: "button" },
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
    :aria-pressed="pressed === null ? undefined : pressed"
    :data-variant="variant"
    :data-size="size"
  >
    <slot />
  </button>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-icon-button {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--ef-radius-sm);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  @media (forced-colors: active) {
    border: 1px solid ButtonText;
  }
}

.ef-icon-button--floating { border-radius: 9999px; }

/* 尺寸；小号 32px 小于触屏最小点击区，用伪元素向外补到 40px */
.ef-icon-button--sm {
  width: 2rem;
  height: 2rem;
  &::after { content: ""; position: absolute; inset: -0.25rem; }
  :deep(svg) { width: 1rem; height: 1rem; }
}
.ef-icon-button--md {
  width: 2.5rem;
  height: 2.5rem;
  :deep(svg) { width: 1.25rem; height: 1.25rem; }
}
.ef-icon-button--lg {
  width: 3rem;
  height: 3rem;
  :deep(svg) { width: 1.5rem; height: 1.5rem; }
}

/* 四种变体的底色 */
.ef-icon-button--plain {
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
}
.ef-icon-button--plain:hover { background: var(--ef-surface-muted); color: var(--ef-ink); }
.ef-icon-button--plain:active { background: var(--ef-line); }
.ef-icon-button--plain.is-pressed { background: var(--ef-surface-muted); color: var(--ef-ink); }
.ef-icon-button--plain.is-pressed:active { background: var(--ef-line); }

/* floating 有意不随主题翻转：它要压在图像和深色版块上 */
.ef-icon-button--floating {
  background: var(--ef-neutral-50);
  color: var(--ef-neutral-900);
  box-shadow: var(--ef-shadow-sm);
}
.ef-icon-button--floating:hover { background: var(--ef-neutral-200); }
.ef-icon-button--floating:active { background: var(--ef-neutral-300); }
.ef-icon-button--floating.is-pressed { background: var(--ef-neutral-200); }

.ef-icon-button--accent {
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
}
.ef-icon-button--accent:hover { background: var(--ef-action); color: var(--ef-on-action); }
.ef-icon-button--accent:active { background: var(--ef-action-pressed); }
.ef-icon-button--accent.is-pressed { background: var(--ef-action); color: var(--ef-on-action); }

.ef-icon-button--inverse {
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
}
.ef-icon-button--inverse:hover { background: var(--ef-surface-inverse); color: var(--ef-accent-ink-inverse); }
.ef-icon-button--inverse:active { background: var(--ef-surface-inverse); }
.ef-icon-button--inverse.is-pressed { background: var(--ef-surface-inverse); color: var(--ef-accent-ink-inverse); }

/* 禁用 */
.ef-icon-button.is-disabled { cursor: not-allowed; }
.ef-icon-button--plain.is-disabled,
.ef-icon-button--accent.is-disabled,
.ef-icon-button--inverse.is-disabled {
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-disabled);
}
.ef-icon-button--floating.is-disabled {
  background: var(--ef-neutral-50);
  color: var(--ef-neutral-400);
  box-shadow: var(--ef-shadow-sm);
}

/* 高对比模式：没激活的补线；激活的整块用系统的选中色 */
@media (forced-colors: active) {
  .ef-icon-button.is-pressed {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
  }
  .ef-icon-button.is-disabled {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
