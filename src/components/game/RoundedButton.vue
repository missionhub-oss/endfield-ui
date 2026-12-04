<script lang="ts">
/* 公开类型：使用方 import 的就是这两个名字。 */
export type RoundedButtonVariant = "primary" | "default";
export type RoundedButtonIconPosition = "left" | "right";
export type RoundedButtonType = "button" | "submit" | "reset";
</script>

<script setup lang="ts">
/*
 * 游戏里的胶囊文字按钮。
 *
 * 用法：
 *   <RoundedButton>确认</RoundedButton>
 *   <RoundedButton variant="default" :show-icon="false">取消</RoundedButton>
 *   <RoundedButton loading>提交中</RoundedButton>
 *   <RoundedButton type="submit">保存</RoundedButton>
 *
 * 槽位：
 *   #icon        圆形图标片里的内容；loading 时换成旋转指示
 *   #default     文字；比 text 属性优先
 *
 * 鼠标进入 / 离开时，底色与内外边线在 200ms 内按四个色阶闪一次。
 * 触屏、减少动态效果、禁用和加载中都不闪；样式里仍保留静态悬停色。
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    /** primary 深灰底浅字；default 浅灰底深字。 */
    variant?: RoundedButtonVariant;
    /** 纯文字按钮的备用文字；默认插槽优先。 */
    text?: string;
    /** 是否显示右侧 / 左侧的圆形图标片。 */
    showIcon?: boolean;
    /** 图标片在文字左侧还是右侧，默认右侧。 */
    iconPosition?: RoundedButtonIconPosition;
    /** 提交中：图标片换成旋转指示，保留焦点，不响应点击。 */
    loading?: boolean;
    disabled?: boolean;
    /** 原生按钮类型，默认 button。 */
    type?: RoundedButtonType;
  }>(),
  {
    variant: "primary",
    text: "",
    showIcon: true,
    iconPosition: "right",
    loading: false,
    disabled: false,
    type: "button",
  },
);

const emit = defineEmits<{
  /* 加载中要拦住点击但保留焦点，所以这里接管 click 再转出去 */
  click: [event: MouseEvent];
}>();

const button = ref<HTMLButtonElement>();
let animation: Animation | null = null;

type HoverFrames = {
  enter: readonly string[];
  leave: readonly string[];
  enterBorder: string;
  leaveBorder: string | readonly string[];
};

/* 四个色阶与设计规范一致；边框色只在离开时有一条更浅的尾帧 */
const hoverColors: Record<RoundedButtonVariant, HoverFrames> = {
  primary: {
    enter: ["#2a272877", "#2a2728b5", "#2a272877", "#2a2728b5"],
    leave: ["#2a2728b5", "#2a2728", "#2a2728b5", "#2a2728"],
    enterBorder: "#81807f",
    leaveBorder: "#81807f",
  },
  default: {
    enter: ["#ececec77", "#e8e8e8b5", "#ececec77", "#e8e8e8b5"],
    leave: ["#e8e8e8b5", "#f2f1ef", "#e8e8e8b5", "#f2f1ef"],
    enterBorder: "#a5a5a5",
    leaveBorder: ["#a5a5a5", "#a0a2a3", "#a5a5a5", "#a0a2a3"],
  },
};

const isBusy = computed(() => props.loading || props.disabled);

function cancelHover() {
  animation?.cancel();
  animation = null;
}

