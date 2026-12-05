<script lang="ts">
/*
 * 右键菜单：在一块区域上点右键（或按菜单键、触屏长按）时，出现在指针处。
 *
 * 用法：
 *   <ContextMenu>
 *     <template #trigger>
 *       <div class="area">在这块区域上点右键</div>
 *     </template>
 *     <DropdownMenuItem>复制链接</DropdownMenuItem>
 *     <DropdownMenuSeparator />
 *     <DropdownMenuItem tone="danger">撤回</DropdownMenuItem>
 *   </ContextMenu>
 *
 * 它只是捷径——里面的操作在页面上必须另有入口。
 */
export type ContextMenuVariant = "plain" | "strong";

export type ContextMenuProps = {
  /**
   * plain 跟随主题的面板，默认；strong 固定的深色面板。
   */
  variant?: ContextMenuVariant;
  /** 不再拦右键：回到浏览器自己的菜单 */
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useId,
  watch,
  type ComponentInternalInstance,
  type ComponentPublicInstance,
} from "vue";
import {
  ContextMenuContent,
  ContextMenuPortal,
  ContextMenuRoot,
  ContextMenuTrigger,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import {
  MENU_VARIANT_KEY,
  elementOf,
  useOverlayScope,
  type OverlayTheme,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuProps>(), {
  variant: "plain",
  disabled: false,
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

/* 菜单项是同一批子组件，仍然要知道面板变体 */
provide(MENU_VARIANT_KEY, computed(() => props.variant));

const triggerRef = ref<ComponentPublicInstance | null>(null);
const triggerEl = ref<HTMLElement | null>(null);

/*
 * 原生自定义元素：Reka 的 ContextMenuTrigger 把监听合并进触发插槽的 <slot>
 * 占位符；light DOM 解析后占位符被移除，真实触发区拿不到 contextmenu /
 * pointerdown，右键既不拦也不开菜单。这里认回宿主下那个带 slot="trigger"
 * 的子元素，自己补入口；Vue 入口里 forwarded 一直有效，不走这段。
 */
type ContextMenuInstance = ComponentInternalInstance & {
  isCE?: boolean;
  ce?: HTMLElement;
};

const instance = getCurrentInstance() as ContextMenuInstance | null;
const isCustomElement = Boolean(instance?.isCE);

function resolveTriggerElement(): HTMLElement | null {
  /* CE 下 triggerRef 指向 <slot> 占位符，插槽重投后会被换掉；以宿主下的真实子元素为准 */
  if (isCustomElement) {
    const slotted = instance?.ce?.querySelector<HTMLElement>(
      ':scope > [slot="trigger"]',
    );
    if (slotted) return slotted;
  }

  return elementOf(triggerRef.value);
}

function refreshTrigger() {
  const next = resolveTriggerElement();
  if (next !== triggerEl.value) triggerEl.value = next;
}

/* 原生入口：事件目标是宿主内的真实节点时，就地认下它，再绑状态 */
function adoptTrigger(target: EventTarget | null) {
  if (!(target instanceof Element) || !instance?.ce) return;

  const slotted = target.closest<HTMLElement>('[slot="trigger"]');
  if (slotted && instance.ce.contains(slotted)) {
    if (triggerEl.value !== slotted) triggerEl.value = slotted;
    return;
  }

  refreshTrigger();
}

const anchor = computed(() => triggerEl.value);
const { theme, choice, sync } = useOverlayScope(anchor);

/*
 * 页面级主题不抄到面板：Teleport 到 body 后它本来就继承 <html>，
 * 打开期间切主题也能跟着变。只有局部主题（反色块）才抄成固定值，
 * 和参考的 usePortalScope 一致。
 */
const scopedTheme = ref<OverlayTheme>();

/* 面板名称取触发元素的 id；触发区没有 id 时不写，和参考的 activeTriggerElement.id 一致 */
const triggerLabelId = ref<string>();

function syncTriggerLabel() {
  triggerLabelId.value = anchor.value?.id || undefined;
}

/* 触发处最近的主题开关就是 <html>（或没有）时，面板交给页面主题自己管 */
function followsPageTheme() {
  if (typeof document === "undefined") return true;

  const themed = anchor.value?.closest<HTMLElement>("[data-theme]") ?? null;
  return (
    !themed ||
    (themed === document.documentElement &&
      themed.getAttribute("data-theme") !== "inverse")
  );
}

function syncScope() {
  sync();
  syncTriggerLabel();
  scopedTheme.value = followsPageTheme() ? undefined : theme.value;
}

watch(anchor, syncScope, { immediate: true, flush: "post" });

/* 参考 Base UI 的长按延迟是 500ms，Reka 默认 700ms */
const PRESS_OPEN_DELAY = 500;

/*
 * Reka 的触屏长按只要收到 pointermove 就取消；参考给 10px 的自然抖动留了余量。
 * 这里不再拦事件的传播：移动照常到达触发区里的滑块、拖拽和全局监听，
 * 只额外记一条自己的计时线，Reka 被抖掉时由它补开。
 */
const LONG_PRESS_SLOP = 10;
let pressStart: { id: number; x: number; y: number } | null = null;
let pressTimer = 0;

/* 这次按下是鼠标还是触屏/笔；打开时消费一次，决定锚点 */
let pendingPointer: "mouse" | "touch" = "mouse";

/* 原生入口自己打开时记下的指针坐标；触屏长按也写这里 */
let openingPoint: { x: number; y: number } | undefined;

/* Reka 已经请求打开、但受控父组件还没把 open 传回来的那一小段时间 */
let openRequested = false;

/*
 * 参考给指针一个 10×10 的虚拟锚点、sideOffset=-5，菜单顶边落在指针下方 5px。
 * Reka 的鼠标路径自己就有零尺寸锚点，只有触屏（我们的长按）需要补这块尺寸。
 */
const SIDE_OFFSET = -5;
const TOUCH_ANCHOR_SIZE = 10;

const point = ref<{ x: number; y: number }>();
const openedByTouch = ref(false);

/* 按下期间给触发区一个 data-pressed 钩子，和参考的 data-pressed 对应 */
const pressing = ref(false);

const menuReference = computed(() => {
  const origin = openedByTouch.value ? point.value : openingPoint;
  if (!origin) return undefined;

  const { x, y } = origin;
  /* 触屏给 10×10，鼠标给零尺寸：和参考的锚点几何一致 */
  const size = openedByTouch.value ? TOUCH_ANCHOR_SIZE : 0;

  /* 只实现 floating-ui 读取的几个字段；虚拟锚点没有真实 DOM */
  return {
    getBoundingClientRect: () =>
      ({
        x,
        y,
        width: size,
        height: size,
        top: y,
        left: x,
        right: x + size,
        bottom: y + size,
        toJSON: () => ({}),
      }) as DOMRect,
  };
});

/* 这个实例的面板带唯一标记，子菜单和主题同步都靠它认领 */
const menuId = useId();

/*
 * 原生入口把面板投回宿主内部：面板里的 <ef-dropdown-menu-item> 是独立 Vue app，
 * 跨 app 的 Reka 上下文靠 DOM 祖先链桥接；落到 body 后祖先链断掉，
 * 子项 setup 里 inject(MenuRoot) 直接抛错。fixed 定位不受宿主盒影响。
 */
const portalTarget = computed<HTMLElement | undefined>(() =>
  isCustomElement ? instance?.ce : undefined,
);

function mainContent(inside?: Element | null) {
  if (typeof document === "undefined") return null;

  const panels = Array.from(
    document.querySelectorAll<HTMLElement>("[data-ef-menu-id]"),
  ).filter((node) => node.getAttribute("data-ef-menu-id") === menuId);

  /* 快速重开时旧面板可能还在退场；优先认领包含当前目标的那个 */
  if (inside) {
    const owner = panels.find((panel) => panel.contains(inside));
    if (owner) return owner;
  }

  return panels.at(-1) ?? null;
}

/*
 * 只在指针按下的是这个实例的触发区时接管；嵌套的 ContextMenu 由最内层响应，
 * 外层的计时线不会跟着一起开。
 */
function ownsPress(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;

  const owner = target.closest("[data-ef-context-menu]");
  /* 触发元素是透传不了属性的组件时，退回 DOM 包含关系 */
  return owner ? owner === anchor.value : !!anchor.value?.contains(target);
}

function stopPress() {
  if (pressTimer) {
    window.clearTimeout(pressTimer);
    pressTimer = 0;
  }
  pressStart = null;
  pressing.value = false;
  window.removeEventListener("pointermove", onPressMove, true);
  window.removeEventListener("pointerup", onPressEnd, true);
  window.removeEventListener("pointercancel", onPressEnd, true);
}

function onMousePointerUp() {
  pressing.value = false;
}

function onWindowPointerDown(event: PointerEvent) {
  /* 原生入口的事件可能比插槽重投先到，这里就地认下触发区 */
  adoptTrigger(event.target);

  if (props.disabled || event.defaultPrevented || !ownsPress(event.target)) return;

  /* 上一次没走完的长按先收尾，这次按下重新决定锚点 */
  stopPress();
  pendingPointer = event.pointerType === "mouse" ? "mouse" : "touch";

  if (event.pointerType === "mouse") {
    pressing.value = true;
    window.addEventListener("pointerup", onMousePointerUp, {
      once: true,
      capture: true,
    });
    return;
  }

  pressStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  point.value = { x: event.clientX, y: event.clientY };
  pressing.value = true;

  window.addEventListener("pointermove", onPressMove, true);
  window.addEventListener("pointerup", onPressEnd, true);
  window.addEventListener("pointercancel", onPressEnd, true);

  pressTimer = window.setTimeout(() => {
    pressTimer = 0;
    const start = pressStart;
    stopPress();
    if (!start || props.disabled || open.value) return;

    /*
     * Reka 的长按计时已经被抖动清掉了；补发一次 contextmenu，
     * 仍然走它原来的打开路径，锚点留在按下的位置。
     */
    anchor.value?.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: start.x,
        clientY: start.y,
        button: 2,
      }),
    );
  }, PRESS_OPEN_DELAY);
}

