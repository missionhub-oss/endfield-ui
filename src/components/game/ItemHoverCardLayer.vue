<script lang="ts">
/*
 * ItemHoverCardLayer 的公开类型。
 *
 * 这一层不渲染触发元素：它在 DOM 里找带 data-item-tooltip-id 的宿主，
 * 用 resolveItem 取数据，再用 reka-ui 的 HoverCard 负责定位、碰撞与退场。
 */
import type { StyleValue } from "vue";
import type {
  ItemTooltipCardProps,
  ItemTooltipItem,
} from "./ItemTooltipCard.vue";

export interface ItemHoverCardLayerProps {
  /** 由使用方的本地数据或缓存解析；组件不发请求。 */
  resolveItem: (
    itemId: string,
    host: HTMLElement,
  ) => ItemTooltipItem | null | undefined;
  /** 监听范围。默认整份 document；也可以传一个网格根元素。 */
  root?: HTMLElement | Document | null;
  /** root 的显式别名，方便模板 ref 直接绑过来。 */
  rootRef?: HTMLElement | Document | null;
  disabled?: boolean;
  /** 默认只在 768px 以上、支持精细指针悬停的设备启用。 */
  disableOnMobile?: boolean;
  /** 悬停打开延迟，默认 180ms；聚焦打开不受它限制。 */
  openDelay?: number;
  /** 移出后的关闭延迟，默认 160ms。 */
  closeDelay?: number;
  /** 卡片与宿主的间距，默认 8px。 */
  gap?: number;
  /** 卡片宽度，默认 320。 */
  width?: number | string;
  /** 追加到面板上的类名。 */
  className?: string;
  /** 追加到面板上的样式。 */
  style?: StyleValue;
  /** 直接透传给详情卡的属性。 */
  cardProps?: Omit<ItemTooltipCardProps, "item">;
}
</script>

<script setup lang="ts">
/*
 * 物品悬浮预览的监听层。
 *
 * 用法：
 *   <div ref="grid">
 *     <ItemCard ... item-id="prism" />
 *   </div>
 *   <ItemHoverCardLayer :root="grid" :resolve-item="resolve" />
 *
 * 行为（对齐设计规范）：
 *   - 鼠标停留 180ms 开，移开 160ms 关；聚焦立即开。
 *   - 指针从宿主走到面板不会闪关；滚出视口、滚动页面、改窗口大小都收。
 *   - ↑↓ 在宿主上按 ↓ 进入面板第一个链接；Esc 关闭并把焦点还给宿主。
 *   - 宿主被移除、禁用、inert，或 data-item-tooltip-id 变了，都会当场处理。
 *
 * 定位与碰撞交给 reka-ui HoverCard；延迟与 DOM 代理由本组件管理，
 * 因为一个监听层要服务网格里的很多宿主，不能给每个宿主挂一个 HoverCard。
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  useId,
  watch,
} from "vue";
import { HoverCardContent, HoverCardPortal, HoverCardRoot } from "reka-ui";
import ItemTooltipCard from "./ItemTooltipCard.vue";

const props = withDefaults(defineProps<ItemHoverCardLayerProps>(), {
  disabled: false,
  disableOnMobile: true,
  openDelay: 180,
  closeDelay: 160,
  gap: 8,
  width: 320,
});

const emit = defineEmits<{
  /** 面板打开/关闭；关闭时 itemId 为 null。 */
  openChange: [open: boolean, itemId: string | null];
}>();

const open = ref(false);
const activeHost = ref<HTMLElement | null>(null);
const activeItem = ref<ItemTooltipItem | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const panelId = useId();

/* 监听范围：rootRef 优先；都没有就是整份 document */
const scope = computed(() => props.rootRef ?? props.root ?? null);

/* 指针精度门槛：不满足时整个监听层不挂事件 */
const mediaMatches = ref(!props.disableOnMobile);
const enabled = computed(() => !props.disabled && mediaMatches.value);

