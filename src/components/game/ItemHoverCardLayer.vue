<script lang="ts">
/*
 * ItemHoverCardLayer 的公开类型。
 *
 * 这一层不渲染触发元素：它在 DOM 里找带 data-item-tooltip-id 的宿主，
 * 用 resolveItem 取数据，再用 reka-ui 的 HoverCard 负责定位、碰撞与退场。
 */
import type { Ref, StyleValue } from "vue";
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
  /**
   * root 的显式别名；可传元素，也可直接传模板 ref 对象。
   * 传了但还没挂载（null）时一个宿主都不接受。
   */
  rootRef?:
    | HTMLElement
    | Document
    | Ref<HTMLElement | Document | null>
    | null;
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
  /** 追加到面板（详情卡容器）上的类名。 */
  className?: string;
  /** 追加到定位层上的样式；与 width 同时出现时以这里的 width 为准。 */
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
 *   - ↑↓ 在宿主上按 ↓ 进入面板第一个链接；Tab 从宿主穿过面板再回到宿主之后；
 *     Esc 关闭并把焦点还给宿主。
 *   - 宿主被移除、禁用、inert，或 data-item-tooltip-id 变了，都会当场处理。
 *   - rootRef 可传元素或模板 ref 对象；传了但没挂载时一个宿主都不接受。
 *
 * 定位与碰撞交给 reka-ui HoverCard；延迟与 DOM 代理由本组件管理，
 * 因为一个监听层要服务网格里的很多宿主，不能给每个宿主挂一个 HoverCard。
 */
