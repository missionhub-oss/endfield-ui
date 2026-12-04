<script lang="ts">
/* 公开类型：关闭请求可以否决，也可以返回 Promise。 */
export type AnimatedDialogCloseGuard = () =>
  | boolean
  | void
  | PromiseLike<boolean | void>;

/** 打开 / 关闭时的焦点目标：false 不抢焦点，true 或省略走默认。 */
export type AnimatedDialogFocusTarget =
  | boolean
  | HTMLElement
  | (() => HTMLElement | null | undefined);

export type AnimatedDialogClassName = string | ((open: boolean) => string);

export type AnimatedDialogClassNames = {
  /** 遮罩层。 */
  backdrop?: AnimatedDialogClassName;
  /** 面板本身。 */
  alert?: AnimatedDialogClassName;
  /** 正文外框，包含白色斜纹区与底部三色条。 */
  contentContainer?: AnimatedDialogClassName;
  /** 顶部装饰条与标题带。 */
  header?: AnimatedDialogClassName;
  /** 标题文字。 */
  title?: AnimatedDialogClassName;
  /** 底部装饰条。 */
  footer?: AnimatedDialogClassName;
  /** 右上角关闭按钮。 */
  close?: AnimatedDialogClassName;
};

export type AnimatedDialogProps = {
  /** 必填的可访问标题，同时显示在深灰标题带里。 */
  title: string;
  /** 读屏说明；不显示在画面上。 */
  description?: string;
  /** 面板宽度，数字按 px。 */
  width?: string | number;
  /** 面板高度，数字按 px。 */
  height?: string | number;
  open?: boolean;
  defaultOpen?: boolean;
  /** 点遮罩是否请求关闭，默认允许。 */
  dismissible?: boolean;
  /** Esc 是否请求关闭；不传时跟随 dismissible。 */
  keyboardCloseable?: boolean;
  /** 右上角关闭按钮的读屏名称。 */
  closeLabel?: string;
  /** 关闭后保留正文，再次打开时输入还在。 */
  keepMounted?: boolean;
  modal?: boolean;
  /** 弹层挂到哪个元素下，默认 body。 */
  container?: string | HTMLElement;
  /** 打开时焦点去哪：false 不抢焦点，元素或返回元素的函数指定目标，省略时聚焦正文第一个控件。 */
  initialFocus?: AnimatedDialogFocusTarget;
  /** 关闭后焦点去哪：false 留在原处，元素或返回元素的函数指定目标，省略时回到触发元素。 */
  finalFocus?: AnimatedDialogFocusTarget;
  /** 分槽类名：每项收字符串或 (open) => string。 */
  classNames?: AnimatedDialogClassNames;
  onOpenChange?: (open: boolean) => void;
  /** 所有关闭请求都会先跑它；返回 false 或抛错时保持打开。 */
  onClose?: AnimatedDialogCloseGuard;
  /** 遮罩 / Esc 先跑它，再跑 onClose。 */
  onDismiss?: AnimatedDialogCloseGuard;
};
</script>

<script setup lang="ts">
/*
 * 游戏里的分阶段动画弹窗。
 *
 * 用法：
 *   <AnimatedDialog title="设置" width="640px">
 *     <template #trigger><RoundedButton>打开设置</RoundedButton></template>
 *     <template #icon><Crosshair /></template>
 *     弹窗正文
 *   </AnimatedDialog>
 *
 *   <AnimatedDialog v-model:open="open" title="物品详情">
 *     <template #default="{ close }">
 *       <button type="button" @click="close">知道了</button>
 *     </template>
 *   </AnimatedDialog>
 *
 *   嵌在页面的一块区域里展示：
 *   <div ref="stage" style="contain: layout; height: 320px">
 *     <AnimatedDialog
 *       v-model:open="open"
 *       :container="stage"
 *       :modal="false"
 *       :initial-focus="false"
 *       :final-focus="false"
 *       title="设置"
 *     />
 *   </div>
 *
 * 槽位：
 *   #trigger      触发元素，单个根节点
 *   #icon         标题左侧图标区的图形
 *   #title        标题文字，优先于 title 属性
 *   #description  读屏说明，优先于 description 属性
 *   #default      正文；插槽参数 { close } 走与关闭按钮相同的否决流程
 *
 * 焦点落点、Esc、遮罩与挂载由 reka-ui Dialog 负责；打开和关闭的焦点
 * 按 initialFocus / finalFocus 覆盖。
 * 装饰条和正文里的 data-theme="light" 让放进去的主库控件按亮色取值；
 * 本组控件不读主题，仍是固定游戏灰。
 */