/*
 * 第二根手指按到触发区：参考只在单指时计时（touches.length === 1）。
 * 捕获阶段先于 Reka 的触发区处理器，挡住它新开一条计时线；
 * 再补一个 pointercancel 让已经存在的长按计时停掉。
 */
function onWindowPointerDownCapture(event: PointerEvent) {
  if (event.pointerType === "mouse") return;
  if (!pressStart || event.pointerId === pressStart.id) return;
  if (!ownsPress(event.target)) return;

  const firstId = pressStart.id;
  event.stopPropagation();
  anchor.value?.dispatchEvent(
    new PointerEvent("pointercancel", {
      bubbles: true,
      cancelable: true,
      pointerId: firstId,
      pointerType: event.pointerType,
    }),
  );
  pendingPointer = "mouse";
  stopPress();
}

function onPressMove(event: PointerEvent) {
  if (!pressStart || event.pointerId !== pressStart.id) return;

  const deltaX = Math.abs(event.clientX - pressStart.x);
  const deltaY = Math.abs(event.clientY - pressStart.y);

  if (deltaX > LONG_PRESS_SLOP || deltaY > LONG_PRESS_SLOP) {
    pendingPointer = "mouse";
    stopPress();
  }
}

function onPressEnd(event: PointerEvent) {
  if (pressStart && event.pointerId !== pressStart.id) return;
  /* 刚好在长按打开、或受控父组件还在接收 open 的这一拍抬手：留给打开逻辑消费 */
  if (!open.value && !openRequested) pendingPointer = "mouse";
  stopPress();
}

