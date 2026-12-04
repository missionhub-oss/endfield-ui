<script lang="ts">
import type { AlertAction } from "./useAlertActions";

/* 公开类型：通栏确认面板的属性。 */
export type FullWidthAlertProps = {
  title: string;
  description?: string;
  open?: boolean;
  defaultOpen?: boolean;
  dismissible?: boolean;
  keyboardCloseable?: boolean;
  hideCancel?: boolean;
  cancelText?: string;
  confirmText?: string;
  loading?: boolean;
  showIcon?: boolean;
  /** 面板高度，数字按 px；默认 auto，超出时正文滚动。 */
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
 * 横贯视口的确认面板。
 *
 * 用法：
 *   <FullWidthAlert
 *     title="确认退出"
 *     confirm-text="退出"
 *     :on-confirm="leave"
 *   >
 *     <template #trigger><RoundedButton>打开全宽弹窗</RoundedButton></template>
 *     未保存的修改会被放弃。
 *   </FullWidthAlert>
 *
 * 顶部三色条、镜像横幅和左下底图都是布局的一部分。底图位置用原创的等高线 +
 * 斜纹水印填上，位置与遮罩范围不变，不请求图片。
 * 按钮在下沿向外突出 1em，后面保留白色圆角托底。
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
} from "vue";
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