import {
  computed,
  onBeforeUnmount,
  ref,
  useSlots,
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
import { useControllableState } from "../../composables/useControllableState";
import { usePortalScope } from "../../composables/usePortalScope";
import { firstFocusableIn } from "../overlay/overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AnimatedDialogProps>(), {
  open: undefined,
  defaultOpen: false,
  dismissible: true,
  closeLabel: "关闭",
  keepMounted: false,
  modal: true,
  /* 联合类型里有 boolean，Vue 会把缺省值转成 false；显式写回“走默认” */
  initialFocus: true,
  finalFocus: true,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();

const [open, setOpen] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => {
    emit("update:open", next);
    props.onOpenChange?.(next);
  },
});

const slots = useSlots();
const hasDescription = computed(
  () => !!props.description || !!slots.description,
);

/* 浮层传送走后仍能继承触发处的局部主题与 data-choice */
const { anchorRef: setPortalAnchor, portalRef: inheritPortalScope } =
  usePortalScope();

function portalAnchor(node: Element | ComponentPublicInstance | null) {
  const el = node instanceof Element ? node : node?.$el;
  if (el instanceof Element) setPortalAnchor(el);
}

/* 模板 ref 可能收到元素或组件实例，统一收窄后交给传送门外壳 */
function portalContainer(node: Element | ComponentPublicInstance | null) {
  const el = node instanceof Element ? node : node?.$el;
  portalRef(el instanceof HTMLElement ? el : null);
}

/* :ref 也可能收到组件实例，先解包 $el 再交给主题继承 */
function portalRef(node: Element | ComponentPublicInstance | null) {
  const el = node instanceof Element ? node : node?.$el;
  if (el instanceof HTMLElement) inheritPortalScope(el);
}

/* 没有说明时不留下空的 aria-describedby 目标 */
const contentAttrs = computed(
  (): Record<string, string | null> =>
    hasDescription.value ? {} : { "aria-describedby": null },
);

const pending = ref(false);
const body = ref<HTMLElement>();
const content = ref<ComponentPublicInstance | null>(null);

let mounted = true;
let locked = false;
let session = 0;

watch(open, () => {
  session += 1;
  locked = false;
  pending.value = false;
});

onBeforeUnmount(() => {
  mounted = false;
  locked = false;
  session += 1;
});