import {
  computed,
  isRef,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { HoverCardContent, HoverCardPortal, HoverCardRoot } from "reka-ui";
import { usePortalScope } from "../../composables/usePortalScope";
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

/*
 * 监听范围：rootRef 优先；两个 prop 都没传才是整份 document。
 * 传了但还没挂载（null）时一个宿主都不接受，避免根为空时监听全页。
 */
const scope = computed<HTMLElement | Document | null>(() => {
  const explicit = props.rootRef;
  if (explicit !== undefined)
    return isRef(explicit) ? explicit.value : explicit;
  return props.root ?? null;
});

const documentWide = computed(
  () => props.root === undefined && props.rootRef === undefined,
);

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

/* 面板 Portal 到 body 后仍继承触发处的局部主题与 data-choice */
const { anchorRef: setPortalAnchor, portalRef: setPortalTheme } =
  usePortalScope();

function applyPortalScope(node: Element | ComponentPublicInstance | null) {
  const element = node instanceof Element ? node : node?.$el;
  if (element instanceof HTMLElement) setPortalTheme(element);
}

/*
 * width 先写、使用方 style 后写：与参考的 { width, ...style } 一致，
 * 同时传两者时 style.width 胜出。
 */
const positionerStyle = computed(() => [
  { width: typeof props.width === "number" ? `${props.width}px` : props.width },
  props.style,
]);

/*
 * reka-ui 把 HoverCardContent 的 class/style 合并到里层 Popup，
 * 真正的定位容器是外层 [data-reka-popper-content-wrapper]。
 * 参考把位置样式放在 Positioner 上，这里在内容挂载后把类名与 style
 * 同步到 wrapper；style 变化时重写，卸载时由 wrapper 一起回收。
 */
const positionerEl = ref<HTMLElement | null>(null);
let appliedPositionerProps: string[] = [];
let forcePositionerMinWidth = true;
let positionerObserver: MutationObserver | null = null;

/* 数字值只有这些属性不加 px；与 Vue 的 style 行为保持一致 */
const UNITLESS_STYLE = new Set([
  "animationIterationCount",
  "borderImageOutset",
  "borderImageSlice",
  "borderImageWidth",
  "columnCount",
  "fillOpacity",
  "flex",
  "flexGrow",
  "flexShrink",
  "floodOpacity",
  "fontWeight",
  "gridArea",
  "gridColumn",
  "gridColumnEnd",
  "gridColumnStart",
  "gridRow",
  "gridRowEnd",
  "gridRowStart",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "stopOpacity",
  "strokeDasharray",
  "strokeDashoffset",
  "strokeMiterlimit",
  "strokeOpacity",
  "strokeWidth",
  "tabSize",
  "widows",
  "zIndex",
  "zoom",
]);

function cssPropertyName(name: string) {
  if (name.startsWith("--")) return name;
  return name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

/* StyleValue 可能是字符串、数组或对象；统一成可写进 CSSStyleDeclaration 的键值 */
function stylePairs(value: StyleValue | undefined): Array<[string, string]> {
  if (!value) return [];
  if (typeof value === "string") {
    if (typeof document === "undefined") return [];
    const probe = document.createElement("span");
    probe.setAttribute("style", value);
    return Array.from(probe.style).map((name) => [
      name,
      probe.style.getPropertyValue(name),
    ]);
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => stylePairs(item as StyleValue));
  }
  return Object.entries(value).flatMap(([name, raw]) => {
    if (raw == null) return [];
    const property = cssPropertyName(name);
    const text =
      typeof raw === "number" &&
      raw !== 0 &&
      !name.startsWith("--") &&
      !UNITLESS_STYLE.has(name)
        ? `${raw}px`
        : String(raw);
    return [[property, text] as [string, string]];
  });
}

function applyPositionerStyle() {
  const wrapper = positionerEl.value;
  if (!wrapper) return;
  const next = new Map<string, string>();
  for (const [name, value] of stylePairs(positionerStyle.value as StyleValue))
    next.set(name, value);

  /* 只撤销上一轮由本组件写进去的属性，不动 reka 的 position/transform */
  for (const name of appliedPositionerProps) {
    if (!next.has(name)) wrapper.style.removeProperty(name);
  }
  for (const [name, value] of next) wrapper.style.setProperty(name, value);
  appliedPositionerProps = [...next.keys()];

  /*
   * reka 每次定位都会重写 wrapper 的 min-width:max-content，会顶掉 max-width。
   * 使用方没显式给 min-width 时，跟着它改回 0；显式给了就尊重使用方。
   */
  forcePositionerMinWidth = !next.has("min-width");
  if (forcePositionerMinWidth) wrapper.style.minWidth = "0";
}

/* 只观察定位 wrapper 自己的 style；set 到 0 后不会再触发，不会自激 */
function watchPositioner(wrapper: HTMLElement | null) {
  positionerObserver?.disconnect();
  positionerObserver = null;
  if (!wrapper || !forcePositionerMinWidth) return;
  positionerObserver = new MutationObserver(() => {
    if (forcePositionerMinWidth && wrapper.style.minWidth !== "0")
      wrapper.style.minWidth = "0";
  });
  positionerObserver.observe(wrapper, { attributes: true, attributeFilter: ["style"] });
}

function setContentRef(node: Element | ComponentPublicInstance | null) {
  applyPortalScope(node);
  const element = node instanceof Element ? node : node?.$el;
  const wrapper =
    element instanceof HTMLElement
      ? element.closest<HTMLElement>("[data-reka-popper-content-wrapper]")
      : null;
  positionerEl.value = wrapper;
  if (!wrapper) {
    appliedPositionerProps = [];
    watchPositioner(null);
    return;
  }
  wrapper.classList.add("ef-item-hover-positioner");
  applyPositionerStyle();
  watchPositioner(wrapper);
}

watch(
  positionerStyle,
  () => {
    applyPositionerStyle();
    watchPositioner(positionerEl.value);
  },
  { deep: true },
);

let openTimer: number | undefined;
let closeTimer: number | undefined;
let activeId: string | null = null;
let dismissed: HTMLElement | null = null;
let focusedTrigger: HTMLElement | null = null;
/* 最后一次落在宿主里的指针/焦点目标，DOM 变动时用它判断宿主是否还有效 */
let activeTarget: EventTarget | null = null;
/* 指针当前真正所在的位置；跨过面板间隙时靠它判断是否已离开 */
let pointerTarget: EventTarget | null = null;
let listeningDoc: Document | null = null;

/* --- 基础工具 ------------------------------------------------------ */

/* 事件、观察器都挂在 root 所属的 document 上；root 是 Document 时用它自己 */
function scopeDocument(): Document | null {
  if (typeof document === "undefined") return null;
  const root = scope.value;
  if (!root) return document;
  if (root.nodeType === Node.DOCUMENT_NODE) return root as Document;
  return (root as HTMLElement).ownerDocument ?? document;
}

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

/* 面板和当前宿主都算“里面”：指针在两者之间移动不该触发关闭 */
function inside(node: EventTarget | null) {
  return inPanel(node) || inHost(node);
}

function inScope(host: HTMLElement) {
  if (documentWide.value) return true;
  const root = scope.value;
  return Boolean(root?.contains(host));
}

/** 宿主要能打开：还在文档里，没被禁用，且真的带 id。 */
function hostAvailable(host: HTMLElement | null): host is HTMLElement {
  if (!host?.isConnected) return false;
  if (host.closest("[inert], [aria-disabled='true'], :disabled")) return false;
  return Boolean(host.dataset.itemTooltipId);
}

/*
 * 指针/焦点是否还归当前宿主：目标自身或祖先被禁用、inert、aria-disabled，
 * 移出 root，或出现更近的嵌套宿主，都算离开（对齐参考的 hostOf）。
 * 这里不解析数据：数据暂时为空仍保持 close() 而不是 dismiss() 的语义。
 */
function targetStillInHost(host: HTMLElement, target: EventTarget | null) {
  if (!host.isConnected || !hostAvailable(host) || !inScope(host)) return false;
  if (!(target instanceof Node) || !host.contains(target)) return false;
  const element =
    target instanceof Element ? target : target.parentElement;
  if (!element) return true;
  if (element.closest("[inert], [aria-disabled='true'], :disabled")) return false;
  return element.closest("[data-item-tooltip-id]") === host;
}

function resolveHost(host: HTMLElement): ItemTooltipItem | null {
  const id = host.dataset.itemTooltipId;
  if (!id) return null;
  return props.resolveItem(id, host) ?? null;
}

/* 同名物品的稀有度/图标/描述也可能变；整份比较，避免只比 name 漏刷新 */
function itemSignature(value: ItemTooltipItem | null) {
  return value ? JSON.stringify(value) : "";
}

/** 指针/焦点事件的目标往上找到最近的宿主；面板内部一律不算。 */
function hostOf(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element) || inPanel(target)) return null;
  if (target.closest("[inert], [aria-disabled='true'], :disabled")) return null;
  const host = target.closest<HTMLElement>("[data-item-tooltip-id]");
  if (!host || !inScope(host) || !hostAvailable(host)) return null;
  return resolveHost(host) ? host : null;
}

