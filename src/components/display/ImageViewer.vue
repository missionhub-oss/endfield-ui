<script lang="ts">
import type { Component, InjectionKey, Ref, Slot } from "vue";

export type ImageViewerRatio = "16/9" | "4/3" | "1/1" | "3/4";

/** 缩略图向大图层登记的一张：标题、说明、内容和自己的按钮。 */
export type ImageViewerItemHandle = {
  title?: string | number;
  description?: string | number;
  titleSlot?: Slot;
  descriptionSlot?: Slot;
  render: Component;
  thumbEl: HTMLButtonElement | null;
};

export type ImageViewerContext = {
  items: Ref<ImageViewerItemHandle[]>;
  viewLabel: Readonly<Ref<string>>;
  ratio: Readonly<Ref<ImageViewerRatio>>;
  /** 本帧默认插槽里的张数；SSR / 无 JS 首屏还没登记完时用它报“共 N 张”。 */
  renderedCount: () => number;
  open: (position: number) => void;
  register: (item: ImageViewerItemHandle) => () => void;
};

export const imageViewerKey: InjectionKey<ImageViewerContext> =
  Symbol("ef-image-viewer");
</script>

<script setup lang="ts">
/*
 * 图片查看：一组缩略图，点一张放大到整屏看，前后翻。
 *
 * 用法：
 *   <ImageViewer aria-label="现场照片">
 *     <ImageViewerItem title="三号管廊入口" description="北段复测当天拍的。"
 *       :src="photo" />
 *     <ImageViewerItem title="信标 B-12" :src="beacon" />
 *   </ImageViewer>
 *
 *   <ImageViewer v-model:open="open" v-model:index="index" aria-label="现场照片" loop>
 *     …
 *   </ImageViewer>
 *
 * 大图层在亮暗两个主题下都是深色；方向键、Home、End 翻页，Esc 关闭。
 * 关闭后焦点回到当前这一张的缩略图，不是当初点的那一张。
 */
import {
  computed,
  Fragment,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  Text,
  Comment,
  useSlots,
  watch,
  type VNode,
} from "vue";
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "reka-ui";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { Close } from "../../icons/Close";
import { useControllableState } from "../../composables/useControllableState";

const props = withDefaults(
  defineProps<{
    /** 这组图是什么，比如“现场照片”。缩略图列表和大图层都用它命名。 */
    "aria-label": string;
    /** 大图层开没开；支持 v-model:open。 */
    open?: boolean;
    /** 大图层现在是第几张，从 0 起；支持 v-model:index。 */
    index?: number;
    defaultIndex?: number;
    /** 到头之后绕回另一头；默认到头时翻页钮禁用。 */
    loop?: boolean;
    /** 缩略图的宽高比，默认 4/3。大图不裁切，按原比例整张显示。 */
    ratio?: ImageViewerRatio;
    /** 缩略图按钮名称的开头，默认“查看大图”。 */
    viewLabel?: string;
    previousLabel?: string;
    nextLabel?: string;
    closeLabel?: string;
  }>(),
  {
    open: undefined,
    defaultIndex: 0,
    loop: false,
    ratio: "4/3",
    viewLabel: "查看大图",
    previousLabel: "上一张",
    nextLabel: "下一张",
    closeLabel: "关闭",
  },
);

defineOptions({ inheritAttrs: false });

const emit = defineEmits<{
  (event: "update:open", value: boolean): void;
  (event: "update:index", value: number): void;
}>();

const [open, setOpen] = useControllableState<boolean>({
  value: () => props.open,
  defaultValue: false,
  onChange: (next) => emit("update:open", next),
});

const [rawIndex, setIndex] = useControllableState<number>({
  value: () => props.index,
  defaultValue: props.defaultIndex,
  onChange: (next) => emit("update:index", next),
});

const label = computed(
  () => (props as unknown as { ariaLabel?: string }).ariaLabel ?? "",
);

/* 缩略图在 setup 时登记自己；大图层据此知道一共有几张、每张的标题和内容 */
const items = ref<ImageViewerItemHandle[]>([]);
const slots = useSlots();

/*
 * 本帧默认插槽里的张数：SSR / 无 JS 首屏还没登记完时用它报“共 N 张”。
 * 空白文本、注释和 v-if/v-for 产生的 Fragment 都不是一张，先拆平。
 */
function flattenItems(nodes: VNode[]): VNode[] {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment || node.type === Text) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      result.push(...flattenItems(node.children as VNode[]));
      continue;
    }
    result.push(node);
  }
  return result;
}

