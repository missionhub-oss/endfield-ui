<script lang="ts">
import type { AlertAction } from "./useAlertActions";

/* 公开类型：紧凑确认卡片的属性。 */
export type BannerAlertProps = {
  /** 必填的读屏名称，不在画面上额外显示一行标题。 */
  title: string;
  /** 额外的读屏说明。 */
  description?: string;
  open?: boolean;
  defaultOpen?: boolean;
  /** 点遮罩是否请求关闭，默认允许。 */
  dismissible?: boolean;
  /** Esc 是否请求关闭；不传时跟随 dismissible。 */
  keyboardCloseable?: boolean;
  /** 只留确认按钮。 */
  hideCancel?: boolean;
  cancelText?: string;
  confirmText?: string;
  /** 外部加载中：按钮禁用、面板标记 aria-busy，并挡住关闭请求。 */
  loading?: boolean;
  /** 按钮里的圆形图标片。 */
  showIcon?: boolean;
  /** 卡片宽度，数字按 px，默认 30em。 */
  width?: string | number;
  /** 卡片高度，数字按 px；正文超出时在内容区滚动。 */
  height?: string | number;
  keepMounted?: boolean;
  modal?: boolean;
  container?: string | HTMLElement;
  onOpenChange?: (open: boolean) => void;
  onConfirm?: AlertAction;
  onCancel?: AlertAction;
  onDismiss?: AlertAction;
  onClose?: AlertAction;
};
</script>

<script setup lang="ts">
/*
 * 紧凑的装饰确认卡片。
 *
 * 用法：
 *   <BannerAlert
 *     title="移除物品"
 *     confirm-text="确认"
 *     :on-confirm="remove"
 *   >
 *     <template #trigger><RoundedButton>打开确认卡片</RoundedButton></template>
 *     确定移除这件物品吗？
 *   </BannerAlert>
 *
 *   <BannerAlert v-model:open="open" title="资料已更新" hide-cancel>
 *     这次改动已经生效。
 *   </BannerAlert>
 *
 * 顶部横幅按终末地界面的比例与接缝整理；纹理用斜纹和渐变画原创占位。
 * 确认 / 取消 / 遮罩的回调都可以返回 false 否决关闭，异步期间只接受一次请求。
 * 默认聚焦取消按钮；hide-cancel 时聚焦确认按钮。
 */