function cancelOpen() {
  if (openTimer === undefined) return;
  const win = (activeHost.value?.ownerDocument ?? scopeDocument())?.defaultView;
  win?.clearTimeout(openTimer);
  openTimer = undefined;
}

function cancelClose() {
  if (closeTimer === undefined) return;
  const win = (activeHost.value?.ownerDocument ?? scopeDocument())?.defaultView;
  win?.clearTimeout(closeTimer);
  closeTimer = undefined;
}

/* 待开与待关一起清：参考的 cancel() 在移出、换宿主、关闭时都清两个计时器 */
function cancelTimers() {
  cancelOpen();
  cancelClose();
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
  const focused = host.ownerDocument.activeElement;
  /*
   * 焦点已经进面板：关联留在真正触发面板的宿主子元素上。
   * 面板挂载、数据刷新、鼠标扫回宿主都不该把 ARIA 搬回 wrapper。
   */
  if (inPanel(focused) && ariaTarget?.isConnected && host.contains(ariaTarget))
    return;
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

function clearDismissed(target: EventTarget | null, next: EventTarget | null) {
  if (
    target instanceof Node &&
    dismissed?.contains(target) &&
    !(next instanceof Node && dismissed.contains(next))
  )
    dismissed = null;
}

/*
 * 指针/焦点离开宿主或面板。落点在两者之内时只撤销待关；
 * 真正离开时先清掉待开计时器，再排 160ms 关闭——
 * 180ms 内划走不会先弹一张卡再收掉。
 */
function leave() {
  if (inside(pointerTarget) || inside(scopeDocument()?.activeElement ?? null)) {
    cancelClose();
    return;
  }
  cancelTimers();
  if (!activeHost.value) return;
  const win = activeHost.value.ownerDocument.defaultView ?? window;
  closeTimer = win.setTimeout(close, Math.max(0, props.closeDelay));
}

function scheduleOpen(host: HTMLElement, delay: number, target: EventTarget | null) {
  if (!enabled.value) return;
  /* 刚用 Esc 收起、焦点被还回来的宿主，不要因为 focusin 又立刻弹开 */
  if (host === dismissed) return;
  dismissed = null;
  /* 从面板跨过 8px 间隙回到宿主时，待关计时器要在这里撤销 */
  cancelClose();

  const switched = host !== activeHost.value;
  if (!switched && open.value) {
    activeTarget = target;
    const nextId = host.dataset.itemTooltipId ?? null;
    if (nextId !== activeId) {
      activeId = nextId;
      const next = resolveHost(host);
      if (!next) return dismiss(true);
      activeItem.value = next;
    } else {
      const next = resolveHost(host);
      if (next) activeItem.value = next;
    }
    syncAria();
    return;
  }
  /* 同一宿主里跨子元素时保留原截止时间，不重新数 180ms */
  if (!switched && openTimer !== undefined && delay > 0) {
    activeTarget = target;
    return;
  }

  /*
   * 换宿主时旧面板立即失效：ARIA 要当场还给旧宿主，
   * 不能等新宿主 180ms 后打开才搬走（新宿主解析为空就永远搬不走）。
   */
  if (switched) {
    restoreAria();
    open.value = false;
  }

  cancelTimers();
  activeHost.value = host;
  activeId = host.dataset.itemTooltipId ?? null;
  activeTarget = target;
  activeItem.value = resolveHost(host);
  open.value = false;
  /* Portal 的主题/符号方案跟着当前触发元素走 */
  setPortalAnchor(host);
  /* 待开阶段也要看文档变动、滚动和 resize */
  startPendingWatch();
  if (!activeItem.value) return;

  const win = host.ownerDocument.defaultView ?? window;
  openTimer = win.setTimeout(
    () => {
      openTimer = undefined;
      if (activeHost.value !== host) return;
      /* 180ms 内指针/焦点必须还落在同一宿主上，且宿主没被禁用 */
      const stillHere = activeTarget ?? host;
      if (!targetStillInHost(host, stillHere)) return close();
      const next = resolveHost(host);
      /* 数据暂时为空只收面板，不记 dismissed：恢复后同宿主还要能重开 */
      if (!next) return close();
      activeItem.value = next;
      activeId = host.dataset.itemTooltipId ?? null;
      open.value = true;
      /* 等面板真正挂上再写 aria-controls / aria-expanded */
      void nextTick(() => {
        syncAria();
        restorePanelTabStops();
        installTabRelay();
      });
    },
    Math.max(0, delay),
  );
}

/*
 * 关闭。restoreFocus 只给 Esc / 宿主失效这类“面板主动收”用：
 * 焦点还在面板里时，优先还给最初聚焦的宿主子元素，
 * 它不可用了就找下一个可用子元素，避免焦点掉到 <body>。
 */
function close(restoreFocus = false) {
  const host = activeHost.value;
  const doc = host?.ownerDocument ?? scopeDocument();
  const panelHasFocus = Boolean(
    panelRef.value && doc && panelRef.value.contains(doc.activeElement),
  );
  const restore =
    restoreFocus && panelHasFocus && host ? findRestoreTarget(host) : null;

  cancelTimers();
  removeTabRelay();
  open.value = false;
  activeHost.value = null;
  activeItem.value = null;
  activeId = null;
  activeTarget = null;
  focusedTrigger = null;
  restoreAria();
  stopPendingWatch();

  if (restore?.isConnected) restore.focus({ preventScroll: true });
}

function available(node: HTMLElement | null): node is HTMLElement {
  return Boolean(
    node?.isConnected &&
      !node.closest("[hidden], [inert], [aria-disabled='true'], :disabled"),
  );
}

function findRestoreTarget(host: HTMLElement): HTMLElement | null {
  if (focusedTrigger && available(focusedTrigger) && host.contains(focusedTrigger))
    return focusedTrigger;
  const focusables = Array.from(
    host.querySelectorAll<HTMLElement>(
      "a[href],button:not(:disabled),[tabindex='0']",
    ),
  );
  const first = focusables.find(available);
  if (first) return first;
  if (available(host) && host.matches("a[href],button,[tabindex]")) return host;
  /* 宿主自己不可用（禁用/inert）时，接给文档顺序里的下一个可聚焦项 */
  if (!available(host)) {
    const next = nextTabbableAfter(host);
    if (next) return next;
  }
  const dialog = host.closest<HTMLElement>("[role='dialog']");
  return available(dialog) ? dialog : null;
}

/* 面板主动收：记下宿主，指针/焦点离开前不再因 focusin 重开 */
function dismiss(restoreFocus = false) {
  dismissed = activeHost.value;
  close(restoreFocus);
}

/* 面板打开后从宿主按 ↓ 进第一个可聚焦项；Tab 无落点时先收掉 */
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  if (!open.value || !activeHost.value) return;
  if (inPanel(event.target) || !inHost(event.target)) return;

  const first = firstFocusable();

  if (event.key === "ArrowDown") {
    if (!first) return;
    event.preventDefault();
    first.focus({ preventScroll: true });
    return;
  }

  /*
   * 面板里没有可聚焦项时，Tab 前先同步隐藏面板。
   * close() 的卸载要等下一帧，浏览器会在卸载前把焦点带进面板，
   * 先隐藏才能让这一次 Tab 正常落到页面里的下一个元素。
   */
  if (event.key === "Tab" && !first) {
    if (panelRef.value) panelRef.value.style.display = "none";
    close();
  }
}