function renderedCount(): number {
  return flattenItems(slots.default?.() ?? []).length;
}

function register(item: ImageViewerItemHandle) {
  items.value.push(item);
  return () => {
    const position = items.value.indexOf(item);
    if (position >= 0) items.value.splice(position, 1);
  };
}

/* 注册顺序在 setup 时定下；使用方重排缩略图后按 DOM 实际顺序把登记表也排一遍 */
const listRef = ref<HTMLElement | null>(null);
let listObserver: MutationObserver | undefined;

function reorderItems() {
  const current = items.value;
  if (current.length < 2) return;
  const next = [...current].sort((a, b) => {
    const left = a.thumbEl;
    const right = b.thumbEl;
    if (!left || !right || left === right) return 0;
    return left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING
      ? -1
      : 1;
  });
  if (next.some((item, position) => item !== current[position])) {
    items.value = next;
  }
}

onMounted(() => {
  reorderItems();
  if (!listRef.value || typeof MutationObserver === "undefined") return;
  listObserver = new MutationObserver(reorderItems);
  listObserver.observe(listRef.value, { childList: true });
});

const count = computed(() => items.value.length);
const last = computed(() => Math.max(0, count.value - 1));
const index = computed(() => Math.min(Math.max(rawIndex.value, 0), last.value));
const current = computed(() => items.value[index.value]);
const many = computed(() => count.value > 1);
/* 参考用 truthy 判断：标题 0 / 空串不画空行，说明 null 也不多一段 */
const hasTitle = computed(
  () =>
    current.value?.titleSlot !== undefined || Boolean(current.value?.title),
);
const hasDescription = computed(
  () =>
    current.value?.descriptionSlot !== undefined ||
    Boolean(current.value?.description),
);
const captioned = computed(() => hasTitle.value || hasDescription.value);

/*
 * 没有说明时不挂 aria-describedby：Reka 总会生成 descriptionId，
 * 但对应节点不存在，留着就是悬空引用，开发环境还会打缺描述警告。
 * 有说明时也不挂：参考的弹层只有 Title，说明只在 aria-live 区域播报。
 */
const descriptionAttrs = { "aria-describedby": undefined } as const;

provide(imageViewerKey, {
  items,
  viewLabel: computed(() => props.viewLabel),
  ratio: computed(() => props.ratio),
  renderedCount,
  open: openAt,
  register,
});

/*
 * 参考的 useControllableState 在值没变时直接返回：点当前这一张、到头再按方向键、
 * 用户滑回原位都不该再发一次 update，免得父级跑多余的副作用。
 * 共享 composable 不改，这里在本地加同值守卫。
 */
function commitIndex(next: number) {
  if (next === rawIndex.value) return;
  setIndex(next);
}

function commitOpen(next: boolean) {
  if (next === open.value) return;
  setOpen(next);
}

function openAt(position: number) {
  commitIndex(position);
  commitOpen(true);
}

function onDialogOpenChange(next: boolean) {
  commitOpen(next);
}

/* 大图层本身拿到焦点：方向键马上能用，Tab 再走到关闭钮和翻页钮 */
const popupRef = ref<unknown>(null);

function popupElement(): HTMLElement | null {
  const candidate = popupRef.value;
  if (candidate instanceof HTMLElement) return candidate;
  if (candidate !== null && typeof candidate === "object" && "$el" in candidate) {
    const element = (candidate as { $el?: unknown }).$el;
    if (element instanceof HTMLElement) return element;
  }
  return document.querySelector<HTMLElement>("[data-image-viewer]");
}

function onOpenAutoFocus(event: Event) {
  // 默认会先聚焦关闭钮；这一层自己先接住键盘
  event.preventDefault();
  nextTick(() => popupElement()?.focus({ preventScroll: true }));
}

function onCloseAutoFocus(event: Event) {
  // 焦点回到当前这一张，而不是当初点开的那一张
  event.preventDefault();
  const target = items.value[index.value]?.thumbEl;
  nextTick(() => target?.focus({ preventScroll: true }));
}

function go(next: number) {
  if (count.value === 0) return;
  const target = props.loop
    ? ((next % count.value) + count.value) % count.value
    : Math.min(Math.max(next, 0), last.value);
  commitIndex(target);

  // 到头了，刚按的翻页钮马上要禁用：把焦点交还给这一层，键盘还能接着用
  if (
    !props.loop &&
    (target === 0 || target === last.value) &&
    document.activeElement instanceof HTMLButtonElement &&
    document.activeElement.hasAttribute("data-image-viewer-nav")
  ) {
    nextTick(() => popupElement()?.focus({ preventScroll: true }));
  }
}

