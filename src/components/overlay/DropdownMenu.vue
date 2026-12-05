<script lang="ts">
/*
 * 下拉菜单：点击触发的一组操作或选项。
 *
 * 用法：
 *   <DropdownMenu>
 *     <template #trigger>
 *       <IconButton aria-label="更多操作"><Plus /></IconButton>
 *     </template>
 *     <DropdownMenuGroup label="条目">
 *       <DropdownMenuItem>复制一份</DropdownMenuItem>
 *     </DropdownMenuGroup>
 *     <DropdownMenuSeparator />
 *     <DropdownMenuItem tone="danger">销毁</DropdownMenuItem>
 *   </DropdownMenu>
 *
 * 回车、Esc、按首字母跳转由 Reka 的 Menu 处理；禁用项的上下/Home/End
 * 由面板统一接管。危险项放在最后并和其他项隔开。strong 是固定的深色面板，
 * 当前项整行黄底墨字。
 */
export type DropdownMenuVariant = "plain" | "strong";
export type DropdownMenuSide = "top" | "bottom" | "left" | "right";
export type DropdownMenuAlign = "start" | "center" | "end";

export type DropdownMenuProps = {
  /**
   * plain 跟随主题的面板，默认；strong 固定的深色面板，当前项整行黄底墨字。
   */
  variant?: DropdownMenuVariant;
  /** 面板出现在触发按钮的哪一侧。默认 bottom */
  side?: DropdownMenuSide;
  /** 和触发按钮的哪一边对齐。默认 start */
  align?: DropdownMenuAlign;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  provide,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import {
  DropdownMenuContent,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useIsCustomElement } from "../../composables/useIsCustomElement";
import {
  MENU_VARIANT_KEY,
  elementOf,
  useOverlayScope,
  type OverlayTheme,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuProps>(), {
  variant: "plain",
  side: "bottom",
  align: "start",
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

/* 子项要知道自己在哪种面板里，才知道“当前项”怎么画 */
provide(MENU_VARIANT_KEY, computed(() => props.variant));

/* 原生入口的触发壳：isCE 时 Trigger 的 click 到不了真实按钮 */
const isCustomElement = useIsCustomElement();
const triggerShellRef = ref<HTMLSpanElement | null>(null);

const triggerRef = ref<ComponentPublicInstance | null>(null);
/* 原生入口的锚点：壳是 contents，定位取壳里的真实触发元素 */
const anchor = computed(() => {
  const direct = elementOf(triggerRef.value);
  if (direct) return direct;
  const inner = triggerShellRef.value?.firstElementChild;
  return inner instanceof HTMLElement ? inner : null;
});
const { theme, sync } = useOverlayScope(anchor);

/*
 * 页面级主题不抄到面板：面板到 body 后本来就继承 <html>，打开期间切主题也能跟着变。
 * 只有局部主题（反色块、局部 data-theme）才抄成固定值，和参考的 usePortalScope 一致。
 */
const scopedTheme = ref<OverlayTheme>();
/* 页面级 data-choice 同理：根节点上的开关留给页面，不抄进面板 */
const scopedChoice = ref<string>();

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

  const chosen = anchor.value?.closest<HTMLElement>("[data-choice]") ?? null;
  scopedChoice.value =
    chosen && chosen !== document.documentElement
      ? chosen.getAttribute("data-choice") ?? undefined
      : undefined;
}

/*
 * Base UI 的 data-starting-style 只在首帧挂着：属性一摘，CSS 过渡才从起点走到终值。
 * Reka 的 Presence 不暴露这个阶段；这里在面板挂上之前置位，画完一帧再摘，
 * 既让外部选择器命中，也不改默认视觉（原来的起点由 @starting-style 提供）。
 */
const startingStyle = ref(false);
let startFrame = 0;
let startTimer = 0;

function clearStartingStyle() {
  if (startFrame && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(startFrame);
  }
  startFrame = 0;
  if (startTimer && typeof window !== "undefined") {
    window.clearTimeout(startTimer);
  }
  startTimer = 0;
  startingStyle.value = false;
}

function beginStartingStyle() {
  clearStartingStyle();
  startingStyle.value = true;
  if (typeof window === "undefined") return;

  /* 两个动画帧：首帧用起点样式画出来，第二帧摘属性才会触发过渡 */
  if (typeof requestAnimationFrame === "function") {
    startFrame = requestAnimationFrame(() => {
      startFrame = requestAnimationFrame(clearStartingStyle);
    });
  }
  /* 后台标签页的动画帧可能不跑，兜一个固定时长保证落到终态 */
  startTimer = window.setTimeout(clearStartingStyle, 200);
}

/*
 * 受控 open 不经过 onOpenChange；用 pre 阶段置位，属性在面板首帧渲染时就已就位。
 * 关闭时立刻撤掉起点，退场交给 Presence 的 hold 动画。
 */
watch(
  open,
  (isOpen) => {
    if (!isOpen) {
      clearStartingStyle();
      return;
    }
    syncScope();
    beginStartingStyle();
  },
  { flush: "pre" },
);

/* 触发元素挂上后再取一次：局部主题 / data-choice 要等真实元素存在才找得到 */
watch(anchor, syncScope, { immediate: true, flush: "post" });

/* defaultOpen 一挂载就是打开态，补一次 */
if (open.value) beginStartingStyle();

/* 每次打开前重新取主题；strong 面板固定深色，不用取 */
function onOpenChange(next: boolean) {
  setOpen(next);
}

function openFromTrigger(event: MouseEvent) {
  if (event.defaultPrevented) return;
  if (!open.value) syncScope();
  onOpenChange(!open.value);
}

const contentRef = ref<ComponentPublicInstance | null>(null);
let contentEl: HTMLElement | null = null;

/*
 * Reka 的导航候选会过滤掉 [data-disabled]，禁用复选项因此永远走不到。
 * 在面板根节点用捕获阶段先决定焦点，普通上下移动仍交回 Reka，
 * 只有会踩到禁用项、以及 Home/End 时才自己走。
 * 接管时只 preventDefault、不 stopPropagation：面板根自己的处理器靠
 * event.defaultPrevented 退出，项上和使用方绑的键盘监听仍能收到事件。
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
  const current = target?.closest<HTMLElement>("[data-reka-collection-item]") ?? null;
  if (!content || !current || current.closest("[data-reka-menu-content]") !== content) return;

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
  if (!next) return;

  /* Home/End 只有这一层会做；上下键只在 Reka 会跳过禁用项时接管 */
  if (!home && !end) {
    const currentDisabled = current.hasAttribute("data-disabled");
    const nextDisabled = next.hasAttribute("data-disabled");
    if (!currentDisabled && !nextDisabled) return;
  }

  /*
   * Home/End 必须吞掉 Reka 的默认处理：它按过滤后的候选找首末项，
   * 端点禁用时会把焦点送到错误的行。已经停在端点上就只吞键、不移动。
   */
  event.preventDefault();
  if (next === current) return;

  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
}

/*
 * 面板被 Teleport 到 body，ref 指向 Reka 的组件实例；用原生捕获监听，
 * 避免依赖 Reka 对 Vue 的 onKeydownCapture 透传顺序。
 * Reka 会在内容外再套一层定位 div，监听必须挂到真正带 data-reka-menu-content 的元素上。
 */
function bindContent(instance: ComponentPublicInstance | null) {
  const root = elementOf(instance);
  const el =
    root?.matches("[data-reka-menu-content]")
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
  clearStartingStyle();
});
</script>

