<script lang="ts">
import type { AlertAction } from "./useAlertActions";

/* 遮罩 / 面板 / 内容区的附加类名，可按 open 状态返回不同字符串。 */
export type AlertClassName = string | ((open: boolean) => string);

export type AlertClassNames = {
  backdrop?: AlertClassName;
  alert?: AlertClassName;
  content?: AlertClassName;
};

/* 初始 / 归还焦点的目标；false 表示不自动处理，true 或省略走默认。 */
export type AlertFocusTarget =
  | boolean
  | HTMLElement
  | (() => HTMLElement | null | undefined);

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
  /** 打开时先聚焦哪里；false 不自动聚焦。默认聚焦取消，hide-cancel 时聚焦确认。 */
  initialFocus?: AlertFocusTarget;
  /** 关闭后把焦点交给哪里；false 不恢复。默认交回触发元素。 */
  finalFocus?: AlertFocusTarget;
  /** 遮罩、面板和内容区的附加类名。 */
  classNames?: AlertClassNames;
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
import {
  computed,
  ref,
  useAttrs,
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
import { AlertTickIcon } from "./alertIcons";
import { useAlertActions } from "./useAlertActions";
import { usePortalScope } from "../../composables/usePortalScope";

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
  /* 联合类型里有 boolean，Vue 会把缺省值转成 false；显式写回“省略即默认” */
  keyboardCloseable: undefined,
  initialFocus: undefined,
  finalFocus: undefined,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();

const attrs = useAttrs();
/*
 * 用 getter 转发 props，让 useAlertActions 里的 value / loading / 回调
 * 始终读到最新值；onOpenChange 同时发 update:open 和外部回调。
 */
const { open, busy, run, setOpen } = useAlertActions({
  get open() {
    return props.open;
  },
  get defaultOpen() {
    return props.defaultOpen;
  },
  get loading() {
    return props.loading;
  },
  get onConfirm() {
    return props.onConfirm;
  },
  get onCancel() {
    return props.onCancel;
  },
  get onDismiss() {
    return props.onDismiss;
  },
  get onClose() {
    return props.onClose;
  },
  onOpenChange(next) {
    emit("update:open", next);
    props.onOpenChange?.(next);
  },
});
const { anchorRef: setPortalAnchor, portalRef } = usePortalScope();

const content = ref<ComponentPublicInstance | null>(null);
const contentBody = ref<HTMLElement | null>(null);
const actions = ref<HTMLElement | null>(null);
const cancelButton = ref<ComponentPublicInstance | null>(null);
const confirmButton = ref<ComponentPublicInstance | null>(null);

/* 焦点在面板内部移动时记下最后一个可恢复的节点 */
const lastFocus = ref<HTMLElement | null>(null);

function portalAnchor(node: Element | ComponentPublicInstance | null) {
  const el = node instanceof Element ? node : node?.$el;
  if (el instanceof Element) setPortalAnchor(el);
}

/* 关闭前把闪动帧的当前透明度交给退出关键帧，避免先跳回不透明。
   update:open 已由 useAlertActions 的 onOpenChange 发出，外部改 open 不再回发。 */
watch(open, (next) => {
  for (const el of [contentBody.value, actions.value]) {
    if (!el) continue;
    if (next) el.style.removeProperty("--ef-game-alert-exit-opacity");
    else
      el.style.setProperty(
        "--ef-game-alert-exit-opacity",
        getComputedStyle(el).opacity,
      );
  }
});

function toCssSize(value: string | number | undefined) {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const panelStyle = computed<CSSProperties>(() => ({
  width: toCssSize(props.width),
  height: toCssSize(props.height),
}));

/* 没有说明时清掉 Reka 自动挂的 aria-describedby，避免指向不存在的节点 */
const dialogAttrs = computed(() => ({
  ...attrs,
  ...(props.description || attrs["aria-describedby"]
    ? {}
    : { "aria-describedby": null }),
}));

function slotClass(value: AlertClassName | undefined) {
  return typeof value === "function" ? value(open.value) : value;
}

const backdropClasses = computed(() => [
  "ef-banner-alert-backdrop",
  "ef-banner-alert__backdrop",
  slotClass(props.classNames?.backdrop),
]);
const alertClasses = computed(() => [
  "ef-banner-alert",
  slotClass(props.classNames?.alert),
]);
const contentClasses = computed(() => [
  "ef-banner-alert__content",
  slotClass(props.classNames?.content),
]);

function buttonElement(instance: ComponentPublicInstance | null) {
  const el = instance?.$el;
  return el instanceof HTMLButtonElement ? el : null;
}

function popupElement() {
  const el = content.value?.$el;
  return el instanceof HTMLElement ? el : null;
}

function focusPopup(fallback?: EventTarget | null) {
  const el = fallback instanceof HTMLElement ? fallback : popupElement();
  el?.focus({ preventScroll: true });
}

/* 函数 / 元素显式指定焦点；false 和 undefined 在调用处单独处理 */
function resolveFocusTarget(target: AlertFocusTarget | undefined) {
  if (typeof target === "function") return target() ?? null;
  return target instanceof HTMLElement ? target : null;
}

function handleOpenAutoFocus(event: Event) {
  if (props.initialFocus === false) {
    event.preventDefault();
    return;
  }

  if (props.initialFocus !== undefined && props.initialFocus !== true) {
    const explicit = resolveFocusTarget(props.initialFocus);
    event.preventDefault();
    explicit?.focus({ preventScroll: true });
    return;
  }

  const target = props.hideCancel ? confirmButton.value : cancelButton.value;
  const el = buttonElement(target);
  event.preventDefault();
  if (el && !el.disabled) el.focus({ preventScroll: true });
  else focusPopup(event.currentTarget);
}

function handleCloseAutoFocus(event: Event) {
  if (props.finalFocus === false) {
    event.preventDefault();
    return;
  }
  if (props.finalFocus === undefined || props.finalFocus === true) return;

  const explicit = resolveFocusTarget(props.finalFocus);
  event.preventDefault();
  explicit?.focus({ preventScroll: true });
}

function handleFocusIn(event: FocusEvent) {
  const popup = event.currentTarget;
  const target = event.target;
  if (
    popup instanceof HTMLElement &&
    target instanceof HTMLElement &&
    target !== popup &&
    popup.contains(target)
  )
    lastFocus.value = target;
}

function hasTabbableContent(popup: HTMLElement) {
  const candidates = popup.querySelectorAll<HTMLElement>(
    'a[href],button,input:not([type="hidden"]),select,textarea,[tabindex],[contenteditable="true"]',
  );
  return Array.from(candidates).some((node) => {
    if (
      node.matches(":disabled") ||
      (node.hasAttribute("tabindex") && node.tabIndex < 0) ||
      node.closest('[hidden],[inert],[aria-hidden="true"]')
    )
      return false;
    const style = getComputedStyle(node);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

/* busy 时按钮被禁用，焦点会掉到 body；把它收回面板，结束时再还回原按钮 */
watch(
  [busy, open],
  ([isBusy, isOpen], [, wasBusy]) => {
    if (!isOpen) return;
    const popup = popupElement();
    if (!popup) return;
    const active = document.activeElement;

    if (isBusy) {
      if (
        active === document.body ||
        (active instanceof HTMLElement &&
          popup.contains(active) &&
          active.matches(":disabled"))
      )
        popup.focus({ preventScroll: true });
      return;
    }

    if (wasBusy && active === popup) {
      const previous = lastFocus.value;
      if (
        previous &&
        popup.contains(previous) &&
        !previous.matches(":disabled")
      )
        previous.focus({ preventScroll: true });
    }
  },
  { flush: "post" },
);

/* 忙碌且没有可 Tab 的控件时，Tab / Shift+Tab 都停在面板上 */
function handleKeyDown(event: KeyboardEvent) {
  const popup = event.currentTarget;
  if (
    !open.value ||
    !busy.value ||
    event.key !== "Tab" ||
    !(popup instanceof HTMLElement) ||
    !(event.target instanceof Node) ||
    !popup.contains(event.target) ||
    hasTabbableContent(popup)
  )
    return;

  event.preventDefault();
  popup.focus({ preventScroll: true });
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
    <DialogTrigger v-if="$slots.trigger" as-child :ref="portalAnchor">
      <slot name="trigger" />
    </DialogTrigger>

    <DialogPortal :to="container">
      <DialogOverlay :class="backdropClasses" />

      <div ref="portalRef" class="ef-banner-alert__viewport">
        <DialogContent
          ref="content"
          v-bind="dialogAttrs"
          :class="alertClasses"
          role="alertdialog"
          :aria-modal="modal ? 'true' : undefined"
          :aria-busy="busy || undefined"
          tabindex="-1"
          data-theme="light"
          :style="panelStyle"
          @open-auto-focus="handleOpenAutoFocus"
          @close-auto-focus="handleCloseAutoFocus"
          @focusin="handleFocusIn"
          @keydown.capture="handleKeyDown"
          @pointer-down-outside.prevent="requestDismiss"
          @focus-outside.prevent="requestDismiss"
          @escape-key-down.prevent="handleEscape"
        >
          <DialogTitle class="ef-banner-alert__sr">{{ title }}</DialogTitle>
          <DialogDescription v-if="description" class="ef-banner-alert__sr">
            {{ description }}
          </DialogDescription>

          <div class="ef-banner-alert__banner" aria-hidden="true">
            <span />
            <span />
          </div>

          <div ref="contentBody" :class="contentClasses">
            <div class="ef-banner-alert__body"><slot /></div>
          </div>

          <div
            ref="actions"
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
              <template #icon>
                <!-- 参考用 1024 视图的填充叉形，不是两条描边 -->
                <svg
                  viewBox="0 0 1024 1024"
                  width="1em"
                  height="1em"
                  fill="currentColor"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d="M195.2 195.2a64 64 0 0 1 90.496 0L512 421.504 738.304 195.2a64 64 0 0 1 90.496 90.496L602.496 512 828.8 738.304a64 64 0 0 1-90.496 90.496L512 602.496 285.696 828.8a64 64 0 0 1-90.496-90.496L421.504 512 195.2 285.696a64 64 0 0 1 0-90.496z"
                  />
                </svg>
              </template>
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
      </div>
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

.ef-banner-alert__viewport {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  /* 空视图层常驻 DOM，不能挡住页面；面板自己重新接收指针 */
  pointer-events: none;
}

.ef-banner-alert {
  @include game-palette;

  position: relative;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  min-height: 10em;
  max-width: calc(100vw - 2em);
  /* dvh：手机上地址栏伸出时，100vh 比看得见的那块高 */
  max-height: calc(100dvh - 4em);
  margin: 1em;
  padding: 1.7em 0 1rem;
  border-radius: 0.2em;
  background-color: var(--ef-game-paper-warm);
  box-shadow: 0 0 0.4em rgb(0 0 0 / 30%);
  color: var(--ef-game-ink);
  transform-origin: top;
  outline: none;
  pointer-events: auto;
  /* 负 z-index 的装饰层要留在自己的底色之上 */
  isolation: isolate;
}

/* 官方底图的原创占位：右下角一片被椭圆遮罩收边的斜纹 */
.ef-banner-alert::before {
  position: absolute;
  inset: 0;
  z-index: -2;
  border-radius: inherit;
  background: repeating-linear-gradient(
    -45deg,
    rgb(42 39 40 / 0.055) 0 1px,
    transparent 1px 7px
  );
  mask-image: radial-gradient(ellipse at 100% 100%, #000 0 38%, transparent 72%);
  content: "";
  pointer-events: none;
}

/* 自定义底图盖在代码占位上；变量为空时这一层不画东西 */
.ef-banner-alert::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: var(--ef-game-alert-background) bottom right / 90% auto no-repeat;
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
  border-radius: 0.2em 0.2em 0 0;
  overflow: hidden;
  pointer-events: none;
}

.ef-banner-alert__banner > :first-child {
  @include game-banner-left(4.5em);

  position: relative;
}

.ef-banner-alert__banner > :last-child {
  @include game-banner-right(4.5em);
}

/* 自定义横幅图盖在代码占位上；变量为空时这一层不画东西 */
.ef-banner-alert__banner > :first-child::before,
.ef-banner-alert__banner > :last-child::before {
  position: absolute;
  inset: 0;
  content: "";
  pointer-events: none;
}

.ef-banner-alert__banner > :first-child::before {
  background: var(--ef-game-alert-banner-left) top left / contain repeat-x;
}

.ef-banner-alert__banner > :last-child::before {
  background: var(--ef-game-alert-banner-right) top right / 100% 100% no-repeat;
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

.ef-banner-alert .ef-banner-alert__button {
  width: 50%;
  /* 参考按钮允许在 50% 行宽里各缩 8px，避免两个按钮加 gap 溢出行宽 */
  flex-shrink: 1;
  min-width: 0;
}

/* 图标片里的图形按参考重设：主按钮 1.3em，次按钮 1em */
.ef-banner-alert .ef-banner-alert__button :deep(svg) {
  width: 1.3em;
  height: 1.3em;
}

.ef-banner-alert
  .ef-banner-alert__button[data-variant="default"]
  :deep(svg) {
  width: 1em;
  height: 1em;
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
    /* 闪动中途关闭时从当前帧接着淡出，不再跳回不透明 */
    opacity: var(--ef-game-alert-exit-opacity, 1);
  }
  to {
    opacity: 0;
  }
}

@media (min-width: 768px) {
  .ef-banner-alert {
    max-width: calc(100vw - 0.2em);
    margin: 0.5em;
  }
}

/* 关掉官方图片：底图和横幅都不画，剩一张白卡片 */
:global([data-ef-game-images="off"] .ef-banner-alert),
.ef-banner-alert[data-ef-game-images="off"] {
  background-image: none;
}

:global([data-ef-game-images="off"] .ef-banner-alert::before),
:global([data-ef-game-images="off"] .ef-banner-alert::after),
:global([data-ef-game-images="off"] .ef-banner-alert__banner),
.ef-banner-alert[data-ef-game-images="off"]::before,
.ef-banner-alert[data-ef-game-images="off"]::after,
.ef-banner-alert[data-ef-game-images="off"] .ef-banner-alert__banner {
  display: none;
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
  .ef-banner-alert::after,
  .ef-banner-alert__banner {
    display: none;
  }

  .ef-banner-alert__body {
    color: CanvasText;
  }
}
</style>