/*
 * 页面级主题下，子菜单面板不该保留打开时的 light/dark 快照：
 * 摘掉 data-theme，它就跟 <html>/<body> 一样随页面实时切换。
 * 面板内部另有局部主题时保留原样。
 */
function syncSubmenus() {
  if (!open.value || props.variant === "strong" || !followsPageTheme()) return;

  const content = mainContent();
  if (!content) return;

  for (const trigger of content.querySelectorAll<HTMLElement>(
    '[aria-haspopup="menu"][aria-controls]',
  )) {
    const localTheme = trigger.closest("[data-theme]");
    if (localTheme && content.contains(localTheme)) continue;

    const id = trigger.getAttribute("aria-controls");
    const panel = id ? document.getElementById(id) : null;
    if (panel?.classList.contains("ef-menu--sub")) {
      panel.removeAttribute("data-theme");
    }
  }
}

let submenuObserver: MutationObserver | null = null;
let submenuSyncQueued = false;

function queueSubmenuSync() {
  if (submenuSyncQueued) return;
  submenuSyncQueued = true;

  queueMicrotask(() => {
    submenuSyncQueued = false;
    syncSubmenus();
  });
}

/* 子菜单面板在按住 / 方向键展开时才挂到 body，挂上后再认领 */
function watchSubmenus() {
  if (typeof window === "undefined") return;

  if (
    typeof MutationObserver === "undefined" ||
    typeof document === "undefined" ||
    !document.body
  ) {
    return;
  }

  submenuObserver ??= new MutationObserver(queueSubmenuSync);
  submenuObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-controls"],
  });
  queueSubmenuSync();
}