function toCssSize(value: string | number | undefined) {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const panelStyle = computed<CSSProperties>(() => ({
  width: toCssSize(props.width),
  height: toCssSize(props.height),
}));

function slotClass(value: AnimatedDialogClassName | undefined) {
  return typeof value === "function" ? value(open.value) : value;
}

const slotClasses = computed(() => ({
  backdrop: slotClass(props.classNames?.backdrop),
  alert: slotClass(props.classNames?.alert),
  contentContainer: slotClass(props.classNames?.contentContainer),
  header: slotClass(props.classNames?.header),
  title: slotClass(props.classNames?.title),
  footer: slotClass(props.classNames?.footer),
  close: slotClass(props.classNames?.close),
}));

async function requestClose(dismiss: boolean) {
  if (!mounted || !open.value || locked) return;
  locked = true;
  pending.value = true;
  const mySession = session;
  const active = () => mounted && open.value && session === mySession;

  try {
    if (dismiss) {
      const result = await props.onDismiss?.();
      if (result === false || !active()) return;
    }
    const result = await props.onClose?.();
    if (result !== false && active()) setOpen(false);
  } catch {
    /* 拒绝与抛错同义：保持当前弹窗 */
  } finally {
    if (active()) {
      locked = false;
      pending.value = false;
    }
  }
}

function close() {
  void requestClose(false);
}

/* 遮罩、Esc、焦点离开都先被拦下，再走统一的否决流程 */
function handleDismiss() {
  if (!props.dismissible) return;
  void requestClose(true);
}

function handleEscape() {
  if (!(props.keyboardCloseable ?? props.dismissible)) return;
  void requestClose(true);
}

function handleOpenChange(next: boolean) {
  if (next) setOpen(true);
  else void requestClose(false);
}

function focusTarget(target: AnimatedDialogFocusTarget | undefined) {
  if (typeof target === "function") return target();
  return typeof HTMLElement !== "undefined" && target instanceof HTMLElement
    ? target
    : null;
}

function contentElement() {
  const el = content.value?.$el;
  return el instanceof HTMLElement ? el : null;
}

/*
 * 打开时默认聚焦正文里的第一个控件；正文没有控件就落到弹窗本身，
 * initialFocus={false} 则保持页面原焦点，不把嵌入在页面里的弹窗拉过来。
 */
function handleOpenAutoFocus(event: Event) {
  if (props.initialFocus === false) {
    event.preventDefault();
    return;
  }

  if (props.initialFocus !== undefined && props.initialFocus !== true) {
    const target = focusTarget(props.initialFocus);
    if (target) {
      event.preventDefault();
      target.focus({ preventScroll: true });
    }
    return;
  }

  event.preventDefault();
  const first = firstFocusableIn(body.value);
  (first ?? contentElement())?.focus({ preventScroll: true });
}

/* finalFocus={false} 保留原焦点；给元素或函数时覆盖默认的“回到触发处”。 */
function handleCloseAutoFocus(event: Event) {
  if (props.finalFocus === false) {
    event.preventDefault();
    return;
  }

  if (props.finalFocus === undefined || props.finalFocus === true) return;
  const target = focusTarget(props.finalFocus);
  if (!target) return;
  event.preventDefault();
  target.focus({ preventScroll: true });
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
      <DialogOverlay
        :class="['ef-animated-dialog__backdrop', slotClasses.backdrop]"
      />

      <div :ref="portalContainer" class="ef-animated-dialog__viewport">
        <DialogContent
          ref="content"
          v-bind="{ ...contentAttrs, ...$attrs }"
          :class="['ef-animated-dialog', slotClasses.alert]"
          role="dialog"
          tabindex="-1"
          :aria-modal="modal ? 'true' : undefined"
          :aria-busy="pending || undefined"
          :style="panelStyle"
          @open-auto-focus="handleOpenAutoFocus"
          @close-auto-focus="handleCloseAutoFocus"
          @pointer-down-outside.prevent="handleDismiss"
          @focus-outside.prevent="handleDismiss"
          @escape-key-down.prevent="handleEscape"
        >
          <header :class="['ef-animated-dialog__header', slotClasses.header]">
            <div class="ef-animated-dialog__top-strip" aria-hidden="true">
              <span class="ef-animated-dialog__yellow-block" />
              <span class="ef-animated-dialog__top-deco">
                <svg viewBox="0 0 120 10">
                  <polygon points="0,2 7,2 3.5,8" fill="currentColor" />
                  <text x="7" y="7" font-size="7" font-style="italic">//</text>
                  <text x="16" y="7" font-size="7">ENDFIELD</text>
                </svg>
                <svg viewBox="0 0 10 10" class="ef-animated-dialog__plus">
                  <rect
                    x="0.5"
                    y="0.5"
                    width="9"
                    height="9"
                    fill="none"
                    stroke="currentColor"
                  />
                  <path d="M5 2.5v5M2.5 5h5" stroke="currentColor" />
                </svg>
              </span>
            </div>

            <div class="ef-animated-dialog__title-band">
              <div class="ef-animated-dialog__icon-slot" aria-hidden="true">
                <span class="ef-animated-dialog__icon"><slot name="icon" /></span>
              </div>
              <DialogTitle
                :class="['ef-animated-dialog__title', slotClasses.title]"
              >
                <span><slot name="title">{{ title }}</slot></span>
              </DialogTitle>
              <span class="ef-animated-dialog__title-deco" aria-hidden="true">
                ENDFIELD
              </span>
            </div>

            <div class="ef-animated-dialog__close-motion">
              <button
                type="button"
                :class="['ef-animated-dialog__close', slotClasses.close]"
                :aria-label="closeLabel"
                :aria-disabled="pending || undefined"
                @click="close"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 205 205"
                  fill="currentColor"
                  fill-rule="evenodd"
                >
                  <path d="M0 25L25 0L205 180L180 205ZM25 205L0 180L180 0L205 25Z" />
                </svg>
              </button>
            </div>

            <div class="ef-animated-dialog__separator" aria-hidden="true" />
          </header>

          <div
            :class="[
              'ef-animated-dialog__content',
              slotClasses.contentContainer,
            ]"
            data-theme="light"
          >
            <div ref="body" class="ef-animated-dialog__body">
              <DialogDescription
                v-if="hasDescription"
                class="ef-animated-dialog__description"
              >
                <slot name="description">{{ description }}</slot>
              </DialogDescription>
              <slot :close="close" />
            </div>
            <span class="ef-animated-dialog__registration" aria-hidden="true" />
          </div>

          <footer
            :class="['ef-animated-dialog__footer', slotClasses.footer]"
            aria-hidden="true"
          >
            <span class="ef-animated-dialog__footer-square" />
            <span class="ef-animated-dialog__footer-outline" />
            <span class="ef-animated-dialog__footer-hatch" />
          </footer>
        </DialogContent>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-animated-dialog__backdrop {
  @include game-palette;

  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  background: var(--ef-game-scrim);
}

/*
 * 面板不自己定位，由这层铺满容器的 viewport 居中。挂进带 contain: layout
 * 的舞台时，fixed 的包含块就是舞台，窄屏或舞台里都会自动收窄。
 */
.ef-animated-dialog__viewport {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  pointer-events: none;
}

.ef-animated-dialog {
  @include game-palette;

  position: relative;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  width: 48rem;
  max-width: 100%;
  max-height: 100%;
  min-width: 0;
  min-height: 0;
  outline: none;
  color: var(--ef-game-ink-strong);
  font-family: var(--ef-font-sans);
  isolation: isolate;
  pointer-events: auto;
}

.ef-animated-dialog[hidden],
.ef-animated-dialog__viewport[hidden],
.ef-animated-dialog__backdrop[hidden] {
  display: none;
}

.ef-animated-dialog__header {
  position: relative;
  flex-shrink: 0;
}

/* --- 顶部装饰条 --------------------------------------------------- */

.ef-animated-dialog__top-strip {
  display: flex;
  align-items: stretch;
  width: 21.75rem;
  max-width: 100%;
  height: 0.9375rem;
  transform-origin: left;
}

.ef-animated-dialog__yellow-block {
  flex: 0 0 3.1875rem;
  background: var(--ef-game-signal);
}

.ef-animated-dialog__top-deco {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding-inline: 0.25rem;
  background: var(--ef-game-grey);
  color: var(--ef-game-dark-raised);
}

.ef-animated-dialog__top-deco > svg {
  width: auto;
  height: 0.625rem;
  fill: currentColor;
  font-family: var(--ef-font-latin);
  font-weight: 700;
}

.ef-animated-dialog__top-deco > .ef-animated-dialog__plus {
  flex-shrink: 0;
  width: 0.625rem;
  height: 0.625rem;
  fill: none;
}

/* --- 标题带 ------------------------------------------------------- */

.ef-animated-dialog__title-band {
  position: relative;
  display: flex;
  gap: 1.5rem;
  height: 3.9375rem;
  overflow: hidden;
  background: var(--ef-game-dark-raised);
}

.ef-animated-dialog__icon-slot {
  display: flex;
  flex: 0 0 4.9375rem;
  align-items: center;
  justify-content: center;
  background: var(--ef-game-dark-soft);
  color: #d3d3d3;
  font-size: 1.5rem;
}

.ef-animated-dialog__icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.ef-animated-dialog__title {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  margin: 0;
  padding-right: 2.5rem;
  overflow: hidden;
  color: #fff;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1;
}

.ef-animated-dialog__title > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-animated-dialog__title-deco {
  position: absolute;
  top: 50%;
  right: 0;
  color: rgb(255 255 255 / 5%);
  font-family: var(--ef-font-latin);
  font-size: 9rem;
  font-weight: 700;
  letter-spacing: -0.875rem;
  transform: translateY(-50%);
  pointer-events: none;
}

/* --- 关闭按钮 ----------------------------------------------------- */

.ef-animated-dialog__close-motion {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 2;
}

.ef-animated-dialog__close {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: 0;
  background: var(--ef-game-signal);
  color: var(--ef-game-dark-raised);
  cursor: pointer;
}

.ef-animated-dialog__close > svg {
  width: 1.5rem;
  height: 1.5rem;
}

.ef-animated-dialog__close:hover {
  background: var(--ef-game-yellow-hover);
}

.ef-animated-dialog__close:active {
  background: var(--ef-game-yellow-press);
}

.ef-animated-dialog__close[aria-disabled="true"] {
  cursor: progress;
}

/*
 * 两圈焦点环：里圈墨色贴着黄钮，外圈白色；按钮探出面板右上角，
 * 深灰标题带和浅色遮罩都能看见至少一圈。
 */
.ef-animated-dialog__close:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
  box-shadow: 0 0 0 3px var(--ef-game-focus);
}