/* 面板挂到最近的 dialog 里：避免被弹窗的层级盖住；没有就回 body */
const portalTarget = computed<HTMLElement | string>(() => {
  const host = activeHost.value;
  if (!host) return "body";
  return (
    host.closest<HTMLElement>("dialog,[role='dialog'],[role='alertdialog']") ??
    "body"
  );
});

const contentStyle = computed(() => [
  props.style,
  { width: typeof props.width === "number" ? `${props.width}px` : props.width },
]);

let openTimer: number | undefined;
let closeTimer: number | undefined;
let activeId: string | null = null;
let dismissed: HTMLElement | null = null;
let listening = false;

/* --- 基础工具 ------------------------------------------------------ */

function inPanel(node: EventTarget | null) {
  return (
    typeof Node !== "undefined" &&
    node instanceof Node &&
    Boolean(panelRef.value?.contains(node))
  );
}

function inHost(node: EventTarget | null) {
  return (
    typeof Node !== "undefined" &&
    node instanceof Node &&
    Boolean(activeHost.value?.contains(node))
  );
}

/** 任一元素包含目标；dismissed 的清理要用。 */
function insideElement(element: HTMLElement | null, node: EventTarget | null) {
  return Boolean(
    element &&
      typeof Node !== "undefined" &&
      node instanceof Node &&
      element.contains(node),
  );
}

function inScope(host: HTMLElement) {
  const root = scope.value;
  return root ? root.contains(host) : true;
}

/** 宿主要能打开：还在文档里，没被禁用，且真的带 id。 */
function hostAvailable(host: HTMLElement | null): host is HTMLElement {
  if (!host?.isConnected) return false;
  if (host.closest("[inert], [aria-disabled='true'], :disabled")) return false;
  return Boolean(host.dataset.itemTooltipId);
}

function resolveHost(host: HTMLElement): ItemTooltipItem | null {
  const id = host.dataset.itemTooltipId;
  if (!id) return null;
  return props.resolveItem(id, host) ?? null;
}

/** 指针/焦点事件的目标往上找到最近的宿主；面板内部一律不算。 */
function hostOf(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element) || inPanel(target)) return null;
  if (target.closest("[inert], [aria-disabled='true'], :disabled")) return null;
  const host = target.closest<HTMLElement>("[data-item-tooltip-id]");
  if (!host || !inScope(host) || !hostAvailable(host)) return null;
  return resolveHost(host) ? host : null;
}

function clearTimers() {
  if (openTimer !== undefined) window.clearTimeout(openTimer);
  if (closeTimer !== undefined) window.clearTimeout(closeTimer);
  openTimer = undefined;
  closeTimer = undefined;
}

/* --- ARIA 同步 ----------------------------------------------------- */

const ariaAttributes = ["aria-controls", "aria-expanded", "aria-haspopup"] as const;
let ariaTarget: HTMLElement | null = null;
let savedAria: Array<[string, string | null]> = [];

/*
 * 鼠标悬停打开时宿主本身没有焦点：ARIA 挂在宿主上。
 * 键盘用户把焦点放到宿主里的某个子按钮时，再挪到那个子按钮上，
 * 关闭时按原样恢复，不覆盖使用方自己写的 aria-controls。
 */
function syncAria() {
  const host = activeHost.value;
  if (!host) return;
  const doc = host.ownerDocument;
  const focused = doc.activeElement;
  const next =
    focused instanceof HTMLElement && host.contains(focused) ? focused : host;
  if (next === ariaTarget) return;
  restoreAria();
  ariaTarget = next;
  savedAria = ariaAttributes.map((name) => [name, next.getAttribute(name)]);
  next.setAttribute("aria-controls", panelId);
  next.setAttribute("aria-expanded", "true");
  next.setAttribute("aria-haspopup", "dialog");
}