function unwatchSubmenus() {
  submenuObserver?.disconnect();
  submenuObserver = null;
  submenuSyncQueued = false;
}

/*
 * Reka 的方向键候选会过滤掉 [data-disabled]，Home/End 又只在面板自身是焦点时
 * 才走。在面板根节点用捕获阶段接管：先于 Reka 和子项自己的处理器决定焦点，
 * 普通上下移动仍交回它们，只有会踩到禁用项、以及 Home/End 时才自己走。
 */
function onNavKeydown(event: KeyboardEvent) {
  if (
    event.key !== "ArrowDown" &&
    event.key !== "ArrowUp" &&
    event.key !== "Home" &&
    event.key !== "End"
  ) {
    return;
  }
  if (event.defaultPrevented) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  const content = event.currentTarget as HTMLElement | null;
  const target = event.target instanceof Element ? event.target : null;
  const current =
    target?.closest<HTMLElement>("[data-reka-collection-item]") ?? null;
  if (
    !content ||
    !current ||
    current.closest("[data-reka-menu-content]") !== content
  ) {
    return;
  }

  /* 只数本面板的项：子菜单里留着的项不算 */
  const items = Array.from(
    content.querySelectorAll<HTMLElement>("[data-reka-collection-item]"),
  ).filter((item) => item.closest("[data-reka-menu-content]") === content);
  const index = items.indexOf(current);
  if (index === -1) return;

  const home = event.key === "Home";
  const end = event.key === "End";
  let next: HTMLElement | undefined;
  if (home) next = items[0];
  else if (end) next = items.at(-1);
  else {
    const step = event.key === "ArrowDown" ? 1 : -1;
    next = items[(index + step + items.length) % items.length];
  }
  if (!next || next === current) return;

  /* Home/End 只有这一层会做；上下键只在 Reka 会跳过禁用项时接管 */
  if (!home && !end) {
    const currentDisabled = current.hasAttribute("data-disabled");
    const nextDisabled = next.hasAttribute("data-disabled");
    if (!currentDisabled && !nextDisabled) return;
  }

  event.preventDefault();
  event.stopPropagation();
  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
}

const contentRef = ref<ComponentPublicInstance | null>(null);
let contentEl: HTMLElement | null = null;

/*
 * 面板被 Teleport 到 body，ref 指向 Reka 的组件实例；用原生捕获监听，
 * 避免依赖 Reka 对 Vue 的 onKeydownCapture 透传顺序。
 * Reka 会在内容外再套一层定位 div，监听必须挂到真正带 data-reka-menu-content 的元素上。
 */
function bindContent(instance: ComponentPublicInstance | null) {
  const root = elementOf(instance);
  const el = root?.matches("[data-reka-menu-content]")
    ? root
    : root?.querySelector<HTMLElement>("[data-reka-menu-content]") ?? null;
  if (el === contentEl) return;
  contentEl?.removeEventListener("keydown", onNavKeydown, true);
  contentEl = el;
  contentEl?.addEventListener("keydown", onNavKeydown, true);
}

watch(contentRef, bindContent, { flush: "post" });

onBeforeUnmount(() => {
  contentEl?.removeEventListener("keydown", onNavKeydown, true);
  contentEl = null;
});

onMounted(() => {
  refreshTrigger();
  /* 原生入口的插槽重投晚于这里；随后几拍补认一次，保证首次打开也有锚点 */
  void nextTick(refreshTrigger);

  /* 按下用冒泡：触发区里的控件先有机会 preventDefault / 停掉手势 */
  window.addEventListener("pointerdown", onWindowPointerDown);
  /* 第二指在捕获阶段先收掉计时，再挡住触发区里的 Reka 计时 */
  window.addEventListener("pointerdown", onWindowPointerDownCapture, true);
  /* 原生入口：捕获阶段认领右键 / 菜单键，目标在宿主内就自己开 */
  window.addEventListener("contextmenu", onWindowContextMenu, true);
  window.addEventListener("keydown", onWindowKeydown, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onWindowPointerDown);
  window.removeEventListener("pointerdown", onWindowPointerDownCapture, true);
  window.removeEventListener("pointerup", onMousePointerUp, true);
  window.removeEventListener("contextmenu", onWindowContextMenu, true);
  window.removeEventListener("keydown", onWindowKeydown, true);
  boundTrigger = null;
  stopPress();
  unwatchSubmenus();
});

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      /* 受控 open 不经过 onOpenChange，这里补一次主题 / choice 的刷新 */
      syncScope();
      /* 每次打开只消费一次这次的指针类型；键盘 / 程序化打开回到鼠标锚点 */
      openedByTouch.value = pendingPointer === "touch";
      pendingPointer = "mouse";
      openRequested = false;
      watchSubmenus();
    } else {
      openedByTouch.value = false;
      pendingPointer = "mouse";
      openRequested = false;
      unwatchSubmenus();
    }
  },
  { immediate: true },
);