/* --- 黄色分隔条 --------------------------------------------------- */

.ef-animated-dialog__separator {
  position: relative;
  z-index: 1;
  height: 0.375rem;
  transform-origin: left;
  background: linear-gradient(
    90deg,
    var(--ef-game-signal-deep) 50%,
    #d3d3d3 50%
  );
  filter: drop-shadow(0 0 3px rgb(0 0 0 / 50%));
}

.ef-animated-dialog__separator::after {
  position: absolute;
  bottom: -0.5rem;
  left: 3.25rem;
  display: block;
  box-sizing: content-box;
  border-top: 0.75rem solid var(--ef-game-signal-deep);
  border-inline: 0.75rem solid transparent;
  content: "";
}

/* --- 正文 --------------------------------------------------------- */

.ef-animated-dialog__content {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background-color: #fff;
  background-image: repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 2px,
    #ccc2 2px,
    #ccc2 3px
  );
}

.ef-animated-dialog__body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ef-animated-dialog__description {
  margin: 1.5rem 1.5rem 1rem;
  color: var(--ef-game-ink-dim);
}

.ef-animated-dialog__registration {
  position: absolute;
  right: 1.275rem;
  bottom: 0;
  width: min(15rem, calc(100% - 2.55rem));
  height: 0.25rem;
  transform-origin: right;
  background: linear-gradient(
    90deg,
    var(--ef-game-reg-green) 42.5%,
    var(--ef-game-signal) 42.5%,
    var(--ef-game-signal) 79.2%,
    var(--ef-game-reg-magenta) 79.2%
  );
}