function restoreAria() {
  if (!ariaTarget) return;
  for (const [name, value] of savedAria) {
    if (value === null) ariaTarget.removeAttribute(name);
    else ariaTarget.setAttribute(name, value);
  }
  ariaTarget = null;
  savedAria = [];
}

/* --- 打开 / 关闭 --------------------------------------------------- */

function scheduleClose() {
  if (closeTimer !== undefined) window.clearTimeout(closeTimer);
  closeTimer = window.setTimeout(() => {
    closeTimer = undefined;
    /* 焦点或指针已经回到宿主/面板，就不收 */
    if (inPanel(document.activeElement) || inHost(document.activeElement)) return;
    close();
  }, Math.max(0, props.closeDelay));
}

function cancelClose() {
  if (closeTimer === undefined) return;
  window.clearTimeout(closeTimer);
  closeTimer = undefined;
}

function scheduleOpen(host: HTMLElement, delay: number) {
  if (!enabled.value) return;
  /* 刚用 Esc 收起、焦点被还回来的宿主，不要因为 focusin 又立刻弹开 */
  if (host === dismissed) return;
  dismissed = null;
  if (host === activeHost.value && open.value) {
    const next = resolveHost(host);
    if (next) activeItem.value = next;
    syncAria();
    return;
  }

  clearTimers();
  activeHost.value = host;
  activeId = host.dataset.itemTooltipId ?? null;
  activeItem.value = resolveHost(host);
  open.value = false;
  if (!activeItem.value) return;

  openTimer = window.setTimeout(
    () => {
      openTimer = undefined;
      if (activeHost.value !== host) return;
      if (!hostAvailable(host)) return close();
      const next = resolveHost(host);
      if (!next) return close();
      activeItem.value = next;
      open.value = true;
      /* 等面板真正挂上再写 aria-controls / aria-expanded */
      void nextTick(() => {
        syncAria();
        restorePanelTabStops();
      });
    },
    Math.max(0, delay),
  );
}

function close(restoreFocus = false) {
  const host = activeHost.value;
  const target = ariaTarget ?? host;
  clearTimers();
  open.value = false;
  activeHost.value = null;
  activeItem.value = null;
  activeId = null;
  restoreAria();
  if (restoreFocus) dismissed = host;

  /* 只有 Esc / 宿主被移除这类“面板主动收”才夺回焦点；
     点到别处、切走焦点时不抢用户的新落点 */
  if (restoreFocus && target?.isConnected) {
    const child = target.querySelector<HTMLElement>(
      "a[href],button:not(:disabled),[tabindex]",
    );
    (target.matches("a[href],button,[tabindex]") ? target : child ?? target).focus(
      { preventScroll: true },
    );
  }
}

/* 面板打开后从宿主按 ↓ 进第一个可聚焦项；Esc 关闭并把焦点还给宿主 */
function onHostKeydown(event: KeyboardEvent) {
  if (!open.value) return;
  const fromHost = inHost(event.target);
  const fromPanel = inPanel(event.target);
  if (!fromHost && !fromPanel) return;

  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    close(true);
    return;
  }

  if (!fromHost) return;

  if (event.key === "ArrowDown") {
    const first = firstFocusable();
    if (!first) return;
    event.preventDefault();
    first.focus({ preventScroll: true });
    return;
  }

  /* 面板里没有可聚焦项时，Tab 前先收掉，避免焦点掉到 <body> */
  if (event.key === "Tab" && !firstFocusable()) close();
}

function firstFocusable() {
  return panelRef.value?.querySelector<HTMLElement>(
    "a[href],button:not(:disabled),[tabindex='0']",
  );
}

/*
 * reka-ui 的 HoverCard 会把面板里的可聚焦元素设成 tabindex=-1，
 * 这是它“悬停卡不进 Tab 顺序”的默认。设计规范允许用 ↓ 进入，
 * 这里把 tabindex 放开；Tab 的全局顺序仍由浏览器决定。
 */