/* 轨道：下标变了滚过去；用户自己滑，停稳后由位置定下标 */
const trackRef = ref<HTMLElement | null>(null);
const placed = ref(false);
const loaded = ref<boolean[]>([]);
let settleTimer: ReturnType<typeof setTimeout> | undefined;
let resizeObserver: ResizeObserver | undefined;

function scrollToIndex(behavior: ScrollBehavior) {
  const track = trackRef.value;
  if (!track || track.clientWidth === 0) return;
  if (Math.round(track.scrollLeft / track.clientWidth) === index.value) return;
  track.scrollTo?.({ left: index.value * track.clientWidth, behavior });
}

watch(
  [open, index],
  async ([isOpen]) => {
    if (!isOpen) {
      placed.value = false;
      resizeObserver?.disconnect();
      resizeObserver = undefined;
      // 参考的大图层只在打开时挂着，重开时图片要重新淡入
      loaded.value = [];
      return;
    }
    await nextTick();
    // 刚挂上的那一次直接到位：从第一张一路滑到第三张不是谁想看的
    scrollToIndex(placed.value ? "smooth" : "auto");
    placed.value = true;

    const track = trackRef.value;
    if (!track || typeof ResizeObserver === "undefined") return;
    if (!resizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        // 宽度变了：滚动位置是像素，会错开，重新对到当前这一张
        const element = trackRef.value;
        if (!element || element.clientWidth === 0) return;
        element.scrollTo?.({
          left: index.value * element.clientWidth,
          behavior: "auto",
        });
      });
      resizeObserver.observe(track);
    }
  },
  { flush: "post" },
);

function onTrackScroll() {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    const track = trackRef.value;
    if (!track || track.clientWidth === 0) return;
    const stopped = Math.round(track.scrollLeft / track.clientWidth);
    const clamped = Math.min(Math.max(stopped, 0), last.value);
    if (clamped !== index.value) commitIndex(clamped);
  }, 120);
}

onBeforeUnmount(() => {
  clearTimeout(settleTimer);
  resizeObserver?.disconnect();
  listObserver?.disconnect();
});

function markLoaded(position: number) {
  loaded.value[position] = true;
}

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  const target = event.target;
  // 视频自己的控件要用方向键，不抢
  if (
    target instanceof Element &&
    target.closest("video, audio, input, textarea")
  ) {
    return;
  }
  const destinations: Record<string, number | undefined> = {
    ArrowLeft: index.value - 1,
    ArrowRight: index.value + 1,
    Home: 0,
    End: last.value,
  };
  const next = destinations[event.key];
  if (next === undefined) return;
  event.preventDefault();
  go(next);
}
</script>