<template>
  <DropdownMenuRoot :open="open" @update:open="onOpenChange">
    <!--
      原生入口：Trigger 的 click 只能合并到 <slot> 出口（真实按钮运行时
      后填，收不到），用一层不参与布局的壳接点击，再调 onOpenChange。
    -->
    <span
      v-if="isCustomElement"
      ref="triggerShellRef"
      class="ef-dropdown-menu__trigger"
      @click="openFromTrigger"
    >
      <slot name="trigger" />
    </span>
    <DropdownMenuTrigger
      v-else
      ref="triggerRef"
      as-child
      :data-popup-open="open ? '' : undefined"
      :data-pressed="open ? '' : undefined"
    >
      <slot name="trigger" />
    </DropdownMenuTrigger>

    <DropdownMenuPortal>
      <DropdownMenuContent
        ref="contentRef"
        v-bind="$attrs"
        class="ef-menu ef-dropdown-menu"
        :side="side"
        :align="align"
        :side-offset="4"
        :collision-padding="5"
        loop
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : scopedTheme"
        :data-choice="scopedChoice"
        :data-open="open ? '' : undefined"
        :data-closed="open ? undefined : ''"
        :data-starting-style="startingStyle ? '' : undefined"
        :data-ending-style="open ? undefined : ''"
      >
        <slot />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style scoped lang="scss">