const PANEL_TABBABLES =
  "a[href],button:not(:disabled),[tabindex],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[contenteditable]:not([contenteditable='false'])";
const TABBABLE_SELECTOR =
  "a[href],button:not(:disabled),[tabindex='0'],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[contenteditable]:not([contenteditable='false'])";
const GUARD_ATTR = "data-item-hover-guard";

function firstFocusable() {
  return (
    Array.from(
      panelRef.value?.querySelectorAll<HTMLElement>(
        "a[href],button:not(:disabled),[tabindex='0']",
      ) ?? [],
    ).find((node) => !node.hasAttribute(GUARD_ATTR)) ?? null
  );
}

/*
 * reka-ui 的 HoverCard 会把面板里所有可聚焦元素设成 tabindex=-1，
 * 这是它“悬停卡不进 Tab 顺序”的默认。设计规范允许用 ↓ 进入、Tab 穿过，
 * 这里按挂载时记下的原值还原：链接、按钮和自定义 [tabindex] 都还原，
 * 原本就是 -1 的保持不动。
 */
let panelTabStops = new WeakMap<HTMLElement, string | null>();
let tabStopsPanel: HTMLElement | null = null;

/* ref 回调在内容 onMounted（reka 改写 tabindex）之前跑，先记原值 */
function setPanelRef(node: Element | ComponentPublicInstance | null) {
  /* 模板 ref 可能落到组件实例上，先解包 $el 再当锚点 */
  const element = node instanceof Element ? node : node?.$el;
  const panel = element instanceof HTMLElement ? element : null;
  panelRef.value = panel;
  if (!panel) {
    tabStopsPanel = null;
    panelTabStops = new WeakMap();
    return;
  }
  /* 同一个面板的后续 patch 不再重记，免得把 reka 写过的 -1 当成原值 */
  if (panel === tabStopsPanel) return;
  tabStopsPanel = panel;
  panelTabStops = new WeakMap();
  panel.querySelectorAll<HTMLElement>(PANEL_TABBABLES).forEach((tabStop) => {
    panelTabStops.set(tabStop, tabStop.getAttribute("tabindex"));
  });
}