/* --- 页脚 --------------------------------------------------------- */

.ef-animated-dialog__footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: 0.9375rem;
  margin-right: 2.25rem;
  padding-inline: 1rem;
  transform-origin: left;
  background: var(--ef-game-grey-dim);
}

.ef-animated-dialog__footer-square {
  width: 0.5rem;
  height: 0.5rem;
  background: var(--ef-game-grey-deep);
}

.ef-animated-dialog__footer-outline {
  width: 0.5rem;
  height: 0.5rem;
  margin-left: 0.125rem;
  border: 1px solid var(--ef-game-grey-deep);
  mask-image: linear-gradient(
    #fff 2px,
    transparent 2px,
    transparent 6px,
    #fff 6px
  );
}

.ef-animated-dialog__footer-hatch {
  width: 3rem;
  height: 0.5rem;
  margin-left: 0.25rem;
  background: repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 1px,
    var(--ef-game-grey-deep) 1px,
    var(--ef-game-grey-deep) 2px
  );
}

/* --- 分段入场 / 退场 ---------------------------------------------- */

.ef-animated-dialog[data-state="open"] {
  animation: ef-animated-dialog-enter 150ms ease-out both;
}

.ef-animated-dialog[data-state="open"] .ef-animated-dialog__top-strip {
  animation: ef-animated-dialog-strip-enter 120ms ease-out both;
}