function onOpenChange(next: boolean) {
  openRequested = next;
  if (next) syncScope();
  setOpen(next);
}

/*
 * 原生入口补的右键入口：Reka 的触发区处理器落在 <slot> 占位符上，
 * light DOM 重投后占位符被替换，真实触发区收不到 contextmenu。
 * 用窗口捕获阶段认领：目标在这个宿主内就自己开，锚点用事件坐标。
 */
function onWindowContextMenu(event: MouseEvent) {
  if (!isCustomElement || props.disabled || event.defaultPrevented) return;

  /* 插槽重投可能晚于第一次右键：先就地认下目标，再判断归属 */
  adoptTrigger(event.target);
  if (!ownsPress(event.target)) return;

  event.preventDefault();
  event.stopPropagation();
  openingPoint = { x: event.clientX, y: event.clientY };
  pendingPointer = "mouse";
  syncScope();
  setOpen(true);
}

/* 键盘菜单键（Menu / Shift+F10）也走同一条路，锚点取触发区中心 */
function onWindowKeydown(event: KeyboardEvent) {
  if (!isCustomElement || props.disabled || event.defaultPrevented) return;

  const menuKey =
    event.key === "ContextMenu" ||
    event.key === "Apps" ||
    (event.key === "F10" && event.shiftKey);
  if (!menuKey) return;
  if (!ownsPress(event.target)) return;

  event.preventDefault();
  const rect = anchor.value?.getBoundingClientRect();
  openingPoint = {
    x: rect ? rect.left + rect.width / 2 : 0,
    y: rect ? rect.top + rect.height / 2 : 0,
  };
  pendingPointer = "mouse";
  syncScope();
  setOpen(true);
}

/* 原生入口拿不到 Reka 写的那几个钩子，打开 / 按下时在触发区上补齐 */
function syncTriggerState(el: HTMLElement | null) {
  if (!el || !isCustomElement) return;

  el.setAttribute("aria-haspopup", "menu");
  el.setAttribute("aria-expanded", open.value ? "true" : "false");
  el.setAttribute("data-state", open.value ? "open" : "closed");

  if (open.value) el.setAttribute("data-popup-open", "");
  else el.removeAttribute("data-popup-open");

  if (pressing.value) el.setAttribute("data-pressed", "");
  else el.removeAttribute("data-pressed");

  if (props.disabled) el.setAttribute("data-disabled", "");
  else el.removeAttribute("data-disabled");
}

let boundTrigger: HTMLElement | null = null;

/*
 * 只有原生入口需要补状态钩子；事件走窗口捕获（见 onWindowContextMenu），
 * 不往元素上再挂一份，避免同一次右键被处理两次。
 */
function bindTrigger(el: HTMLElement | null) {
  boundTrigger = el;
  syncTriggerState(el);
}

watch(triggerEl, bindTrigger, { flush: "post", immediate: true });
watch([open, pressing, () => props.disabled], () =>
  syncTriggerState(boundTrigger),
);
</script>