function restorePanelTabStops() {
  panelRef.value
    ?.querySelectorAll<HTMLElement>(PANEL_TABBABLES)
    .forEach((node) => {
      if (node.getAttribute("tabindex") !== "-1") return;
      if (!panelTabStops.has(node)) return;
      const original = panelTabStops.get(node) ?? null;
      if (original === null) node.removeAttribute("tabindex");
      else node.setAttribute("tabindex", original);
    });
}

/* --- Tab 接力 ------------------------------------------------------ */

/*
 * 面板 Portal 到 body/对话框末尾，Tab 从宿主出发会落到页面下一个控件。
 * 在宿主后面放一个 1px 的接力位：它一拿到焦点就把焦点交给面板第一项；
 * 面板首尾各放一个反向接力位，Shift+Tab / Tab 走出面板时回到宿主前后。
 * 与参考的 FloatingPortal 接力占位同一种做法。
 */
let relayLead: HTMLElement | null = null;

function makeGuard(doc: Document, name: string) {
  const node = doc.createElement("span");
  node.tabIndex = 0;
  node.setAttribute(GUARD_ATTR, name);
  node.setAttribute("aria-hidden", "true");
  node.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;";
  return node;
}

function installTabRelay() {
  const host = activeHost.value;
  const parent = host?.parentNode ?? null;
  if (!host || !parent || !firstFocusable()) {
    removeTabRelay();
    return;
  }
  if (relayLead?.isConnected && relayLead.previousSibling === host) return;
  removeTabRelay();
  const lead = makeGuard(host.ownerDocument, "lead");
  lead.addEventListener("focus", () => {
    const target = firstFocusable();
    if (target) target.focus({ preventScroll: true });
    else removeTabRelay();
  });
  parent.insertBefore(lead, host.nextSibling);
  relayLead = lead;
}

