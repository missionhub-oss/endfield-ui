<script lang="ts">
import type { AlertAction } from "./useAlertActions";

/* 公开类型：通栏确认面板的属性。 */
export type FullWidthAlertClassName = string | ((open: boolean) => string);
export type FullWidthAlertClassNames = {
  backdrop?: FullWidthAlertClassName;
  alert?: FullWidthAlertClassName;
  content?: FullWidthAlertClassName;
};

/* 初始 / 结束焦点：布尔开关、元素、选择器或返回元素的函数。 */
export type FullWidthAlertFocusTarget =
  | boolean
  | HTMLElement
  | string
  | (() => HTMLElement | null | undefined)
  | null;

export type FullWidthAlertProps = {
  /** 读屏标题；富文本用 #title 插槽。 */
  title?: string;
  /** 读屏说明；富文本用 #description 插槽。 */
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
  /** 分层样式钩子：遮罩、面板、正文。字符串或按 open 返回字符串的函数。 */
  classNames?: FullWidthAlertClassNames;
  /** 打开后的初始焦点；false 不移动焦点，true 或省略时聚焦取消（hideCancel 时聚焦确认）。 */
  initialFocus?: FullWidthAlertFocusTarget;
  /** 关闭后返回的焦点；false 不恢复，true 或省略时交给 Reka 还原到触发元素。 */
  finalFocus?: FullWidthAlertFocusTarget;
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
 *   <FullWidthAlert title="确认" :class-names="{ content: 'my-content' }">
 *     <template #title><strong>删除</strong>这条记录？</template>
 *     删除后无法恢复。
 *   </FullWidthAlert>
 *
 * 标题 / 描述可用默认插槽之外的 #title / #description 放富文本。
 * 面板固定亮色主题，插槽里的主库控件不会被暗色页面带偏。
 * 顶部三色条、镜像横幅和左下底图都是布局的一部分；底图位置用原创的等高线 +
 * 斜纹水印填上，不请求图片。底图和横幅可用 --ef-game-alert-logo、
 * --ef-game-alert-banner-left/right 换图，靠 data-ef-game-images="off" 关掉。
 * 按钮在下沿向外突出 1em，后面保留白色圆角托底。
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  useAttrs,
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
  /* 联合类型里有 boolean，Vue 会把缺省值转成 false；显式写回“走默认” */
  initialFocus: true,
  finalFocus: true,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();

const slots = useSlots();
const attrs = useAttrs();
const { open, busy, run, setOpen } = useAlertActions(props);

const dialog = ref<ComponentPublicInstance | null>(null);
const cancelButton = ref<ComponentPublicInstance | null>(null);
const confirmButton = ref<ComponentPublicInstance | null>(null);
const viewport = ref<HTMLElement>();
const scrollable = ref(false);
const scrollTop = ref(0);
const scrollHeight = ref(0);
const clientHeight = ref(0);
const hovering = ref(false);
const scrolling = ref(false);
const lastFocus = ref<HTMLElement | null>(null);

let resizeObserver: ResizeObserver | null = null;
let scrollTimer: number | undefined;
let dragPointerId: number | null = null;
let dragStartY = 0;
let dragStartScroll = 0;

const hasDescription = computed(() =>
  Boolean(props.description || slots.description),
);

/* 没有描述时清掉 Reka 自动挂的 aria-describedby，避免指向不存在的节点 */
const dialogAttrs = computed(() => ({
  ...attrs,
  ...(hasDescription.value || attrs["aria-describedby"]
    ? {}
    : { "aria-describedby": null }),
}));

watch(open, (next) => {
  emit("update:open", next);
  if (next) void nextTick(measure);
  else resetScrollMetrics();
});

/* Reka 的模态内容在 present 变 false 时会自己把焦点还给触发元素；
   finalFocus=false 要在它之前把焦点移出面板，否则会被抢先还原 */
watch(
  open,
  (next) => {
    if (next || props.finalFocus !== false) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && popupElement()?.contains(active)) {
      active.blur();
    }
  },
  { flush: "sync" },
);