<template>
  <ContextMenuRoot
    :open="open"
    :press-open-delay="PRESS_OPEN_DELAY"
    :modal="!openedByTouch"
    @update:open="onOpenChange"
  >
    <ContextMenuTrigger
      ref="triggerRef"
      as-child
      :disabled="disabled"
      aria-haspopup="menu"
      :aria-expanded="open ? 'true' : 'false'"
      :data-popup-open="open ? '' : undefined"
      :data-pressed="pressing ? '' : undefined"
      data-ef-context-menu
    >
      <slot name="trigger" />
    </ContextMenuTrigger>

    <ContextMenuPortal :to="portalTarget">
      <!--
        参考定位：align start + 2px 偏移，sideOffset -5（触屏虚拟锚点 10×10 时菜单顶边落在指针下方 5px）。
        alignFlip=false：参考只用横向 shift 贴边，不整块翻到另一侧。
        prioritizePosition + sticky=always：crossAxis 的 shift 才是参考那种“贴住视口边”的行为。
      -->
      <ContextMenuContent
        ref="contentRef"
        v-bind="$attrs"
        class="ef-menu ef-context-menu"
        side="bottom"
        align="start"
        :align-offset="2"
        :align-flip="false"
        :side-offset="SIDE_OFFSET"
        :collision-padding="5"
        prioritize-position
        sticky="always"
        loop
        :reference="menuReference"
        :aria-labelledby="triggerLabelId"
        :aria-disabled="disabled ? 'true' : undefined"
        :inert="disabled ? true : undefined"
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : scopedTheme"
        :data-choice="choice"
        :data-pointer="openedByTouch ? 'touch' : 'mouse'"
        :data-disabled="disabled ? '' : undefined"
        :data-open="open ? '' : undefined"
        :data-closed="open ? undefined : ''"
        :data-ef-menu-id="menuId"
        :data-side-offset="SIDE_OFFSET"
      >
        <slot />
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>

<style scoped lang="scss">
/*
 * 面板根是 Teleport 出来的，scoped 的 data-v 落在 Reka 的定位 wrapper 上；
 * 这里用 :global 加专属类名，只让 ContextMenu 的动效生效，不影响 DropdownMenu / 子菜单。
 * 两个类叠加提高特异性，压过 src/styles/_overlay-roots.scss 的共享规则。
 */
:global(.ef-menu.ef-context-menu) {
  max-height: var(--reka-popper-available-height, calc(100vh - 2rem));
  overflow-y: auto;
  overscroll-behavior: contain;

  --ef-context-menu-shift-x: 0px;
  --ef-context-menu-shift-y: 0px;

  /* 淡入 200ms、位移 300ms：两个时长、两条缓动按属性一一对应 */
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);
}

:global(.ef-menu.ef-context-menu[data-side="top"]) {
  --ef-context-menu-shift-y: 4px;
}

:global(.ef-menu.ef-context-menu[data-side="bottom"]) {
  --ef-context-menu-shift-y: -4px;
}

:global(.ef-menu.ef-context-menu[data-side="left"]) {
  --ef-context-menu-shift-x: 4px;
}

:global(.ef-menu.ef-context-menu[data-side="right"]) {
  --ef-context-menu-shift-x: -4px;
}

/* 共享浮层根样式还挂着 ef-overlay-bar-in 关键帧；关掉它，强调条只跟 transform 过渡走 */
:global(.ef-menu.ef-context-menu::before) {
  animation: none;
  transition: transform var(--ef-duration-base) var(--ef-ease-exit);
}

/*
 * Reka 的 Presence 只按 animationend 卸载，transition 不会触发它。
 * 这里给开、关各挂一段看不见的动画，时长和对应的过渡一致：
 * 面板本身用 transition 折返，卸载时机仍由 Presence 掌握。
 */
:global(.ef-menu.ef-context-menu[data-state="open"]) {
  animation: ef-context-menu-hold-in var(--ef-duration-base) linear;
}

/* 退场只淡出——位移只写在起点上 */
:global(.ef-menu.ef-context-menu[data-state="closed"]) {
  opacity: 0;
  animation: ef-context-menu-hold-out var(--ef-duration-fast) linear;
}

/* 共享样式在退场时会把黄条瞬间压成 0；菜单是整体淡出，记号保持原样 */
:global(.ef-menu.ef-context-menu[data-state="closed"]::before) {
  scale: none;
  animation: none;
}

/* 进场起点：从触发处那一侧挪过来 4px，细条同时从 0 伸到一半 */
@starting-style {
  :global(.ef-menu.ef-context-menu) {
    opacity: 0;
    translate: var(--ef-context-menu-shift-x) var(--ef-context-menu-shift-y);
  }

  :global(.ef-menu.ef-context-menu::before) {
    transform: scaleX(0);
  }
}

/* 参考 menu-style 的 forced-colors:before:hidden：高对比下不画黄条和三角 */
@media (forced-colors: active) {
  :global(.ef-menu.ef-context-menu::before) {
    display: none;
  }
}

/* 只让 Presence 收到事件，不改任何可见属性 */
@keyframes ef-context-menu-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-context-menu-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}
</style>