const props = withDefaults(defineProps<FullWidthAlertProps>(), {
  open: undefined,
  defaultOpen: false,
  dismissible: true,
  hideCancel: false,
  cancelText: "取消",
  confirmText: "确认",
  loading: false,
  showIcon: true,
  height: "auto",
  keepMounted: false,
  modal: true,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();

const { open, busy, run, setOpen } = useAlertActions(props);

const cancelButton = ref<ComponentPublicInstance | null>(null);
const confirmButton = ref<ComponentPublicInstance | null>(null);
const viewport = ref<HTMLElement>();
const body = ref<HTMLElement>();
const scrollable = ref(false);

watch(open, (next) => {
  emit("update:open", next);
});

function toCssSize(value: string | number | undefined) {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const panelStyle = computed<CSSProperties>(() => ({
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

/* 正文比可视区高时，滚动区才进 Tab 序列并带 region 语义 */
function measure() {
  const el = viewport.value;
  if (!el) return;
  scrollable.value = el.scrollHeight > el.clientHeight + 1;
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  measure();
  if (typeof ResizeObserver === "undefined") return;
  resizeObserver = new ResizeObserver(measure);
  if (viewport.value) resizeObserver.observe(viewport.value);
  if (body.value) resizeObserver.observe(body.value);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
});

watch(
  () => props.height,
  () => void nextTick(measure),
  { flush: "post" },
);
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
      <DialogOverlay class="ef-full-width-alert__backdrop" />

      <DialogContent
        v-bind="$attrs"
        class="ef-full-width-alert"
        role="alertdialog"
        aria-modal="true"
        :aria-busy="busy || undefined"
        :style="panelStyle"
        @open-auto-focus="handleOpenAutoFocus"
        @pointer-down-outside.prevent="requestDismiss"
        @focus-outside.prevent="requestDismiss"
        @escape-key-down.prevent="handleEscape"
      >
        <DialogTitle class="ef-full-width-alert__sr">{{ title }}</DialogTitle>
        <DialogDescription class="ef-full-width-alert__sr">{{ description }}</DialogDescription>

        <div class="ef-full-width-alert__decoration" aria-hidden="true">
          <span class="ef-full-width-alert__logo" />
          <span class="ef-full-width-alert__color-bar" />
          <div class="ef-full-width-alert__banner">
            <span />
            <span />
          </div>
        </div>

        <div class="ef-full-width-alert__content">
          <div
            ref="viewport"
            class="ef-full-width-alert__viewport"
            :tabindex="scrollable ? 0 : undefined"
            :role="scrollable ? 'region' : undefined"
            :aria-label="scrollable ? '内容' : undefined"
          >
            <div ref="body" class="ef-full-width-alert__body"><slot /></div>
          </div>
        </div>

        <div class="ef-full-width-alert__actions">
          <div v-if="!hideCancel" class="ef-full-width-alert__action">
            <span
              class="ef-full-width-alert__action-backing"
              aria-hidden="true"
            />
            <RoundedButton
              ref="cancelButton"
              variant="default"
              :text="cancelText"
              :show-icon="showIcon"
              :disabled="busy"
              class="ef-full-width-alert__button"
              @click="run('cancel')"
            >
              <template #icon><AlertCloseIcon /></template>
            </RoundedButton>
          </div>

          <div class="ef-full-width-alert__action">
            <span
              class="ef-full-width-alert__action-backing"
              aria-hidden="true"
            />
            <RoundedButton
              ref="confirmButton"
              variant="primary"
              :text="confirmText"
              :show-icon="showIcon"
              :loading="busy"
              :disabled="busy"
              class="ef-full-width-alert__button"
              @click="run('confirm')"
            >
              <template #icon><AlertTickIcon /></template>
            </RoundedButton>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-full-width-alert__backdrop {
  @include game-palette;

  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  background: var(--ef-game-scrim-strong);
}

.ef-full-width-alert__backdrop[data-state="open"] {
  animation: ef-full-width-alert-backdrop-in 50ms ease-out both;
}

.ef-full-width-alert__backdrop[data-state="closed"] {
  animation: ef-full-width-alert-backdrop-out 50ms ease-out both;
}

.ef-full-width-alert {
  @include game-palette;

  position: fixed;
  top: 50%;
  left: 50%;
  z-index: var(--ef-z-overlay);
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 10em;
  max-height: calc(100dvh - 4em);
  padding-top: 1.7em;
  padding-bottom: 1rem;
  background: var(--ef-game-paper-warm);
  color: var(--ef-game-ink);
  font-size: 1rem;
  line-height: 1.5;
  translate: -50% -50%;
  filter: drop-shadow(0 0 0.4em rgb(0 0 0 / 30%));
  transform-origin: center right;
  outline: none;
}

.ef-full-width-alert[data-state="open"] {
  animation: ef-full-width-alert-in 100ms ease-out both;
}

.ef-full-width-alert[data-state="closed"] {
  animation: ef-full-width-alert-out 100ms ease-out both;
}

@keyframes ef-full-width-alert-in {
  from {
    opacity: 0;
    transform: scaleX(0);
  }
  to {
    opacity: 1;
    transform: scaleX(1);
  }
}

@keyframes ef-full-width-alert-out {
  from {
    opacity: 1;
    transform: scaleX(1);
  }
  to {
    opacity: 0;
    transform: scaleX(0);
  }
}

@keyframes ef-full-width-alert-backdrop-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes ef-full-width-alert-backdrop-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

.ef-full-width-alert__sr {
  @include game-sr-only;
}

/* --- 装饰 --------------------------------------------------------- */

.ef-full-width-alert__decoration {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

/* 官方标志底图的原创占位：左下角一片等高线 + 斜纹，右缘渐隐 */
.ef-full-width-alert__logo {
  position: absolute;
  bottom: 0;
  left: -2em;
  width: 100%;
  height: calc(100% - 1em);
  background:
    repeating-radial-gradient(
      ellipse at 18% 96%,
      transparent 0 8px,
      rgb(42 39 40 / 0.06) 8px 9px,
      transparent 9px 18px
    ),
    repeating-linear-gradient(
      -45deg,
      rgb(42 39 40 / 0.04) 0 1px,
      transparent 1px 10px
    );
  mask-image: linear-gradient(90deg, #000 0 42%, transparent 82%);
}

.ef-full-width-alert__color-bar {
  position: absolute;
  top: 0;
  left: 0;
  width: 15em;
  max-width: 100%;
  height: 0.2em;
  background: linear-gradient(
    to right,
    var(--ef-game-reg-lime) 0% 50%,
    var(--ef-game-reg-teal) 50% 75%,
    var(--ef-game-reg-purple) 75% 100%
  );
}

.ef-full-width-alert__banner {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  width: 40em;
  height: 3em;
  transform: scaleX(-1);
}

.ef-full-width-alert__banner > :first-child {
  @include game-banner-left(3em);
}

.ef-full-width-alert__banner > :last-child {
  @include game-banner-right(3em);
}

/* --- 正文 --------------------------------------------------------- */

.ef-full-width-alert__content {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  margin-inline: 1rem;
}

.ef-full-width-alert__viewport {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  @include game-scrollbar;
}

.ef-full-width-alert__viewport:focus-visible {
  outline: 2px solid var(--ef-game-focus);
  outline-offset: -2px;
}

.ef-full-width-alert__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding-block: 1rem;
  color: var(--ef-game-ink);
}

/* --- 按钮 --------------------------------------------------------- */

.ef-full-width-alert__actions {
  position: relative;
  z-index: 1;
  display: flex;
  box-sizing: border-box;
  flex-shrink: 0;
  width: 26em;
  max-width: calc(100% - 2em);
  gap: 2rem;
  margin-inline: auto;
  /* 按钮探出面板下沿 1em，后面的白色托底一起露出来 */
  margin-bottom: -2em;
  padding: 1rem 1rem 0;
}

.ef-full-width-alert__action {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
}

.ef-full-width-alert__action-backing {
  position: absolute;
  top: 50%;
  right: -0.24em;
  bottom: -0.24em;
  left: -0.24em;
  border-radius: 0 0 9999px 9999px;
  background: var(--ef-game-paper-warm);
  pointer-events: none;
}

.ef-full-width-alert__button {
  position: relative;
  flex: 1;
}

@media (min-width: 768px) {
  .ef-full-width-alert__actions {
    width: 25em;
    gap: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-full-width-alert,
  .ef-full-width-alert__backdrop {
    animation: none;
  }
}

@media (forced-colors: active) {
  .ef-full-width-alert {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
    filter: none;
  }

  .ef-full-width-alert__decoration {
    display: none;
  }

  .ef-full-width-alert__body,
  .ef-full-width-alert__action-backing {
    background: Canvas;
    color: CanvasText;
  }
}
</style>