/* 原生入口的触发壳：不参与布局，只把点击接住 */
.ef-dropdown-menu__trigger {
  display: contents;
}
/*
 * 面板根是 Teleport 出来的，scoped 的 data-v 落在 Reka 的定位 wrapper 上；
 * 这里用 :global 加专属类名，只让 DropdownMenu 的动效生效，不影响 ContextMenu / 子菜单。
 * 两个类叠加提高特异性，压过 src/styles/_overlay-roots.scss 的共享规则。
 */
:global(.ef-menu.ef-dropdown-menu) {
  max-height: var(--reka-popper-available-height, calc(100vh - 2rem));
  overflow-y: auto;
  overscroll-behavior: contain;

  --ef-menu-shift-x: 0px;
  --ef-menu-shift-y: 0px;

  /* 淡入 200ms、位移 300ms：两个时长、两条缓动按属性一一对应 */
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);
}

:global(.ef-menu.ef-dropdown-menu[data-side="top"]) {
  --ef-menu-shift-y: 4px;
}

:global(.ef-menu.ef-dropdown-menu[data-side="bottom"]) {
  --ef-menu-shift-y: -4px;
}

:global(.ef-menu.ef-dropdown-menu[data-side="left"]) {
  --ef-menu-shift-x: 4px;
}

:global(.ef-menu.ef-dropdown-menu[data-side="right"]) {
  --ef-menu-shift-x: -4px;
}

/*
 * 共享浮层根样式还挂着 ef-overlay-bar-in 关键帧；关掉它，强调条只跟 transform 过渡走。
 * 高对比模式下参考 forced-colors:before:hidden 不画条和三角；
 * 共享 _overlay-roots.scss 只把颜色换成 ButtonText，这里补隐藏（更彻底的修法在共享文件）。
 */
:global(.ef-menu.ef-dropdown-menu::before) {
  animation: none;
  transition: transform var(--ef-duration-base) var(--ef-ease-exit);
}

@media (forced-colors: active) {
  :global(.ef-menu.ef-dropdown-menu::before) {
    display: none;
  }
}

/*
 * Reka 的 Presence 只按 animationend 卸载，transition 不会触发它。
 * 这里给开、关各挂一段看不见的动画，时长和对应的过渡一致：
 * 面板本身用 transition 折返，卸载时机仍由 Presence 掌握。
 */
:global(.ef-menu.ef-dropdown-menu[data-state="open"]) {
  animation: ef-menu-hold-in var(--ef-duration-base) linear;
}

/* 退场只淡出——位移只写在起点上 */
:global(.ef-menu.ef-dropdown-menu[data-state="closed"]) {
  opacity: 0;
  animation: ef-menu-hold-out var(--ef-duration-fast) linear;
}

/* 共享样式在退场时会把黄条瞬间压成 0；菜单是整体淡出，记号保持原样 */
:global(.ef-menu.ef-dropdown-menu[data-state="closed"]::before) {
  scale: none;
  animation: none;
}

/* 进场起点：从触发处那一侧挪过来 4px，细条同时从 0 伸到一半 */
@starting-style {
  :global(.ef-menu.ef-dropdown-menu) {
    opacity: 0;
    translate: var(--ef-menu-shift-x) var(--ef-menu-shift-y);
  }

  :global(.ef-menu.ef-dropdown-menu::before) {
    transform: scaleX(0);
  }
}

/*
 * 参考把起点写成 data-starting-style 选择器，不用 @starting-style。
 * 两条并给同一套起点：从参考移植的 CSS / 截图断言能命中，老浏览器也有兜底。
 */
:global(.ef-menu.ef-dropdown-menu[data-starting-style]) {
  opacity: 0;
  translate: var(--ef-menu-shift-x) var(--ef-menu-shift-y);
}

:global(.ef-menu.ef-dropdown-menu[data-starting-style]::before) {
  transform: scaleX(0);
}

/* 参考的退场钩子：只在关闭态挂，和 data-state="closed" 一起给外部样式用 */
:global(.ef-menu.ef-dropdown-menu[data-ending-style]) {
  opacity: 0;
}

/* 只让 Presence 收到事件，不改任何可见属性 */
@keyframes ef-menu-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-menu-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}
</style>