function restorePanelTabStops() {
  panelRef.value
    ?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)')
    .forEach((node) => {
      if (node.getAttribute("tabindex") === "-1") node.setAttribute("tabindex", "0");
    });
}

/* --- 指针与焦点代理 ------------------------------------------------ */

function onPointerOver(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  if (inPanel(event.target)) {
    cancelClose();
    return;
  }
  const host = hostOf(event.target);
  if (host) scheduleOpen(host, props.openDelay);
}

function onPointerOut(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  /* 离开刚被 Esc 收起的宿主后，下次悬停可以正常打开 */
  if (
    insideElement(dismissed, event.target) &&
    !insideElement(dismissed, event.relatedTarget)
  ) {
    dismissed = null;
  }
  if (!activeHost.value) return;
  const fromInside = inHost(event.target) || inPanel(event.target);
  const toInside = inHost(event.relatedTarget) || inPanel(event.relatedTarget);
  if (fromInside && !toInside) scheduleClose();
}

function onFocusIn(event: FocusEvent) {
  if (inPanel(event.target)) {
    cancelClose();
    syncAria();
    return;
  }
  const host = hostOf(event.target);
  if (host) scheduleOpen(host, 0);
}

function onFocusOut(event: FocusEvent) {
  if (
    insideElement(dismissed, event.target) &&
    !insideElement(dismissed, event.relatedTarget)
  ) {
    dismissed = null;
  }
  if (!activeHost.value) return;
  const fromInside = inHost(event.target) || inPanel(event.target);
  const toInside = inHost(event.relatedTarget) || inPanel(event.relatedTarget);
  if (fromInside && !toInside) scheduleClose();
}

function onScroll(event: Event) {
  if (open.value && !inPanel(event.target)) close();
}

/* --- 打开后的观察者 ------------------------------------------------ */

let mutationObserver: MutationObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;

function startObservers() {
  const host = activeHost.value;
  if (!host) return;

  if (typeof IntersectionObserver !== "undefined") {
    intersectionObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => !entry.isIntersecting)) close();
    });
    intersectionObserver.observe(host);
  }

  /*
   * 整棵文档的变动只在面板开着时看：宿主被移除、被禁用、被换 id 都要立刻反映。
   * 收起就断开，避免页面上每个监听层都长期跑 MutationObserver。
   */
  mutationObserver = new MutationObserver(() => {
    const current = activeHost.value;
    if (!current) return;
    if (!hostAvailable(current)) return close(true);
    const next = resolveHost(current);
    if (!next) return close();
    const nextId = current.dataset.itemTooltipId ?? null;
    if (nextId !== activeId) {
      activeId = nextId;
      activeItem.value = next;
      syncAria();
    } else if (activeItem.value?.name !== next.name) {
      activeItem.value = next;
    }
  });
  mutationObserver.observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [
      "data-item-tooltip-id",
      "disabled",
      "inert",
      "aria-disabled",
    ],
  });

  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", onWindowResize);
  document.addEventListener("keydown", onHostKeydown, true);
}

function onWindowResize() {
  close();
}

function stopObservers() {
  mutationObserver?.disconnect();
  mutationObserver = null;
  intersectionObserver?.disconnect();
  intersectionObserver = null;
  window.removeEventListener("scroll", onScroll, true);
  window.removeEventListener("resize", onWindowResize);
  document.removeEventListener("keydown", onHostKeydown, true);
}

watch(open, (value) => {
  if (value) startObservers();
  else stopObservers();
});

/* 面板内容可能在打开后变化；同步 ARIA 与 Tab 顺序 */
watch(activeItem, () => {
  if (!open.value) return;
  void nextTick(() => {
    syncAria();
    restorePanelTabStops();
  });
});

/* --- 生命周期 ------------------------------------------------------ */