function removeTabRelay() {
  relayLead?.remove();
  relayLead = null;
}

/* 文档顺序里宿主前一个 / 后一个可 Tab 的元素，跳过面板和接力位 */
function previousTabbableBefore(host: HTMLElement) {
  let previous: HTMLElement | null = null;
  for (const node of host.ownerDocument.querySelectorAll<HTMLElement>(
    TABBABLE_SELECTOR,
  )) {
    if (panelRef.value?.contains(node) || node.hasAttribute(GUARD_ATTR))
      continue;
    if (host.contains(node) || !available(node)) continue;
    if (host.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING)
      previous = node;
    else break;
  }
  return previous;
}

function nextTabbableAfter(host: HTMLElement) {
  for (const node of host.ownerDocument.querySelectorAll<HTMLElement>(
    TABBABLE_SELECTOR,
  )) {
    if (panelRef.value?.contains(node) || node.hasAttribute(GUARD_ATTR))
      continue;
    if (host.contains(node) || !available(node)) continue;
    if (host.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
      return node;
  }
  return null;
}

/* Shift+Tab 从面板第一项退回进入面板前的宿主子元素（没有就退回宿主之前） */
function focusHostEntry(host: HTMLElement) {
  if (
    focusedTrigger &&
    available(focusedTrigger) &&
    host.contains(focusedTrigger)
  ) {
    focusedTrigger.focus({ preventScroll: true });
    return;
  }
  if (available(host) && host.matches(TABBABLE_SELECTOR)) {
    host.focus({ preventScroll: true });
    return;
  }
  previousTabbableBefore(host)?.focus({ preventScroll: true });
}

function onPanelStartFocus() {
  const host = activeHost.value;
  if (!host) return;
  focusHostEntry(host);
}

/* Tab 从面板最后一项离开：先落到宿主后面的控件，再收起面板 */
function onPanelEndFocus() {
  const host = activeHost.value;
  if (!host) return;
  const next = nextTabbableAfter(host);
  close();
  next?.focus({ preventScroll: true });
}

/* --- 指针与焦点代理 ------------------------------------------------ */

function onPointerOver(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  pointerTarget = event.target;
  if (inPanel(event.target)) {
    cancelTimers();
    return;
  }
  const host = hostOf(event.target);
  if (host) scheduleOpen(host, props.openDelay, event.target);
}

function onPointerOut(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  pointerTarget = event.relatedTarget;
  clearDismissed(event.target, event.relatedTarget);
  if (!activeHost.value) return;
  if (inside(event.target) && !inside(event.relatedTarget)) leave();
}

function onFocusIn(event: FocusEvent) {
  if (inPanel(event.target)) {
    /* 焦点进面板只撤销待关；ARIA 继续留在最后聚焦的宿主子元素上 */
    cancelTimers();
    return;
  }
  const host = hostOf(event.target);
  if (host) {
    focusedTrigger =
      event.target instanceof HTMLElement ? event.target : host;
    scheduleOpen(host, 0, event.target);
  }
}

function onFocusOut(event: FocusEvent) {
  clearDismissed(event.target, event.relatedTarget);
  if (!activeHost.value) return;
  if (inside(event.target) && !inside(event.relatedTarget)) leave();
}

/*
 * 参考在 outside-press 时立即收起，不等 160ms；鼠标和触摸都走 pointerdown。
 * 面板内按下不算，避免点链接/滚动条时把面板收掉。
 */
function onPointerDownOutside(event: PointerEvent) {
  if (!activeHost.value || event.defaultPrevented) return;
  if (inside(event.target)) return;
  dismiss();
}

function onScroll(event: Event) {
  if (activeHost.value && !inPanel(event.target)) close();
}

function onWindowResize() {
  close();
}

/* --- 待开 / 打开后的观察者 ------------------------------------------ */

let mutationObserver: MutationObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let watchedDocument: Document | null = null;
let watching = false;

function startPendingWatch() {
  if (watching) return;
  const doc = scopeDocument();
  if (!doc) return;
  watching = true;
  watchedDocument = doc;

  /*
   * 从指针进入宿主那一刻就看文档变动：待开的 180ms 里宿主可能被移走、
   * 被禁用或换 id，不能等面板打开才发现。
   */
  mutationObserver = new MutationObserver(() => {
    const current = activeHost.value;
    if (!current) return;
    const target = activeTarget ?? current;
    /* 宿主被移除/禁用/inert：当场收，并压住焦点回落后立刻重开 */
    if (!targetStillInHost(current, target)) return dismiss(true);
    if (!open.value) return;

    const nextId = current.dataset.itemTooltipId ?? null;
    if (nextId !== activeId) {
      /* 宿主换了 id：按参考 dismiss(true)，新数据为空也保持收起 */
      const next = resolveHost(current);
      if (!next) return dismiss(true);
      activeId = nextId;
      activeItem.value = next;
      syncAria();
      return;
    }

    const next = resolveHost(current);
    /* 同一宿主数据暂时为空：只收面板并归还焦点，不记 dismissed */
    if (!next) return close(true);
    if (itemSignature(activeItem.value) !== itemSignature(next))
      activeItem.value = next;
  });
  mutationObserver.observe(doc, {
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

  const win = doc.defaultView;
  win?.addEventListener("scroll", onScroll, true);
  win?.addEventListener("resize", onWindowResize);
}

function stopPendingWatch() {
  if (!watching) return;
  watching = false;
  mutationObserver?.disconnect();
  mutationObserver = null;
  watchedDocument?.defaultView?.removeEventListener("scroll", onScroll, true);
  watchedDocument?.defaultView?.removeEventListener("resize", onWindowResize);
  watchedDocument = null;
}

/* 滚出视口只在打开后观察：它决定面板还该不该留在屏幕上 */
function startIntersection() {
  const host = activeHost.value;
  if (!host || typeof IntersectionObserver === "undefined") return;
  intersectionObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => !entry.isIntersecting)) close();
  });
  intersectionObserver.observe(host);
}