/* 触屏不闪；只认真正的鼠标悬停设备 */
function canFlash(event: PointerEvent) {
  if (props.disabled || props.loading) return false;
  if (event.pointerType !== "mouse") return false;
  if (typeof window.matchMedia !== "function") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function flashHover(event: PointerEvent, entering: boolean) {
  if (!canFlash(event)) return;
  const node = button.value;
  if (!node || typeof node.animate !== "function") return;

  cancelHover();
  const colors = hoverColors[props.variant];
  const backgrounds = entering ? colors.enter : colors.leave;
  const borders = entering ? colors.enterBorder : colors.leaveBorder;
  const borderList =
    typeof borders === "string" ? backgrounds.map(() => borders) : borders;

  animation = node.animate(
    backgrounds.map((backgroundColor, index) => ({
      backgroundColor,
      boxShadow: `0 0 0 0.1em ${backgroundColor}, 0 0 0 0.1em ${
        borderList[index] ?? borderList[0]
      } inset`,
    })),
    { duration: 200, easing: "ease-out" },
  );
  animation.onfinish = () => {
    animation = null;
  };
}

function handleClick(event: MouseEvent) {
  if (isBusy.value) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  emit("click", event);
}

/* 状态一变就停掉正在跑的闪动，避免禁用后还在闪 */
watch(
  () => [props.disabled, props.loading, props.variant],
  cancelHover,
);

onBeforeUnmount(cancelHover);
</script>

<template>
  <button
    ref="button"
    class="ef-rounded-button"
    :type="type"
    :disabled="disabled"
    :aria-busy="loading || undefined"
    :aria-disabled="loading || undefined"
    :data-variant="variant"
    :data-icon-position="iconPosition"
    :data-loading="loading ? '' : undefined"
    @click="handleClick"
    @pointerenter="flashHover($event, true)"
    @pointerleave="flashHover($event, false)"
  >
    <span
      v-if="showIcon && iconPosition === 'left'"
      class="ef-rounded-button__icon"
      aria-hidden="true"
    >
      <span v-if="loading" class="ef-rounded-button__spinner" />
      <slot v-else name="icon" />
    </span>

    <span class="ef-rounded-button__text"><slot>{{ text }}</slot></span>

    <span
      v-if="showIcon && iconPosition === 'right'"
      class="ef-rounded-button__icon"
      aria-hidden="true"
    >
      <span v-if="loading" class="ef-rounded-button__spinner" />
      <slot v-else name="icon" />
    </span>
  </button>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-rounded-button {
  @include game-palette;

  display: inline-flex;
  box-sizing: border-box;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  min-width: 7rem;
  padding: 0.3em 0.35em;
  border: 0;
  border-radius: 9999px;
  background: var(--ef-game-ink);
  color: var(--ef-game-paper);
  font-family: inherit;
  font-size: 1rem;
  line-height: 1.5;
  cursor: default;
  box-shadow:
    0 0 0 0.1em var(--ef-game-ink),
    0 0 0 0.1em var(--ef-game-line) inset;
  @include game-focus-ring(3px);
}

.ef-rounded-button[data-variant="default"] {
  background: var(--ef-game-paper-dim);
  color: var(--ef-game-ink-muted);
  box-shadow:
    0 0 0 0.1em var(--ef-game-paper-dim),
    0 0 0 0.1em var(--ef-game-line-soft) inset;
}

/* 左侧图标时，左边的内边距收窄，让圆片贴边 */
.ef-rounded-button[data-icon-position="left"] {
  padding-left: 0.3em;
}

.ef-rounded-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.ef-rounded-button[data-loading] {
  cursor: progress;
}

.ef-rounded-button__text {
  flex: 1;
  min-width: 0;
  text-align: center;
}

/* 图标圆片：主按钮浅底深字，次按钮反过来 */
.ef-rounded-button__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.3em;
  height: 1.3em;
  border-radius: 9999px;
  background: var(--ef-game-paper);
  color: var(--ef-game-ink);
  pointer-events: none;
  transition:
    background-color 300ms ease,
    color 300ms ease;
}

.ef-rounded-button__icon :deep(svg) {
  width: 1em;
  height: 1em;
}

.ef-rounded-button[data-variant="default"] .ef-rounded-button__icon {
  background: var(--ef-game-ink-muted);
  color: var(--ef-game-paper-dim);
}

.ef-rounded-button[data-variant="default"] .ef-rounded-button__icon :deep(svg) {
  width: 0.9em;
  height: 0.9em;
}

/* 加载方块：黄圈白顶，方片里也能看清 */
.ef-rounded-button__spinner {
  box-sizing: border-box;
  width: 1em;
  height: 1em;
  border: 2px solid var(--ef-game-spinner);
  border-top-color: var(--ef-game-paper);
  border-radius: 9999px;
  animation: ef-rounded-button-spin 1s linear infinite;
}

@keyframes ef-rounded-button-spin {
  to {
    transform: rotate(360deg);
  }
}

/* 静态悬停色：脚本动画被系统关掉时也有反馈 */
@media (hover: hover) and (pointer: fine) {
  .ef-rounded-button:not(:disabled):not([data-loading]):hover {
    background: #2a2728b5;
    box-shadow:
      0 0 0 0.1em #2a2728b5,
      0 0 0 0.1em var(--ef-game-line) inset;
  }

  .ef-rounded-button[data-variant="default"]:not(:disabled):not(
      [data-loading]
    ):hover {
    background: #e8e8e8b5;
    box-shadow:
      0 0 0 0.1em #e8e8e8b5,
      0 0 0 0.1em var(--ef-game-line-strong) inset;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-rounded-button__icon {
    transition: none;
  }

  .ef-rounded-button__spinner {
    animation: none;
  }
}

@media (forced-colors: active) {
  .ef-rounded-button {
    border: 1px solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
    box-shadow: none;
  }

  .ef-rounded-button:disabled {
    border-color: GrayText;
    color: GrayText;
  }

  .ef-rounded-button__icon {
    border: 1px solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }

  .ef-rounded-button__spinner {
    border-color: ButtonText;
    border-top-color: Highlight;
  }
}
</style>