function toCssSize(value: string | number | undefined) {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const panelStyle = computed<CSSProperties>(() => ({
  height: toCssSize(props.height),
}));

function className(value: FullWidthAlertClassName | undefined) {
  return typeof value === "function" ? value(open.value) : value;
}

function buttonElement(instance: ComponentPublicInstance | null) {
  const el = instance?.$el;
  return el instanceof HTMLButtonElement ? el : null;
}

function popupElement() {
  const el = dialog.value?.$el;
  return el instanceof HTMLElement ? el : null;
}

function resolveFocusTarget(
  target: FullWidthAlertFocusTarget | undefined,
  root: HTMLElement | null = popupElement(),
) {
  /* 布尔值只表达“用默认 / 不用默认”，不指向具体元素 */
  if (!target || typeof target === "boolean") return null;
  if (typeof target === "string") {
    return (
      root?.querySelector<HTMLElement>(target) ??
      document.querySelector<HTMLElement>(target)
    );
  }
  if (typeof target === "function") return target() ?? null;
  return target;
}

function handleOpenAutoFocus(event: Event) {
  /* false 明确表示不自动移动焦点 */
  if (props.initialFocus === false) {
    event.preventDefault();
    return;
  }

  /* 打开事件发给面板本身；父组件的 ref 可能还没赋值，优先用事件目标 */
  const popup =
    event.target instanceof HTMLElement ? event.target : popupElement();

  /* true 与省略同义，走下面的默认按钮 */
  if (props.initialFocus !== undefined && props.initialFocus !== true) {
    const custom = resolveFocusTarget(props.initialFocus, popup);

    if (custom) {
      event.preventDefault();
      lastFocus.value = custom;
      custom.focus({ preventScroll: true });
      return;
    }
  }

  const target = props.hideCancel ? confirmButton.value : cancelButton.value;
  const el = buttonElement(target);

  /* 按钮不可用（例如初始 loading）时把焦点放到面板本身，别落回 body */
  if (!el || el.disabled) {
    if (popup) {
      event.preventDefault();
      popup.focus({ preventScroll: true });
    }
    return;
  }

  event.preventDefault();
  el.focus({ preventScroll: true });
}

function handleCloseAutoFocus(event: Event) {
  /* false 表示不接管焦点，交给浏览器 / 页面自己决定 */
  if (props.finalFocus === false) {
    event.preventDefault();
    return;
  }

  /* true 与省略同义：让 Reka 还原到触发元素 */
  if (props.finalFocus === undefined || props.finalFocus === true) return;

  const custom = resolveFocusTarget(props.finalFocus);
  if (!custom) return;
  event.preventDefault();
  custom.focus({ preventScroll: true });
}

function handleFocusIn(event: FocusEvent) {
  const target = event.target;
  const popup = event.currentTarget;
  if (
    target instanceof HTMLElement &&
    popup instanceof HTMLElement &&
    target !== popup &&
    popup.contains(target)
  ) {
    lastFocus.value = target;
  }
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
    const style = window.getComputedStyle(node);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

/* busy 时按钮全禁用，Tab 没有可停的地方：拦下来把焦点留在面板上 */
function handleTabGuard(event: KeyboardEvent) {
  if (!open.value || !busy.value || event.key !== "Tab") return;
  const popup = event.currentTarget;
  if (
    !(popup instanceof HTMLElement) ||
    !(event.target instanceof Node) ||
    !popup.contains(event.target) ||
    hasTabbableContent(popup)
  )
    return;
  event.preventDefault();
  popup.focus({ preventScroll: true });
}

/* 焦点被禁用按钮丢掉时转回面板；busy 结束后回到上一次的落点 */
watch(busy, async (next, previous) => {
  await nextTick();
  const popup = popupElement();
  if (!open.value || !popup) return;

  const focused = document.activeElement;

  if (next) {
    const disabledInside =
      focused instanceof HTMLElement &&
      popup.contains(focused) &&
      focused.matches(":disabled");
    if (focused === document.body || disabledInside) {
      popup.focus({ preventScroll: true });
    }
    return;
  }

  if (previous && focused === popup) {
    const previousFocus = lastFocus.value;
    if (
      previousFocus &&
      popup.contains(previousFocus) &&
      !previousFocus.matches(":disabled")
    ) {
      previousFocus.focus({ preventScroll: true });
    }
  }
});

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

/* --- 正文滚动 ----------------------------------------------------- */

function resetScrollMetrics() {
  scrollable.value = false;
  scrollTop.value = 0;
  scrollHeight.value = 0;
  clientHeight.value = 0;
  hovering.value = false;
  scrolling.value = false;
  dragPointerId = null;
  if (scrollTimer !== undefined) {
    window.clearTimeout(scrollTimer);
    scrollTimer = undefined;
  }
}

/* 正文比可视区高时，滚动区才进 Tab 序列并带 region 语义 */
function measure() {
  const el = viewport.value;
  if (!el) {
    scrollable.value = false;
    return;
  }
  scrollHeight.value = el.scrollHeight;
  clientHeight.value = el.clientHeight;
  scrollTop.value = el.scrollTop;
  scrollable.value = el.scrollHeight > el.clientHeight + 1;
}

/* 用函数 ref 接管节点：弹窗每次打开都是新节点，必须重新测量和 observe */
function setViewport(node: Element | ComponentPublicInstance | null) {
  const el = node instanceof HTMLElement ? node : null;
  if ((viewport.value ?? null) === el) return;

  viewport.value = el ?? undefined;
  resizeObserver?.disconnect();
  resizeObserver = null;

  if (!el) {
    resetScrollMetrics();
    return;
  }

  measure();

  if (typeof ResizeObserver === "undefined") return;
  resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(el);
  const body = el.firstElementChild;
  if (body instanceof HTMLElement) resizeObserver.observe(body);
}

const thumbHeight = computed(() => {
  if (!scrollable.value || clientHeight.value <= 0) return 0;
  const ratio = clientHeight.value / scrollHeight.value;
  /* 16px 下限：正文再长，滑块也留出能抓住的高度 */
  return Math.min(
    clientHeight.value,
    Math.max(16, Math.round(clientHeight.value * ratio)),
  );
});

const thumbStyle = computed<CSSProperties>(() => {
  const thumb = thumbHeight.value;
  const maxOffset = Math.max(0, clientHeight.value - thumb);
  const maxScroll = Math.max(0, scrollHeight.value - clientHeight.value);
  const offset =
    maxScroll > 0 ? (scrollTop.value / maxScroll) * maxOffset : 0;
  return {
    height: `${thumb}px`,
    transform: `translateY(${offset}px)`,
  };
});

function handleScroll() {
  measure();
  scrolling.value = true;
  if (scrollTimer !== undefined) window.clearTimeout(scrollTimer);
  scrollTimer = window.setTimeout(() => {
    scrolling.value = false;
    scrollTimer = undefined;
  }, 600);
}

/* 滚动条是覆盖在正文上的兄弟节点，滚轮落在它上面时手动转给正文 */
function handleScrollbarWheel(event: WheelEvent) {
  const el = viewport.value;
  if (!el) return;
  el.scrollTop += event.deltaY;
  event.preventDefault();
}

/* hover 状态挂在整块滚动区上：鼠标在正文里也能带出滚动条 */
function handleAreaPointerEnter(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  hovering.value = true;
}

function handleAreaPointerMove(event: PointerEvent) {
  if (event.pointerType === "touch" || hovering.value) return;
  hovering.value = true;
}

function handleAreaPointerLeave() {
  hovering.value = false;
}

/* 点轨道时把滑块中心移到指针处，再按比例换算成 scrollTop */
function handleTrackPointerDown(event: PointerEvent) {
  if (event.button !== 0 || event.target !== event.currentTarget) return;
  const el = viewport.value;
  const track = event.currentTarget;
  if (!el || !(track instanceof HTMLElement)) return;

  const thumb = thumbHeight.value;
  const maxOffset = Math.max(0, el.clientHeight - thumb);
  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
  if (maxOffset <= 0 || maxScroll <= 0) return;

  const rect = track.getBoundingClientRect();
  const offset = Math.min(
    maxOffset,
    Math.max(0, event.clientY - rect.top - thumb / 2),
  );

  event.preventDefault();
  el.scrollTop = (offset / maxOffset) * maxScroll;
  measure();
}

function handleThumbPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const el = viewport.value;
  if (!el) return;
  event.preventDefault();
  dragPointerId = event.pointerId;
  dragStartY = event.clientY;
  dragStartScroll = el.scrollTop;
  const thumb = event.currentTarget;
  if (thumb instanceof HTMLElement) thumb.setPointerCapture(event.pointerId);
}

function handleThumbPointerMove(event: PointerEvent) {
  if (dragPointerId !== event.pointerId) return;
  const el = viewport.value;
  if (!el) return;

  /* capture 丢失后不会再收到 pointerup，看到没有按键就主动收尾 */
  if (event.buttons === 0) {
    endThumbDrag(event);
    return;
  }

  const maxScroll = el.scrollHeight - el.clientHeight;
  const maxOffset = el.clientHeight - thumbHeight.value;
  if (maxScroll <= 0 || maxOffset <= 0) return;

  el.scrollTop =
    dragStartScroll + ((event.clientY - dragStartY) * maxScroll) / maxOffset;
  measure();
}

function endThumbDrag(event: PointerEvent) {
  if (dragPointerId !== event.pointerId) return;
  dragPointerId = null;
  const thumb = event.currentTarget;
  if (
    thumb instanceof HTMLElement &&
    typeof thumb.hasPointerCapture === "function" &&
    thumb.hasPointerCapture(event.pointerId)
  ) {
    thumb.releasePointerCapture(event.pointerId);
  }
}

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  if (scrollTimer !== undefined) window.clearTimeout(scrollTimer);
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
      <DialogOverlay
        class="ef-full-width-alert__backdrop ef-full-width-alert-backdrop"
        :class="className(props.classNames?.backdrop)"
      />

      <div class="ef-full-width-alert__frame ef-full-width-alert-viewport">
        <DialogContent
          ref="dialog"
          v-bind="dialogAttrs"
          class="ef-full-width-alert"
          :class="className(props.classNames?.alert)"
          role="alertdialog"
          :aria-modal="modal ? 'true' : undefined"
          :aria-busy="busy || undefined"
          :style="panelStyle"
          tabindex="-1"
          data-theme="light"
          @open-auto-focus="handleOpenAutoFocus"
          @close-auto-focus="handleCloseAutoFocus"
          @focusin="handleFocusIn"
          @keydown.capture="handleTabGuard"
          @pointer-down-outside.prevent="requestDismiss"
          @focus-outside.prevent="requestDismiss"
          @escape-key-down.prevent="handleEscape"
        >
          <DialogTitle class="ef-full-width-alert__sr ef-alert-modal-sr-only">
            <slot name="title">{{ title }}</slot>
          </DialogTitle>
          <DialogDescription
            v-if="hasDescription"
            class="ef-full-width-alert__sr ef-alert-modal-sr-only"
          >
            <slot name="description">{{ description }}</slot>
          </DialogDescription>

          <div
            class="ef-full-width-alert__decoration ef-full-width-alert-decoration"
            aria-hidden="true"
          >
            <span
              class="ef-full-width-alert__logo ef-full-width-alert-logo"
            />
            <span
              class="ef-full-width-alert__color-bar ef-full-width-alert-color-bar"
            />
            <div
              class="ef-full-width-alert__banner ef-full-width-alert-banner"
            >
              <span
                class="ef-full-width-alert__banner-left ef-full-width-alert-banner-left"
              />
              <span
                class="ef-full-width-alert__banner-right ef-full-width-alert-banner-right"
              />
            </div>
          </div>

          <div
            class="ef-full-width-alert__content ef-full-width-alert-content"
            :class="className(props.classNames?.content)"
          >
            <div
              class="ef-full-width-alert__scroll-area ef-full-width-alert-scroll-area"
              @pointerenter="handleAreaPointerEnter"
              @pointermove="handleAreaPointerMove"
              @pointerleave="handleAreaPointerLeave"
            >
              <div
                :ref="setViewport"
                class="ef-full-width-alert__viewport ef-full-width-alert-viewport-content"
                :tabindex="scrollable ? 0 : -1"
                :role="scrollable ? 'region' : 'presentation'"
                :aria-label="scrollable ? '内容' : undefined"
                @scroll.passive="handleScroll"
              >
                <div
                  class="ef-full-width-alert__body ef-full-width-alert-body"
                ><slot /></div>
              </div>

              <div
                v-show="scrollable"
                class="ef-full-width-alert__scrollbar ef-full-width-alert-scrollbar"
                aria-hidden="true"
                :data-hovering="hovering ? '' : undefined"
                :data-scrolling="scrolling ? '' : undefined"
                @pointerdown="handleTrackPointerDown"
                @wheel="handleScrollbarWheel"
              >
                <span
                  class="ef-full-width-alert__thumb ef-full-width-alert-thumb"
                  :style="thumbStyle"
                  @pointerdown="handleThumbPointerDown"
                  @pointermove="handleThumbPointerMove"
                  @pointerup="endThumbDrag"
                  @pointercancel="endThumbDrag"
                />
              </div>
            </div>
          </div>

          <div
            class="ef-full-width-alert__actions ef-full-width-alert-actions"
          >
            <div
              v-if="!hideCancel"
              class="ef-full-width-alert__action ef-full-width-alert-action"
            >
              <span
                class="ef-full-width-alert__action-backing ef-full-width-alert-action-backing"
                aria-hidden="true"
              />
              <RoundedButton
                ref="cancelButton"
                variant="default"
                :text="cancelText"
                :show-icon="showIcon"
                :disabled="busy"
                class="ef-full-width-alert__button ef-full-width-alert-button"
                @click="run('cancel')"
              >
                <template #icon><AlertCloseIcon /></template>
              </RoundedButton>
            </div>

            <div
              class="ef-full-width-alert__action ef-full-width-alert-action"
            >
              <span
                class="ef-full-width-alert__action-backing ef-full-width-alert-action-backing"
                aria-hidden="true"
              />
              <RoundedButton
                ref="confirmButton"
                variant="primary"
                :text="confirmText"
                :show-icon="showIcon"
                :loading="busy"
                :disabled="busy"
                class="ef-full-width-alert__button ef-full-width-alert-button"
                @click="run('confirm')"
              >
                <template #icon><AlertTickIcon /></template>
              </RoundedButton>
            </div>
          </div>
        </DialogContent>
      </div>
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

/* 保留节点时若带 hidden，作者样式的 display 会盖掉浏览器默认值 */
.ef-full-width-alert[hidden],
.ef-full-width-alert__backdrop[hidden] {
  display: none;
}

/* 参考的全屏定位层：统一层级和居中，面板本体不再自己 fixed。
   keepMounted 关闭后这一层仍在，禁用指针事件，避免挡住页面点击。 */
.ef-full-width-alert__frame {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  pointer-events: none;
}

.ef-full-width-alert {
  @include game-palette;

  position: relative;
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
  filter: drop-shadow(0 0 0.4em rgb(0 0 0 / 30%));
  transform-origin: center right;
  outline: none;
  pointer-events: auto;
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

/* 官方标志底图的原创占位：左下角一片等高线 + 斜纹，右缘渐隐。
   --ef-game-alert-logo 可换成自己的图，位置和裁切规则与参考一致。 */
.ef-full-width-alert__logo {
  --ef-full-width-alert-logo-art:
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

  position: absolute;
  bottom: 0;
  left: -2em;
  width: 100%;
  height: calc(100% - 1em);
  background-image: var(
    --ef-game-alert-logo,
    var(--ef-full-width-alert-logo-art)
  );
  background-position: bottom left;
  background-size: contain;
  background-repeat: no-repeat;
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

/* 左段可平铺：默认画原创斜纹 + 灰面，换图时用 --ef-game-alert-banner-left */
.ef-full-width-alert__banner > :first-child {
  --ef-full-width-alert-banner-left-art:
    repeating-linear-gradient(
      -45deg,
      rgb(42 39 40 / 0.13) 0 1px,
      transparent 1px 7px
    ),
    linear-gradient(180deg, #f4f2f3 0 18%, #dddbdc 18% 82%, #c6c4c5 82%);

  display: block;
  box-sizing: border-box;
  flex: 1;
  height: 100%;
  min-width: 0;
  padding-right: 30%;
  background-color: #e8e6e7;
  background-image: var(
    --ef-game-alert-banner-left,
    var(--ef-full-width-alert-banner-left-art)
  );
  background-position: top left;
  background-size: contain;
  background-repeat: repeat-x;
}

/* 右段是带切角的端头，尺寸与参考的 353 / 228 比例一致 */
.ef-full-width-alert__banner > :last-child {
  --ef-full-width-alert-banner-right-art: linear-gradient(
    105deg,
    #d7d5d6 0 52%,
    #f0eeef 52% 66%,
    #b7b5b6 66% 100%
  );

  position: relative;
  flex-shrink: 0;
  width: calc(3em * 353 / 228);
  height: 3em;
  background-image: var(
    --ef-game-alert-banner-right,
    var(--ef-full-width-alert-banner-right-art)
  );
  background-position: center;
  background-size: contain;
  background-repeat: no-repeat;
  clip-path: polygon(16% 0, 100% 0, 100% 100%, 0 100%);
}

.ef-full-width-alert__banner > :last-child::after {
  position: absolute;
  top: 50%;
  left: 24%;
  width: 0.55em;
  height: 0.55em;
  translate: 0 -50%;
  background: var(--ef-game-signal);
  content: "";
}

/* 参考的开关：官方图片关掉时只留代码画的三色条 */
:is([data-ef-game-images="off"]) .ef-full-width-alert__logo,
.ef-full-width-alert__logo:is([data-ef-game-images="off"]),
:is([data-ef-game-images="off"]) .ef-full-width-alert__banner,
.ef-full-width-alert__banner:is([data-ef-game-images="off"]) {
  display: none;
  background: none;
}

:is([data-ef-game-images="off"]) .ef-full-width-alert__banner-left,
.ef-full-width-alert__banner-left:is([data-ef-game-images="off"]),
:is([data-ef-game-images="off"]) .ef-full-width-alert__banner-right,
.ef-full-width-alert__banner-right:is([data-ef-game-images="off"]) {
  background: none;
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

.ef-full-width-alert__scroll-area {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.ef-full-width-alert__viewport {
  flex: 1;
  min-width: 0;
  min-height: 0;
  /* 滚动条是覆盖层，不挤占正文宽度；和参考的 ScrollArea 一致 */
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }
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

/* 参考的细轨：12px 列、3px 轨、5px 白色滑块，hover / 滚动 / 聚焦时淡入 */
.ef-full-width-alert__scrollbar {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  justify-content: center;
  width: 0.75rem; /* 12px */
  opacity: 0;
  transition: opacity 300ms ease;
  touch-action: none;
}

.ef-full-width-alert__scrollbar[data-hovering],
.ef-full-width-alert__scrollbar[data-scrolling],
.ef-full-width-alert__scroll-area:focus-within
  .ef-full-width-alert__scrollbar {
  opacity: 1;
}

.ef-full-width-alert__scrollbar::before {
  position: absolute;
  inset-block: 0;
  left: 50%;
  width: 0.1875rem; /* 3px */
  border-radius: 9999px;
  background: rgb(0 0 0 / 20%);
  transform: translateX(-50%);
  content: "";
}

.ef-full-width-alert__thumb {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 1;
  width: 0.3125rem; /* 5px */
  margin-inline: auto;
  border-radius: 9999px;
  background: #fcfefe;
  box-shadow: 0 0 2px rgb(0 0 0 / 20%);
  cursor: grab;
  will-change: transform;
}

.ef-full-width-alert__thumb:active {
  cursor: grabbing;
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

/* 参考里图标填满圆片：primary 1.3em、default 1em，圆片直径不动 */
.ef-full-width-alert__button[data-variant="primary"]
  :deep(.ef-rounded-button__icon svg) {
  width: 1.3em;
  height: 1.3em;
}

.ef-full-width-alert__button[data-variant="default"]
  :deep(.ef-rounded-button__icon svg) {
  width: 1em;
  height: 1em;
}

@media (min-width: 768px) {
  .ef-full-width-alert__actions {
    width: 25em;
    gap: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-full-width-alert,
  .ef-full-width-alert__backdrop,
  .ef-full-width-alert__scrollbar {
    animation: none;
    transition: none;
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

  .ef-full-width-alert__scrollbar::before {
    border: 1px solid CanvasText;
    background: Canvas;
  }

  .ef-full-width-alert__thumb {
    background: CanvasText;
  }
}
</style>