function stopIntersection() {
  intersectionObserver?.disconnect();
  intersectionObserver = null;
}

watch(open, (value) => {
  if (value) startIntersection();
  else {
    stopIntersection();
    removeTabRelay();
  }
});

/* 面板内容是异步挂载的；它一出现就补 ARIA 和 Tab 顺序 */
watch(
  panelRef,
  (element) => {
    if (!element) return;
    void nextTick(() => {
      syncAria();
      restorePanelTabStops();
      installTabRelay();
    });
  },
  { flush: "post" },
);

/* 面板内容可能在打开后变化；同步 ARIA 与 Tab 顺序 */
watch(activeItem, () => {
  if (!open.value) return;
  void nextTick(() => {
    syncAria();
    restorePanelTabStops();
    installTabRelay();
  });
});

/* --- 生命周期 ------------------------------------------------------ */

function bindMedia() {
  if (typeof window === "undefined") return;
  if (!props.disableOnMobile) {
    mediaMatches.value = true;
    return;
  }
  const win = scopeDocument()?.defaultView ?? window;
  const query = win.matchMedia(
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
  [() => props.disableOnMobile, scope],
  (_value, _old, onCleanup) => {
    const cleanup = bindMedia();
    if (cleanup) onCleanup(cleanup);
  },
  { immediate: true },
);

function bindEvents() {
  if (listeningDoc || !enabled.value) return;
  const doc = scopeDocument();
  if (!doc) return;
  listeningDoc = doc;
  doc.addEventListener("pointerover", onPointerOver);
  doc.addEventListener("pointerout", onPointerOut);
  doc.addEventListener("pointerdown", onPointerDownOutside);
  doc.addEventListener("focusin", onFocusIn);
  doc.addEventListener("focusout", onFocusOut);
  /* 冒泡阶段：子控件先处理方向键/Esc，本层不截胡 */
  doc.addEventListener("keydown", onKeydown);
}

function unbindEvents() {
  if (!listeningDoc) return;
  listeningDoc.removeEventListener("pointerover", onPointerOver);
  listeningDoc.removeEventListener("pointerout", onPointerOut);
  listeningDoc.removeEventListener("pointerdown", onPointerDownOutside);
  listeningDoc.removeEventListener("focusin", onFocusIn);
  listeningDoc.removeEventListener("focusout", onFocusOut);
  listeningDoc.removeEventListener("keydown", onKeydown);
  listeningDoc = null;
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

/* 监听范围换掉后，当前锚点可能已经不在范围里；事件改挂新的 document */
watch(scope, () => {
  if (activeHost.value && !inScope(activeHost.value)) close();
  else if (watching) {
    /* 观察器也要跟着换到新 root 所属的 document */
    stopPendingWatch();
    startPendingWatch();
  }
  unbindEvents();
  bindEvents();
});

/* 使用方换了数据（例如 ItemHoverCard 的 item prop）时，重新解析当前宿主 */
watch(
  () => props.resolveItem,
  () => {
    const host = activeHost.value;
    if (!host) return;
    const next = resolveHost(host);
    /* 数据暂时为空只收面板并归还焦点，不记 dismissed，恢复后同宿主还能重开 */
    if (!next) close(true);
    else activeItem.value = next;
  },
);

/* 打开/关闭对外报一次，带当前 itemId；等待打开时不要反复报 false */
let lastEmittedOpen: boolean | null = null;
let lastEmittedId: string | null = null;

function reportOpenChange(isOpen: boolean, itemId: string | null) {
  if (isOpen === lastEmittedOpen && itemId === lastEmittedId) return;
  lastEmittedOpen = isOpen;
  lastEmittedId = itemId;
  emit("openChange", isOpen, itemId);
}

/* 参考挂载后立即报一次“已关闭”，消费者可以拿它初始化状态 */
onMounted(() => {
  if (!open.value) reportOpenChange(false, null);
});

watch(
  () => [open.value, activeHost.value?.dataset.itemTooltipId ?? null] as const,
  ([isOpen, itemId]) => {
    reportOpenChange(isOpen, isOpen ? itemId : null);
  },
  { flush: "post" },
);

onBeforeUnmount(() => {
  cancelTimers();
  removeTabRelay();
  stopPendingWatch();
  stopIntersection();
  unbindEvents();
  restoreAria();
  watchPositioner(null);
});

/* reka-ui 的气泡层自己处理 Esc；这里先把焦点还回去，避免焦点落在 body */
function onPanelEscape(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  event.preventDefault();
  dismiss(true);
}
</script>

<template>
  <HoverCardRoot
    :open="open"
    @update:open="(value) => { if (!value) dismiss(); }"
  >
    <HoverCardPortal :to="portalTarget">
      <HoverCardContent
        v-if="open && activeItem && activeHost"
        as-child
        :ref="setContentRef"
        :reference="activeHost"
        side="right"
        align="start"
        :side-offset="gap"
        :avoid-collisions="true"
        :collision-padding="8"
        :align-flip="false"
        :prioritize-position="true"
        class="ef-item-hover-content"
        @escape-key-down="onPanelEscape"
      >
        <div
          :id="panelId"
          :ref="setPanelRef"
          class="ef-item-hover-panel"
          :class="className"
          role="dialog"
          :aria-label="activeItem.name"
          tabindex="-1"
          data-item-tooltip-panel
          :data-state="open ? 'open' : 'closed'"
        >
          <span
            class="ef-item-hover-guard"
            data-item-hover-guard="start"
            tabindex="0"
            aria-hidden="true"
            @focus="onPanelStartFocus"
          />
          <ItemTooltipCard v-bind="cardProps" :item="activeItem" />
          <span
            class="ef-item-hover-guard"
            data-item-hover-guard="end"
            tabindex="0"
            aria-hidden="true"
            @focus="onPanelEndFocus"
          />
        </div>
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

<style scoped lang="scss">
/*
 * reka 把类名和 style 落到里层 Popup，真正定位的是外层 wrapper；
 * 类名由脚本同步到 wrapper，面板默认值放进 :where()（特异性 0），
 * 使用方 className 的普通类选择器就能覆盖，不必提高权重。
 */
:global(.ef-item-hover-positioner) {
  z-index: var(--ef-z-overlay, 300);
  max-width: calc(100vw - 1rem);
}

:global(:where(.ef-item-hover-content)) {
  outline: none;
}

/* 面板限高并自己滚；滚轮不传给背后的页面 */
:global(:where(.ef-item-hover-panel)) {
  position: relative;
  z-index: var(--ef-z-overlay, 300);
  width: 100%;
  max-width: calc(100vw - 1rem);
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

:global(:where(.ef-item-hover-panel):focus-visible) {
  outline: 2px solid var(--ef-accent-ink, #fffa00);
  outline-offset: 2px;
}

/* Tab 接力位：不可见但可聚焦，只负责把焦点送进/送出面板 */
.ef-item-hover-guard {
  position: fixed;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
