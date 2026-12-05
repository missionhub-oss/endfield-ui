<script lang="ts">
/* 公开类型：使用方 import 的就是这几个名字。 */
export type RoundedButtonVariant = "primary" | "default";
export type RoundedButtonIconPosition = "left" | "right";
export type RoundedButtonType = "button" | "submit" | "reset";
/** 单个槽位的追加类名；函数形式按 primary / default 返回不同类。 */
export type RoundedButtonSlotClass =
  | string
  | ((isPrimary: boolean) => string | undefined);
export type RoundedButtonClassNames = {
  button?: RoundedButtonSlotClass;
  text?: RoundedButtonSlotClass;
  icon?: RoundedButtonSlotClass;
};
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
 *   <RoundedButton :class-names="{ text: 'font-bold' }">确认</RoundedButton>
 *
 * 槽位：
 *   #icon        圆形图标片里的内容；loading 时换成旋转指示
 *   #default     文字；比 text 属性优先
 *
 * 鼠标进入 / 离开时，底色与内外边线在 200ms 内按四个色阶闪一次。
 * 触屏、减少动态效果、禁用和加载中都不闪；样式里仍保留静态悬停色。
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useReducedMotion } from "../../composables/useReducedMotion";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

/* aria-* 要和调用方传的值合并后单独绑定，属性不再自动落到根上 */
defineOptions({ inheritAttrs: false });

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
    /** 调用方传入的 aria-busy；loading 时强制为 true。 */
    ariaBusy?: string | boolean;
    /** 调用方传入的 aria-disabled；loading 时强制为 true。 */
    ariaDisabled?: string | boolean;
    /** 按槽位追加类名；函数形式按 primary / default 返回不同类。 */
    classNames?: RoundedButtonClassNames;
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
const reducedMotion = useReducedMotion();
const isCustomElement = useIsCustomElement();
let animation: Animation | null = null;

const isPrimary = computed(() => props.variant === "primary");

/* 参考的 classNames 可以是字符串，也可以是按变体返回类的函数 */
function resolveSlotClass(slot: RoundedButtonSlotClass | undefined) {
  return typeof slot === "function" ? slot(isPrimary.value) : slot;
}

const buttonClass = computed(() => resolveSlotClass(props.classNames?.button));
const textClass = computed(() => resolveSlotClass(props.classNames?.text));
const iconClass = computed(() => resolveSlotClass(props.classNames?.icon));

type AriaBooleanish = boolean | "true" | "false";

/* aria-* 布尔属性只收布尔或 "true"/"false"，其余真值归一成 true */
function toAriaBooleanish(
  value: string | boolean | undefined,
): AriaBooleanish | undefined {
  if (!value) return undefined;
  if (value === "false") return "false";
  return true;
}

/* loading 优先：调用方同时传 aria-busy="false" 也不能把忙碌状态盖掉 */
const ariaBusy = computed<AriaBooleanish | undefined>(() =>
  props.loading ? true : toAriaBooleanish(props.ariaBusy),
);
const ariaDisabled = computed<AriaBooleanish | undefined>(() =>
  props.loading ? true : toAriaBooleanish(props.ariaDisabled),
);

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

/* 触屏不闪；只认真正的鼠标悬停设备；调用方 preventDefault 也取消闪动 */
function canFlash(event: PointerEvent) {
  if (props.disabled || props.loading || reducedMotion.value) return false;
  if (event.defaultPrevented) return false;
  if (event.pointerType !== "mouse") return false;
  if (typeof window.matchMedia !== "function") return false;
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
    /* 只拦默认行为；事件继续冒泡，父级委托监听仍能收到 */
    event.preventDefault();
    return;
  }
  /* 自定义元素里 emit 会在宿主再派发一次，和原生冒泡叠成两次 */
  if (!isCustomElement) emit("click", event);
}

/* 状态一变就停掉正在跑的闪动，避免禁用或切换减少动态效果后还在闪 */
watch(
  () => [props.disabled, props.loading, reducedMotion.value, props.variant],
  cancelHover,
);

onBeforeUnmount(cancelHover);
</script>

<template>
  <button
    ref="button"
    v-bind="$attrs"
    class="ef-rounded-button"
    :class="buttonClass"
    :type="type"
    :disabled="disabled"
    :aria-busy="ariaBusy"
    :aria-disabled="ariaDisabled"
    :data-variant="variant"
    :data-icon-position="iconPosition"
    :data-loading="loading ? '' : undefined"
    @click="handleClick"
    @pointerenter="flashHover($event, true)"
    @pointerleave="flashHover($event, false)"
  >
    <span
      v-if="showIcon && iconPosition === 'left'"
      class="ef-rounded-button__icon ef-rounded-button-icon"
      :class="iconClass"
      aria-hidden="true"
    >
      <span
        v-if="loading"
        class="ef-rounded-button__spinner ef-rounded-button-spinner"
      />
      <slot v-else name="icon" />
    </span>

    <span
      class="ef-rounded-button__text ef-rounded-button-text"
      :class="textClass"
    >
      <slot>{{ text }}</slot>
    </span>

    <span
      v-if="showIcon && iconPosition === 'right'"
      class="ef-rounded-button__icon ef-rounded-button-icon"
      :class="iconClass"
      aria-hidden="true"
    >
      <span
        v-if="loading"
        class="ef-rounded-button__spinner ef-rounded-button-spinner"
      />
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

  /* 焦点环跟随主题：暗色下用亮黄，和参考的 --ef-focus 一致 */
  &:focus-visible {
    outline: 2px solid var(--ef-focus, #373537);
    outline-offset: 3px;
  }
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

/*
 * 参考只给 svg 设 font-size：1em 的图标按 1.3em 算，固定 16px 的保持 16px。
 * 这里再加最大宽高，把项目里默认 24px 的图标收进圆片，不放大调用方给的小图标。
 */
.ef-rounded-button__icon :deep(svg) {
  max-width: 1em;
  max-height: 1em;
  font-size: 1.3em;
}

.ef-rounded-button[data-variant="default"] .ef-rounded-button__icon {
  background: var(--ef-game-ink-muted);
  color: var(--ef-game-paper-dim);
}

.ef-rounded-button[data-variant="default"] .ef-rounded-button__icon :deep(svg) {
  max-width: 1em;
  max-height: 1em;
  font-size: 1em;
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