function bindMedia() {
  if (typeof window === "undefined") return;
  if (!props.disableOnMobile) {
    mediaMatches.value = true;
    return;
  }
  const query = window.matchMedia(
    "(min-width: 768px) and (hover: hover) and (pointer: fine)",
  );
  mediaMatches.value = query.matches;
  const onChange = (event: MediaQueryListEvent) => {
    mediaMatches.value = event.matches;
    if (!event.matches) close();
  };
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

watch(
  () => props.disableOnMobile,
  (_value, _old, onCleanup) => {
    const cleanup = bindMedia();
    if (cleanup) onCleanup(cleanup);
  },
  { immediate: true },
);

function bindEvents() {
  if (listening || typeof document === "undefined") return;
  listening = true;
  document.addEventListener("pointerover", onPointerOver);
  document.addEventListener("pointerout", onPointerOut);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
}

function unbindEvents() {
  if (!listening) return;
  listening = false;
  document.removeEventListener("pointerover", onPointerOver);
  document.removeEventListener("pointerout", onPointerOut);
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", onFocusOut);
}

watch(
  enabled,
  (value) => {
    if (value) bindEvents();
    else {
      unbindEvents();
      close();
    }
  },
  { immediate: true },
);

/* 监听范围换掉后，当前锚点可能已经不在范围里 */
watch(scope, () => {
  if (activeHost.value && !inScope(activeHost.value)) close();
});

/* 使用方换了数据（例如 ItemHoverCard 的 item prop）时，重新解析当前宿主 */
watch(
  () => props.resolveItem,
  () => {
    const host = activeHost.value;
    if (!host) return;
    const next = resolveHost(host);
    if (!next) close();
    else activeItem.value = next;
  },
);

/* 打开/关闭对外报一次，带当前 itemId；等待打开时不要反复报 false */
let lastEmittedOpen = false;
let lastEmittedId: string | null = null;
watch(
  () => [open.value, activeHost.value?.dataset.itemTooltipId ?? null] as const,
  ([isOpen, itemId]) => {
    const nextId = isOpen ? itemId : null;
    if (isOpen === lastEmittedOpen && nextId === lastEmittedId) return;
    lastEmittedOpen = isOpen;
    lastEmittedId = nextId;
    emit("openChange", isOpen, nextId);
  },
  { flush: "post" },
);

onBeforeUnmount(() => {
  clearTimers();
  stopObservers();
  unbindEvents();
  restoreAria();
});

/* reka-ui 的气泡层自己处理 Esc；这里先把焦点还回去，避免焦点落在 body */
function onPanelEscape(event: KeyboardEvent) {
  event.preventDefault();
  close(true);
}
</script>

<template>
  <HoverCardRoot
    :open="open"
    @update:open="(value) => { if (!value) close(); }"
  >
    <HoverCardPortal :to="portalTarget">
      <HoverCardContent
        v-if="open && activeItem && activeHost"
        :reference="activeHost"
        side="right"
        align="start"
        :side-offset="gap"
        :avoid-collisions="true"
        :collision-padding="8"
        class="ef-item-hover-content"
        :class="className"
        :style="contentStyle"
        @escape-key-down="onPanelEscape"
      >
        <div
          :id="panelId"
          ref="panelRef"
          class="ef-item-hover-panel"
          role="dialog"
          :aria-label="activeItem.name"
          data-item-tooltip-panel
        >
          <ItemTooltipCard v-bind="cardProps" :item="activeItem" />
        </div>
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

<style scoped lang="scss">
/* 面板本身透明：详情卡自己带底与阴影 */
.ef-item-hover-content {
  z-index: var(--ef-z-overlay, 300);
  max-width: calc(100vw - 1rem);
  outline: none;
}

/* 面板限高并自己滚；滚轮不传给背后的页面 */
.ef-item-hover-panel {
  width: 100%;
  max-height: calc(100dvh - 1rem);
  margin: 0;
  padding: 0;
  border: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  background: transparent;
  text-align: left;
}

.ef-item-hover-panel:focus-visible {
  outline: 2px solid var(--ef-accent-ink, #fffa00);
  outline-offset: 2px;
}
</style>