<template>
  <ul
    ref="listRef"
    v-bind="$attrs"
    class="ef-image-viewer"
    :aria-label="label"
    :data-ratio="ratio"
  >
    <slot />

    <DialogRoot :open="open" @update:open="onDialogOpenChange">
      <DialogPortal>
        <!--
          透明遮罩：reference 的 Base UI 根默认锁 body 滚动；reka 只有
          存在 Overlay 时才锁（DialogContentModal 的 overlayPresent），
          所以这里补一层不可见的遮罩，只为拿到滚动锁和指针拦截。
        -->
        <DialogOverlay class="ef-image-viewer__scrim" />
        <DialogContent
          ref="popupRef"
          v-bind="descriptionAttrs"
          class="ef-image-viewer__stage"
          aria-modal="true"
          data-theme="dark"
          data-image-viewer=""
          tabindex="-1"
          @open-auto-focus="onOpenAutoFocus"
          @close-auto-focus="onCloseAutoFocus"
          @keydown="onKeyDown"
        >
          <DialogTitle class="ef-image-viewer__sr">
            {{ label }}
          </DialogTitle>

          <div class="ef-image-viewer__header">
            <span
              v-if="many"
              class="ef-image-viewer__count"
              data-count=""
              aria-hidden="true"
            >
              {{ `${index + 1} / ${count}` }}
            </span>
            <DialogClose
              class="ef-image-viewer__close"
              :aria-label="closeLabel"
              type="button"
            >
              <Close :size="24" />
            </DialogClose>
          </div>

          <div class="ef-image-viewer__body">
            <!-- 取景角等整层淡入完了再落位：一起动的话被淡入盖住，看不见 -->
            <span class="ef-image-viewer__frame" aria-hidden="true" />

            <div
              ref="trackRef"
              class="ef-image-viewer__track"
              data-image-viewer-track=""
              @scroll="onTrackScroll"
            >
              <div
                v-for="(item, position) in items"
                :key="position"
                class="ef-image-viewer__slide"
                role="group"
                aria-roledescription="幻灯片"
                :aria-label="`第 ${position + 1} 张，共 ${count} 张`"
                :inert="position !== index ? true : undefined"
                :data-current="position === index ? '' : undefined"
                :data-loaded="loaded[position] ? '' : undefined"
                @load.capture="markLoaded(position)"
                @error.capture="markLoaded(position)"
                @click.self="setOpen(false)"
              >
                <!-- 只渲染当前这张和左右各一张：二十张图不会一打开就全去取 -->
                <component
                  :is="item.render"
                  v-if="Math.abs(position - index) <= 1"
                />
              </div>
            </div>
          </div>

          <div v-if="many || captioned" class="ef-image-viewer__footer">
            <div v-if="many" class="ef-image-viewer__nav">
              <button
                type="button"
                class="ef-image-viewer__nav-button"
                :aria-label="previousLabel"
                data-image-viewer-nav=""
                data-variant="floating"
                data-size="md"
                :disabled="!loop && index <= 0"
                @click="go(index - 1)"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                class="ef-image-viewer__nav-button"
                :aria-label="nextLabel"
                data-image-viewer-nav=""
                data-variant="floating"
                data-size="md"
                :disabled="!loop && index >= last"
                @click="go(index + 1)"
              >
                <ChevronRight />
              </button>
            </div>

            <div class="ef-image-viewer__caption" aria-live="polite">
              <span v-if="many" class="ef-image-viewer__sr">
                第 {{ index + 1 }} 张，共 {{ count }} 张
              </span>
              <p v-if="hasTitle" class="ef-image-viewer__title">
                <component
                  :is="current?.titleSlot"
                  v-if="current?.titleSlot"
                />
                <template v-else>{{ current?.title }}</template>
              </p>
              <!-- 说明只是 aria-live 里的一段；参考的弹层没有 Description，不绑说明 id -->
              <p v-if="hasDescription" class="ef-image-viewer__description">
                <component
                  :is="current?.descriptionSlot"
                  v-if="current?.descriptionSlot"
                />
                <template v-else>{{ current?.description }}</template>
              </p>
            </div>
          </div>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
  </ul>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-image-viewer {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--ef-ink);
}

/* 大图层：两个主题下都是深色 */
.ef-image-viewer__stage {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  width: 100%;
  height: 100%;
  flex-direction: column;
  background: var(--ef-surface);
  color: var(--ef-ink);
  outline: none;

  /*
   * 淡入淡出用过渡，不用关键帧：开关到一半反向时从当前 opacity 折回，
   * 不会先跳回 0 或 1 再重来（G9）。
   */
  opacity: 1;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
  animation: none;

  /* 首帧从透明起，才有一段 0 → 1 可以插值 */
  @starting-style {
    opacity: 0;
  }

  /*
   * Reka 的 Presence 只按 animation-name 等退场结束，所以开、关各挂一段
   * 不可见的动画，时长和过渡一致；可见属性仍由上面的 transition 负责。
   */
  &[data-state="open"] {
    animation: ef-image-viewer-hold-in var(--ef-duration-fast) linear;
  }

  &[data-state="closed"] {
    opacity: 0;
    animation: ef-image-viewer-hold-out var(--ef-duration-fast) linear both;
  }
}

/*
 * 透明遮罩：只为让 reka 的 DialogContentModal 打开滚动锁（它只在
 * overlayPresent 时锁 body），本身不画任何东西。
 */
.ef-image-viewer__scrim {
  position: fixed;
  inset: 0;
  z-index: calc(var(--ef-z-overlay) - 1);
  background: transparent;
  pointer-events: none;
}

.ef-image-viewer__header {
  position: relative;
  display: flex;
  height: 3.5rem;
  flex-shrink: 0;
  align-items: center;
  padding-inline: 1rem;
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  @include hatch;
}

.ef-image-viewer__count {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
  @include tabular;
}

.ef-image-viewer__close {
  position: absolute;
  top: 50%;
  right: 0.25rem;
  display: inline-flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ef-ink);
  translate: 0 -50%;
  @include focus-ring-inset;

  &:active { color: var(--ef-neutral-300); }

  :deep(svg) {
    transition: transform var(--ef-duration-base) var(--ef-ease-standard);
  }

  &:hover :deep(svg) { transform: rotate(90deg); }
}

