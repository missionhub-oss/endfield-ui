<script lang="ts">
/*
 * 展开条：从一个图标按钮旁边拉开的一条横排操作，比如分享的几个去处。
 *
 * 用法：
 *   <FlyoutBar aria-label="分享">
 *     <template #trigger>
 *       <IconButton variant="inverse" aria-label="分享"><ShareIcon /></IconButton>
 *     </template>
 *     <FlyoutBarItem aria-label="复制链接"><LinkIcon /></FlyoutBarItem>
 *     <FlyoutBarItem aria-label="打印" disabled><PrintIcon /></FlyoutBarItem>
 *   </FlyoutBar>
 *
 * 语义和键盘都是横向菜单：左右方向键移动、按字母跳到对应项、回车选择、Esc 关闭。
 * 触发按钮靠近视口边缘时自动翻到另一侧。
 * 选项多于六个、或者要文字才看得懂时，用 DropdownMenu。
 */
export type FlyoutBarSide = "right" | "left";

export type FlyoutBarProps = {
  /** 展开在触发按钮的哪一侧；放不下时自动翻到另一侧。默认 right */
  side?: FlyoutBarSide;
  /** 横条的可访问名称；不传时读触发按钮的名称（aria-label、aria-labelledby 或可见文字） */
  "aria-label"?: string;
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  provide,
  ref,
  useAttrs,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
} from "vue";
import {
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  RovingFocusGroup,
  VisuallyHidden,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import {
  FLYOUT_CONTEXT_KEY,
  elementOf,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FlyoutBarProps>(), {
  side: "right",
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const attrs = useAttrs();

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const declaredLabel = computed(
  () => (props as unknown as { ariaLabel?: string }).ariaLabel,
);

const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

function close() {
  setOpen(false);
}

/* 项只负责“点了关不关”；关闭动作由这一层统一提供 */
provide(FLYOUT_CONTEXT_KEY, { close });

const triggerRef = ref<ComponentPublicInstance | null>(null);
const panelRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const panel = computed(() => elementOf(panelRef.value));

/* 和参考的 Base UI Positioner 默认 collisionPadding 一致 */
const VIEWPORT_GAP = 5;

/* 实际展开的方向：传入的一侧放不下时，会翻到另一侧 */
const currentSide = ref<FlyoutBarSide>(props.side);

/* 定位：贴边画一条、按触发按钮中线垂直居中；放不下时夹回视口 */
const position = ref({ top: 0, left: 0, height: 40 });
const positionStyle = computed<CSSProperties>(() => ({
  top: `${position.value.top}px`,
  left: `${position.value.left}px`,
  height: `${position.value.height}px`,
}));

const anchorLabel = ref<string | undefined>();

const label = computed(() => {
  const attrLabel = attrs["aria-label"];
  const forwarded = typeof attrLabel === "string" ? attrLabel : undefined;
  return firstText(props.label, declaredLabel.value, forwarded, anchorLabel.value);
});

/*
 * 外层 DialogContent 只负责定位和焦点管理，不再承担 menu/dialog 语义：
 * 菜单本身是里面那条横条，项才是它的直接子节点。带 aria-* 或 tabindex 的
 * role="none" 会被 AT 忽略，所以这些属性也要摘掉。
 */
const panelAttrs = computed(() => ({
  ...attrs,
  "aria-label": undefined,
  "aria-labelledby": undefined,
  "aria-describedby": undefined,
  tabindex: undefined,
}));

function firstText(...values: Array<string | null | undefined>) {
  for (const value of values) {
    const text = value?.trim();
    if (text) return text;
  }
  return undefined;
}

/* aria-labelledby 指向的元素可能不在触发按钮里面，所以从文档里找 */
function labelledByText(el: HTMLElement) {
  const ids = el.getAttribute("aria-labelledby");
  if (!ids) return undefined;
  return firstText(
    ids
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent)
      .join(" "),
  );
}

/* 名称取自触发按钮：aria-labelledby、aria-label、title，最后才是可见文字 */
function accessibleName(el: HTMLElement) {
  const source =
    el.querySelector<HTMLElement>("[aria-label], [aria-labelledby], [title]") ?? el;
  return firstText(
    labelledByText(source),
    source.getAttribute("aria-label"),
    source.getAttribute("title"),
    source.textContent,
  );
}

function updatePosition() {
  const el = anchor.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const height = Math.max(rect.height, 40);
  const panelRect = panel.value?.getBoundingClientRect();
  const width = panelRect?.width ?? 0;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  /* 放不下且另一侧更宽时翻过去；两侧都放不下就留在原侧，靠后面的夹取 */
  let nextSide = props.side;
  const roomRight = viewportWidth - rect.right;
  const roomLeft = rect.left;
  if (width) {
    if (
      nextSide === "right" &&
      roomRight < width + VIEWPORT_GAP &&
      roomLeft > roomRight
    ) {
      nextSide = "left";
    } else if (
      nextSide === "left" &&
      roomLeft < width + VIEWPORT_GAP &&
      roomRight > roomLeft
    ) {
      nextSide = "right";
    }
  }
  currentSide.value = nextSide;

  /* 左侧展开用 translateX(-100%) 把右缘贴在按钮上，样式里的 left 要补回宽度 */
  let left = nextSide === "right" ? rect.right : rect.left;
  if (width) {
    const visualLeft = nextSide === "right" ? rect.right : rect.left - width;
    const clamped = Math.min(
      Math.max(visualLeft, VIEWPORT_GAP),
      Math.max(VIEWPORT_GAP, viewportWidth - width - VIEWPORT_GAP),
    );
    left = nextSide === "right" ? clamped : clamped + width;
  }

  const panelHeight = panelRect?.height || height;
  const center = rect.top + rect.height / 2;
  const top = Math.min(
    Math.max(center, panelHeight / 2 + VIEWPORT_GAP),
    Math.max(
      panelHeight / 2 + VIEWPORT_GAP,
      viewportHeight - panelHeight / 2 - VIEWPORT_GAP,
    ),
  );

  /* 同样的坐标不再写回，避免 ResizeObserver 被自己的布局改动反复触发 */
  if (
    position.value.top !== top ||
    position.value.left !== left ||
    position.value.height !== height
  ) {
    position.value = { top, left, height };
  }
  anchorLabel.value = accessibleName(el);
}

let resizeObserver: ResizeObserver | undefined;

function bindPosition() {
  window.addEventListener("resize", updatePosition);
  window.addEventListener("scroll", updatePosition, true);

  /* 字体替换、文本缩放、插槽内容变宽都会改尺寸，不只窗口 resize */
  if (typeof ResizeObserver === "undefined") return;
  resizeObserver = new ResizeObserver(updatePosition);
  if (anchor.value) resizeObserver.observe(anchor.value);
  if (panel.value) resizeObserver.observe(panel.value);
}

function unbindPosition() {
  window.removeEventListener("resize", updatePosition);
  window.removeEventListener("scroll", updatePosition, true);
  resizeObserver?.disconnect();
  resizeObserver = undefined;
}

/* 打开后再量：触发按钮可能刚刚才被布局出来 */
watch(
  open,
  async (next) => {
    if (!next) {
      unbindPosition();
      return;
    }
    /* 先取名称再等渲染：面板第一帧就带着和触发按钮一致的名称 */
    if (anchor.value) anchorLabel.value = accessibleName(anchor.value);
    await nextTick();
    updatePosition();
    bindPosition();
  },
  { immediate: true },
);

/* 受控切换 side 时重新判断翻边 */
watch(
  () => props.side,
  () => {
    currentSide.value = props.side;
    if (open.value) updatePosition();
  },
);

/* 按字母跳到以它开头的项：有 aria-label 用 aria-label，没有用可见文字。禁用项也在顺序里 */
const typeahead = ref("");
/* Base UI 的 TYPEAHEAD_RESET_MS 默认值 */
const TYPEAHEAD_RESET_MS = 750;
let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

function resetTypeahead() {
  typeahead.value = "";
  if (typeaheadTimer !== undefined) {
    clearTimeout(typeaheadTimer);
    typeaheadTimer = undefined;
  }
}

/*
 * 捕获阶段统一处理工具栏键位：Reka 的 roving 会跳过 aria-disabled 项，
 * 而参考里禁用项仍停在序列中。方向键、Home/End 与首字检索都按 DOM 顺序走。
 */
function onTypeahead(event: KeyboardEvent) {
  const isArrow = ["ArrowLeft", "ArrowRight", "Home", "End"].includes(
    event.key,
  );
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.isComposing ||
    event.key === " " ||
    (!isArrow && event.key.length !== 1)
  ) {
    return;
  }
  const root = panel.value;
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  if (!items.length) return;
  const current =
    event.target instanceof HTMLElement
      ? event.target.closest<HTMLElement>('[role="menuitem"]')
      : null;
  const index = current ? items.indexOf(current) : -1;

  if (isArrow) {
    let next: HTMLElement | undefined;
    if (event.key === "Home") next = items[0];
    else if (event.key === "End") next = items[items.length - 1];
    else {
      const step = event.key === "ArrowRight" ? 1 : -1;
      const from = index === -1 ? (step === 1 ? -1 : 0) : index;
      next = items[(from + step + items.length) % items.length];
    }
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    next.focus({ preventScroll: true });
    return;
  }

  if (typeaheadTimer !== undefined) clearTimeout(typeaheadTimer);
  typeaheadTimer = setTimeout(resetTypeahead, TYPEAHEAD_RESET_MS);

  const key = event.key.toLocaleLowerCase();
  const previous = typeahead.value;
  /* 同一个字连按：保持单字前缀并从当前项往后找，等于在匹配项之间循环 */
  const repeated =
    previous.length > 0 && [...previous].every((char) => char === key);
  typeahead.value = repeated ? key : previous + key;

  /* 追加第二字时从当前项开始（它可能正是目标）；单字检索从下一项开始 */
  const from =
    index === -1 ? 0 : repeated || !previous ? index + 1 : index;
  for (let offset = 0; offset < items.length; offset += 1) {
    const item = items[(from + offset) % items.length]!;
    const name = firstText(
      item.getAttribute("aria-label"),
      item.textContent,
    )?.toLocaleLowerCase();
    if (name?.startsWith(typeahead.value)) {
      event.preventDefault();
      event.stopPropagation();
      item.focus({ preventScroll: true });
      return;
    }
  }
}

/*
 * Dialog 的 FocusScope 会把 Tab 困在菜单里；菜单惯例是 Tab 关闭并离开。
 * 这里先于焦点陷阱处理，关闭后由 Dialog 把焦点还给触发按钮。
 */
function onPanelKeydown(event: KeyboardEvent) {
  if (event.key !== "Tab") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  event.preventDefault();
  event.stopPropagation();
  close();
}

/* 菜单按钮惯例：ArrowDown / ArrowUp 也能打开，焦点仍落在第一项 */
function onTriggerKeydown(event: KeyboardEvent) {
  if (open.value) return;
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  event.preventDefault();
  setOpen(true);
}

onBeforeUnmount(() => {
  unbindPosition();
  resetTypeahead();
});

/* 打开时焦点落在第一项；禁用项也在菜单焦点顺序里，所以不清除它 */
function onOpenAutoFocus(event: Event) {
  const root = panel.value;
  if (!root) return;
  const first = root.querySelector<HTMLElement>('[role="menuitem"]');
  if (!first) return;
  event.preventDefault();
  first.focus({ preventScroll: true });
}
</script>

<template>
  <DialogRoot :open="open" modal @update:open="setOpen">
    <span ref="triggerRef" class="ef-flyout__anchor">
      <DialogTrigger
        as-child
        aria-haspopup="menu"
        :data-popup-open="open ? '' : undefined"
        @keydown="onTriggerKeydown"
      >
        <slot name="trigger" />
      </DialogTrigger>
    </span>

    <DialogPortal>
      <!-- 透明背板：挡住并锁住页面其余部分，但不画遮罩；参考的菜单没有压暗 -->
      <DialogOverlay class="ef-flyout__scrim" />
      <DialogContent
        ref="panelRef"
        v-bind="panelAttrs"
        class="ef-flyout"
        role="none"
        :data-side="currentSide"
        data-theme="dark"
        :style="positionStyle"
        @keydown.capture="onPanelKeydown"
        @open-auto-focus="onOpenAutoFocus"
      >
        <!-- 菜单借 Dialog 的关闭/焦点管理；标题只用来满足 Reka 的告警，不再暴露成菜单子项 -->
        <VisuallyHidden v-if="label" feature="fully-hidden">
          <DialogTitle>{{ label }}</DialogTitle>
        </VisuallyHidden>

        <!-- role=menu 放在横条本身：直接子节点只有 menuitem，符合 aria-required-children -->
        <RovingFocusGroup
          class="ef-flyout__bar"
          orientation="horizontal"
          loop
          role="menu"
          aria-orientation="horizontal"
          :aria-label="label || undefined"
          @keydown.capture="onTypeahead"
        >
          <slot />
        </RovingFocusGroup>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/* 触发按钮外面这一层只负责量尺寸，不参与视觉 */
.ef-flyout__anchor {
  display: inline-flex;
}

/* 透明背板：参考的横条没有遮罩，但打开时页面其余部分要不可交互 */
.ef-flyout__scrim {
  position: fixed;
  inset: 0;
  z-index: calc(var(--ef-z-overlay) - 1);
  background: transparent;
}

.ef-flyout {
  @include flyout-bar;

  /* 常驻 12px 的裁切余量，给阴影留位置；开合只改裁切，不缩放图标 */
  clip-path: inset(-12px);
  transform: translateY(-50%);
  transition: clip-path var(--ef-duration-base) var(--ef-ease-exit);

  /* Presence 只按 animationend 卸载；用看不见的动画托住卸载时机，
     真正的开合交给可中断的 clip-path 过渡。进出场动画名必须不同，
     Presence 才会把退场当成一次新的动画。 */
  &[data-state="open"] {
    animation: ef-flyout-hold-in var(--ef-duration-base) linear;
  }

  &[data-state="closed"] {
    animation: ef-flyout-hold-out var(--ef-duration-base) linear;
  }

  /* 退场裁到触发按钮那一侧；和 @starting-style 共用同一个终点 */
  &[data-state="closed"][data-side="right"] {
    clip-path: inset(-12px 100% -12px -12px);
  }

  &[data-state="closed"][data-side="left"] {
    clip-path: inset(-12px -12px -12px 100%);
  }

  /* 普通定位：贴边、按触发按钮中线垂直居中；左侧展开时整体向左移一条 */
  &[data-side="left"] {
    transform: translate(-100%, -50%);
    border-right: 4px solid var(--ef-action);
  }

  &[data-side="right"] {
    border-left: 4px solid var(--ef-action);
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
}

.ef-flyout__bar {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;
}

/* 进场起点：从触发按钮那一侧裁开。只在新元素插入时生效，翻边不会重播 */
@starting-style {
  .ef-flyout[data-state="open"][data-side="right"] {
    clip-path: inset(-12px 100% -12px -12px);
  }

  .ef-flyout[data-state="open"][data-side="left"] {
    clip-path: inset(-12px -12px -12px 100%);
  }
}

/* 只让 Presence 收到 animationend，不改任何可见属性 */
@keyframes ef-flyout-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-flyout-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}
</style>
