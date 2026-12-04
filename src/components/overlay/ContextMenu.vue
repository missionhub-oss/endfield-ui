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
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useId,
  watch,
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
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);

/*
 * 页面级主题不抄到面板：Teleport 到 body 后它本来就继承 <html>，
 * 打开期间切主题也能跟着变。只有局部主题（反色块）才抄成固定值，
 * 和参考的 usePortalScope 一致。
 */
const scopedTheme = ref<OverlayTheme>();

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

/* 这次按下是鼠标还是触屏/笔；打开时消费一次，决定锚点偏移 */
let pendingPointer: "mouse" | "touch" = "mouse";

/* Reka 已经请求打开、但受控父组件还没把 open 传回来的那一小段时间 */
let openRequested = false;

/* 参考 sideOffset=-5、锚点高 10；Reka 锚点为零尺寸，触屏改用 +5 落到同一位置 */
const SIDE_OFFSET_MOUSE = -5;
const SIDE_OFFSET_TOUCH = 5;

/* 每次打开重新取，不再缓存 Date.now() 的结果 */
const openedByTouch = ref(false);

const sideOffset = computed(() =>
  openedByTouch.value ? SIDE_OFFSET_TOUCH : SIDE_OFFSET_MOUSE,
);

/* 这个实例的面板带唯一标记，子菜单和禁用项都靠它认领 */
const menuId = useId();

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
  window.removeEventListener("pointermove", onPressMove, true);
  window.removeEventListener("pointerup", onPressEnd, true);
  window.removeEventListener("pointercancel", onPressEnd, true);
}

function onWindowPointerDown(event: PointerEvent) {
  if (props.disabled || event.defaultPrevented || !ownsPress(event.target)) return;

  /* 上一次没走完的长按先收尾，这次按下重新决定锚点 */
  stopPress();
  pendingPointer = event.pointerType === "mouse" ? "mouse" : "touch";

  if (event.pointerType === "mouse") return;

  pressStart = { id: event.pointerId, x: event.clientX, y: event.clientY };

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

  window.addEventListener("pointermove", onMenuPointerMove, true);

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
  if (typeof window !== "undefined") {
    window.removeEventListener("pointermove", onMenuPointerMove, true);
  }
  submenuObserver?.disconnect();
  submenuObserver = null;
  submenuSyncQueued = false;
}

/*
 * 共享的 DropdownMenuItem 把 disabled 写成 DOM 属性，Reka 的项内逻辑仍按可用项
 * 处理指针移动。在窗口捕获阶段挡住禁用行上的 pointermove，效果和 Reka 自己的
 * disabled 分支一致：不高亮、不抢焦点。键盘方向键不受影响。
 */
function disabledItemInMenu(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;

  const item = target.closest<HTMLElement>(
    "[data-reka-collection-item][data-disabled]",
  );
  if (!item) return null;

  const panel = item.closest<HTMLElement>(".ef-menu");
  const content = mainContent(item);
  if (!panel || !content) return null;
  if (panel === content || content.contains(panel)) return item;

  /* 子菜单面板：aria-labelledby 指向主面板里的那一行 */
  const labelId = panel.getAttribute("aria-labelledby");
  const trigger = labelId ? document.getElementById(labelId) : null;
  return trigger && content.contains(trigger) ? item : null;
}

function onMenuPointerMove(event: PointerEvent) {
  if (disabledItemInMenu(event.target)) event.stopPropagation();
}

onMounted(() => {
  /* 按下用冒泡：触发区里的控件先有机会 preventDefault / 停掉手势 */
  window.addEventListener("pointerdown", onWindowPointerDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onWindowPointerDown);
  stopPress();
  unwatchSubmenus();
});

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      /* 受控 open 不经过 onOpenChange，这里补一次主题 / choice 的刷新 */
      syncScope();
      /* 每次打开只消费一次这次的指针类型；键盘 / 程序化打开回到鼠标偏移 */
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
</script>

<template>
  <ContextMenuRoot
    :open="open"
    :press-open-delay="PRESS_OPEN_DELAY"
    @update:open="onOpenChange"
  >
    <ContextMenuTrigger
      ref="triggerRef"
      as-child
      :disabled="disabled"
      data-ef-context-menu
    >
      <slot name="trigger" />
    </ContextMenuTrigger>

    <ContextMenuPortal>
      <ContextMenuContent
        v-bind="$attrs"
        class="ef-menu"
        side="bottom"
        align="start"
        :align-offset="2"
        :side-offset="sideOffset"
        :collision-padding="5"
        loop
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : scopedTheme"
        :data-choice="choice"
        :data-ef-menu-id="menuId"
        :data-side-offset="sideOffset"
      >
        <slot />
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-menu {
  @include menu-panel;

  max-height: var(--reka-popper-available-height, calc(100vh - 2rem));
  overflow-y: auto;
  overscroll-behavior: contain;

  --ef-context-shift-x: 0px;
  --ef-context-shift-y: 0px;

  /*
   * 和参考一样用过渡而不是关键帧：开合到一半反向时，
   * 从当前透明度/位移折返，不把动画从头播一遍。
   */
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);

  &::before {
    animation: none;
    transition: transform var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="top"] {
    --ef-context-shift-y: 4px;
  }

  &[data-side="bottom"] {
    --ef-context-shift-y: -4px;
  }

  &[data-side="left"] {
    --ef-context-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-context-shift-x: -4px;
  }

  /* 共享的浮层根样式也画了关键帧动画，这里全部让给过渡 */
  &[data-state="open"] {
    animation: none;
  }

  /*
   * 退场只做淡出；Reka 的 Presence 只等动画结束再卸载，
   * 所以挂一个不改外观的计时动画，时长和淡出对齐。
   */
  &[data-state="closed"] {
    opacity: 0;
    animation: ef-context-presence var(--ef-duration-fast) linear;
  }

  /* 共享样式在退场时会把顶部黄条压扁；菜单是整体淡出，记号保持原样 */
  &[data-state="closed"]::before {
    scale: none;
    animation: none;
  }
}

/* 进场起点：刚挂上时透明并朝触发处偏 4px，再过渡回原位 */
@starting-style {
  .ef-menu[data-state="open"] {
    opacity: 0;
    translate: var(--ef-context-shift-x) var(--ef-context-shift-y);
  }

  .ef-menu[data-state="open"]::before {
    transform: scaleX(0);
  }
}

/* 只给 Presence 计时用；面板本来就把 outline 设成 none */
@keyframes ef-context-presence {
  from {
    outline-color: transparent;
  }

  to {
    outline-color: transparent;
  }
}
</style>