.ef-image-viewer__body {
  position: relative;
  min-height: 0;
  flex: 1 1 0;
}

/* 取景角：24px 臂长、1.5px 线，等整层淡入完再落位 */
.ef-image-viewer__frame {
  --bracket-color: currentColor;
  --bracket-offset: 0px;
  --bracket-width: 1.5px;
  --bracket-arm: 24px;
  position: absolute;
  inset: 0.75rem;
  color: var(--ef-ink);
  pointer-events: none;
  @include corner-brackets;

  &::after {
    /* both：延迟的 200ms 里先保持 0 长度，不能先以满长露一下再缩回去 */
    animation: ef-bracket-in var(--ef-duration-fast) var(--ef-ease-exit)
      var(--ef-duration-fast) both;
  }
}

/* 取景角是装饰：强制色和打印里不画 */
@media (forced-colors: active) {
  .ef-image-viewer__frame { display: none; }
}

@media print {
  .ef-image-viewer__frame { display: none; }
}

.ef-image-viewer__track {
  position: absolute;
  inset: 0;
  display: flex;
  scroll-snap-type: x mandatory;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

.ef-image-viewer__track::-webkit-scrollbar { display: none; }

.ef-image-viewer__slide {
  display: flex;
  width: 100%;
  height: 100%;
  flex: 0 0 100%;
  scroll-snap-align: start;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;

  @media (min-width: 40rem) {
    padding: 2.5rem;
  }

  /* 图按原比例整张放进去：不裁切，也不放大过它自己的尺寸 */
  > :deep(*) {
    max-width: 100%;
    max-height: 100%;
  }

  :deep(img) {
    object-fit: contain;
    opacity: 0;
    transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
  }

  &[data-loaded] :deep(img) { opacity: 1; }

  :deep(video) { object-fit: contain; }
}

.ef-image-viewer__footer {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  align-items: flex-start;
  column-gap: 1.5rem;
  row-gap: 0.75rem;
  padding: 1rem;
  border-top: 1px solid var(--ef-line);
}

.ef-image-viewer__nav {
  display: flex;
  flex-shrink: 0;
  gap: 0.5rem;
}

/* 翻页钮：白圆钮，压在深色大图层上；40px 满点击区。指针用默认箭头，同 IconButton */
.ef-image-viewer__nav-button {
  display: inline-flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: var(--ef-neutral-50);
  color: var(--ef-neutral-900);
  box-shadow: var(--ef-shadow-sm);
  cursor: default;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  :deep(svg) {
    width: 1.25rem;
    height: 1.25rem;
  }

  &:hover:not(:disabled) { background: var(--ef-neutral-200); }
  &:active:not(:disabled) { background: var(--ef-neutral-300); }

  &:disabled {
    cursor: not-allowed;
    background: var(--ef-neutral-50);
    color: var(--ef-neutral-400);
  }
}

/* 减少动态效果时直接开关，也避免 Presence 等 200ms 才卸载 */
@media (prefers-reduced-motion: reduce) {
  .ef-image-viewer__stage,
  .ef-image-viewer__stage[data-state="open"],
  .ef-image-viewer__stage[data-state="closed"] {
    animation: none;
    transition: none;
  }
}

/* 高对比模式下白底被系统换掉，补一圈线；禁用的线用灰字色 */
@media (forced-colors: active) {
  .ef-image-viewer__nav-button {
    border: 1px solid ButtonText;
    box-shadow: none;
  }

  .ef-image-viewer__nav-button:disabled { border-color: GrayText; }
}

.ef-image-viewer__caption {
  display: flex;
  min-width: 0;
  flex: 1 1 12rem;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-image-viewer__title {
  font-size: var(--ef-text-base);
  line-height: 1.6;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.ef-image-viewer__description {
  max-height: 6rem;
  overflow-y: auto;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
}

/*
 * 缩略图悬停线只由 ImageViewerItem 自己的规则画。
 * 父级不要再写一份 :deep 兜底：生产 CSS 会把 `transform: none` 和 `scale`
 * 合并成 `transform: scaleX(0)`，只过渡 scale，鼠标移出时线会瞬间消失（G2）。
 */

.ef-image-viewer__sr { @include sr-only; }

/* 只让 Presence 收到事件，不改任何可见属性 */
@keyframes ef-image-viewer-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-image-viewer-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}
</style>