.ef-animated-dialog[data-state="open"] .ef-animated-dialog__footer {
  animation: ef-animated-dialog-strip-enter 120ms ease-out 50ms both;
}

.ef-animated-dialog[data-state="open"] .ef-animated-dialog__icon {
  animation: ef-animated-dialog-scale-enter 200ms
    cubic-bezier(0.33, 1.53, 0.69, 0.99) 100ms both;
}

.ef-animated-dialog[data-state="open"] .ef-animated-dialog__close-motion {
  animation: ef-animated-dialog-scale-enter 200ms
    cubic-bezier(0.33, 1.53, 0.69, 0.99) 200ms both;
}

.ef-animated-dialog[data-state="open"] .ef-animated-dialog__registration {
  animation: ef-animated-dialog-strip-enter 150ms ease-out 100ms both;
}

.ef-animated-dialog[data-state="open"] .ef-animated-dialog__separator {
  animation: ef-animated-dialog-strip-enter 120ms ease-out 200ms both;
}

.ef-animated-dialog[data-state="closed"] {
  animation: ef-animated-dialog-exit 100ms ease-out 200ms both;
}

.ef-animated-dialog[data-state="closed"] .ef-animated-dialog__top-strip {
  animation: ef-animated-dialog-strip-exit 100ms ease-in 150ms both;
}

.ef-animated-dialog[data-state="closed"] .ef-animated-dialog__footer {
  animation: ef-animated-dialog-strip-exit 100ms ease-in 50ms both;
}

.ef-animated-dialog[data-state="closed"] .ef-animated-dialog__icon {
  animation: ef-animated-dialog-scale-exit 100ms ease-in both;
}

.ef-animated-dialog[data-state="closed"] .ef-animated-dialog__close-motion {
  animation: ef-animated-dialog-scale-exit 150ms ease-in both;
}

.ef-animated-dialog[data-state="closed"] .ef-animated-dialog__registration {
  animation: ef-animated-dialog-strip-exit 80ms ease-in both;
}

.ef-animated-dialog[data-state="closed"] .ef-animated-dialog__separator {
  animation: ef-animated-dialog-strip-exit 100ms ease-in 100ms both;
}

@keyframes ef-animated-dialog-enter {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes ef-animated-dialog-exit {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.9);
  }
}

@keyframes ef-animated-dialog-strip-enter {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@keyframes ef-animated-dialog-strip-exit {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

@keyframes ef-animated-dialog-scale-enter {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}

@keyframes ef-animated-dialog-scale-exit {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-animated-dialog,
  .ef-animated-dialog
    :is(
      .ef-animated-dialog__top-strip,
      .ef-animated-dialog__footer,
      .ef-animated-dialog__icon,
      .ef-animated-dialog__close-motion,
      .ef-animated-dialog__registration,
      .ef-animated-dialog__separator
    ) {
    animation: none;
  }
}

/* 高对比模式：底色都被系统换掉，靠一圈线和标题带边框分开面板与页面 */
@media (forced-colors: active) {
  .ef-animated-dialog {
    border: 1px solid CanvasText;
    background: Canvas;
  }

  .ef-animated-dialog__top-strip,
  .ef-animated-dialog__title-deco,
  .ef-animated-dialog__separator,
  .ef-animated-dialog__registration,
  .ef-animated-dialog__footer {
    display: none;
  }

  .ef-animated-dialog__content {
    background: Canvas;
    color: CanvasText;
  }

  .ef-animated-dialog__title-band {
    border: 1px solid CanvasText;
    background: Canvas;
  }

  .ef-animated-dialog__title {
    color: CanvasText;
  }

  .ef-animated-dialog__close {
    border: 1px solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }
}
</style>