import { computed, ref, watch, type ComponentPublicInstance, type CSSProperties } from "vue";
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "reka-ui";
import RoundedButton from "./RoundedButton.vue";
import { AlertCloseIcon, AlertTickIcon } from "./alertIcons";
import { useAlertActions } from "./useAlertActions";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<BannerAlertProps>(), {
  open: undefined,
  defaultOpen: false,
  dismissible: true,
  hideCancel: false,
  cancelText: "取消",
  confirmText: "确认",
  loading: false,
  showIcon: true,
  width: "30em",
  keepMounted: false,
  modal: true,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();

const { open, busy, run, setOpen } = useAlertActions(props);

const cancelButton = ref<ComponentPublicInstance | null>(null);
const confirmButton = ref<ComponentPublicInstance | null>(null);

/* 状态变化只在这里通知外部；外部改 open 不会再触发一次 setter */
watch(open, (next) => {
  emit("update:open", next);
});

function toCssSize(value: string | number | undefined) {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const panelStyle = computed<CSSProperties>(() => ({
  width: toCssSize(props.width),
  height: toCssSize(props.height),
}));

function buttonElement(instance: ComponentPublicInstance | null) {
  const el = instance?.$el;
  return el instanceof HTMLButtonElement ? el : null;
}

function handleOpenAutoFocus(event: Event) {
  const target = props.hideCancel ? confirmButton.value : cancelButton.value;
  const el = buttonElement(target);
  if (!el || el.disabled) return;
  event.preventDefault();
  el.focus({ preventScroll: true });
}

function requestDismiss() {
  if (!props.dismissible || busy.value) return;
  void run("dismiss");
}

function handleEscape() {
  if (!(props.keyboardCloseable ?? props.dismissible) || busy.value) return;
  void run("dismiss");
}

function handleOpenChange(next: boolean) {
  if (next) setOpen(true);
  else requestDismiss();
}
</script>

<template>
  <DialogRoot
    :open="open"
    :modal="modal"
    :unmount-on-hide="!keepMounted"
    @update:open="handleOpenChange"
  >
    <DialogTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" />
    </DialogTrigger>

    <DialogPortal :to="container">
      <DialogOverlay class="ef-banner-alert__backdrop" />

      <DialogContent
        v-bind="$attrs"
        class="ef-banner-alert"
        role="alertdialog"
        aria-modal="true"
        :aria-busy="busy || undefined"
        :style="panelStyle"
        @open-auto-focus="handleOpenAutoFocus"
        @pointer-down-outside.prevent="requestDismiss"
        @focus-outside.prevent="requestDismiss"
        @escape-key-down.prevent="handleEscape"
      >
        <DialogTitle class="ef-banner-alert__sr">{{ title }}</DialogTitle>
        <DialogDescription class="ef-banner-alert__sr">{{ description }}</DialogDescription>

        <div class="ef-banner-alert__banner" aria-hidden="true">
          <span />
          <span />
        </div>

        <div class="ef-banner-alert__content">
          <div class="ef-banner-alert__body"><slot /></div>
        </div>

        <div
          class="ef-banner-alert__actions"
          :data-hide-cancel="hideCancel ? '' : undefined"
        >
          <RoundedButton
            v-if="!hideCancel"
            ref="cancelButton"
            variant="default"
            :text="cancelText"
            :show-icon="showIcon"
            :disabled="busy"
            class="ef-banner-alert__button"
            @click="run('cancel')"
          >
            <template #icon><AlertCloseIcon /></template>
          </RoundedButton>

          <RoundedButton
            ref="confirmButton"
            variant="primary"
            :text="confirmText"
            :show-icon="showIcon"
            :loading="busy"
            :disabled="busy"
            class="ef-banner-alert__button"
            @click="run('confirm')"
          >
            <template #icon><AlertTickIcon /></template>
          </RoundedButton>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-banner-alert__backdrop {
  @include game-palette;

  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  background: var(--ef-game-scrim);
}

.ef-banner-alert {
  @include game-palette;

  position: fixed;
  top: 50%;
  left: 50%;
  z-index: var(--ef-z-overlay);
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  min-height: 10em;
  max-width: calc(100vw - 2em);
  /* dvh：手机上地址栏伸出时，100vh 比看得见的那块高 */
  max-height: calc(100dvh - 4em);
  padding: 1.7em 0 1rem;
  border-radius: 0.2em;
  background-color: var(--ef-game-paper-warm);
  box-shadow: 0 0 0.4em rgb(0 0 0 / 30%);
  color: var(--ef-game-ink);
  translate: -50% -50%;
  transform-origin: top;
  outline: none;
  overflow: hidden;
}

/* 官方底图的原创占位：右下角一片被椭圆遮罩收边的斜纹 */
.ef-banner-alert::before {
  position: absolute;
  right: -2em;
  bottom: -2em;
  width: 72%;
  height: 58%;
  background: repeating-linear-gradient(
    -45deg,
    rgb(42 39 40 / 0.055) 0 1px,
    transparent 1px 7px
  );
  mask-image: radial-gradient(ellipse at 100% 100%, #000 0 38%, transparent 72%);
  content: "";
  pointer-events: none;
}

.ef-banner-alert__sr {
  @include game-sr-only;
}

/* --- 顶部横幅 ----------------------------------------------------- */

.ef-banner-alert__banner {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  display: flex;
  align-items: stretch;
  width: 100%;
  height: 4.5em;
  pointer-events: none;
}

.ef-banner-alert__banner > :first-child {
  @include game-banner-left(4.5em);
}

.ef-banner-alert__banner > :last-child {
  @include game-banner-right(4.5em);
}

/* --- 正文与按钮 --------------------------------------------------- */

.ef-banner-alert__content {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  margin-inline: 1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  @include game-scrollbar;
}

.ef-banner-alert__body {
  flex: 1;
  padding-block: 1rem;
  color: var(--ef-game-ink);
}

.ef-banner-alert__actions {
  position: relative;
  z-index: 1;
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1rem 0;
}

.ef-banner-alert__actions[data-hide-cancel] {
  justify-content: center;
}

.ef-banner-alert__button {
  width: 50%;
}

/* --- 动效 --------------------------------------------------------- */

.ef-banner-alert[data-state="open"] {
  animation: ef-banner-alert-enter 150ms ease-out both;
}

.ef-banner-alert[data-state="open"] :is(
    .ef-banner-alert__content,
    .ef-banner-alert__actions
  ) {
  animation: ef-banner-alert-glitch 205ms ease-out both;
}

.ef-banner-alert[data-state="closed"] {
  animation:
    ef-banner-alert-scale-exit 150ms ease-out both,
    ef-banner-alert-opacity-exit 30ms ease-out 70ms both;
}

.ef-banner-alert[data-state="closed"] :is(
    .ef-banner-alert__content,
    .ef-banner-alert__actions
  ) {
  animation: ef-banner-alert-content-exit 150ms ease-out both;
}

@keyframes ef-banner-alert-enter {
  from {
    opacity: 0;
    transform: scaleY(0);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

@keyframes ef-banner-alert-scale-exit {
  from {
    transform: scaleY(1);
  }
  to {
    transform: scaleY(0);
  }
}

@keyframes ef-banner-alert-opacity-exit {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

/* 205ms 内有限次闪动：0 → 1 → 0 → 1，最后一次停住 */
@keyframes ef-banner-alert-glitch {
  0% {
    opacity: 0;
  }
  48% {
    opacity: 1;
  }
  82% {
    opacity: 1;
  }
  85% {
    opacity: 0;
  }
  87% {
    opacity: 0;
  }
  90% {
    opacity: 1;
  }
  92% {
    opacity: 1;
  }
  95% {
    opacity: 0;
  }
  97% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes ef-banner-alert-content-exit {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@media (min-width: 768px) {
  .ef-banner-alert {
    max-width: calc(100vw - 0.2em);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-banner-alert,
  .ef-banner-alert
    :is(.ef-banner-alert__content, .ef-banner-alert__actions) {
    animation: none;
  }
}

@media (forced-colors: active) {
  .ef-banner-alert {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
    box-shadow: none;
  }

  .ef-banner-alert::before,
  .ef-banner-alert__banner {
    display: none;
  }

  .ef-banner-alert__body {
    color: CanvasText;
  }
}
</style>
