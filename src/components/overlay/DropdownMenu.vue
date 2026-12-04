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
import {
  MENU_VARIANT_KEY,
  elementOf,
  useOverlayScope,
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

const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);

/* 每次打开前重新取主题；strong 面板固定深色，不用取 */
function onOpenChange(next: boolean) {
  if (next) sync();
  setOpen(next);
}

const contentRef = ref<ComponentPublicInstance | null>(null);
let contentEl: HTMLElement | null = null;

/*
 * Reka 的导航候选会过滤掉 [data-disabled]，禁用复选项因此永远走不到。
 * 在面板根节点用捕获阶段接管：先于 Reka 和子项自己的处理器决定焦点，
 * 普通上下移动仍交回 Reka，只有会踩到禁用项、以及 Home/End 时才自己走。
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
});
</script>

<template>
  <DropdownMenuRoot :open="open" @update:open="onOpenChange">
    <DropdownMenuTrigger ref="triggerRef" as-child>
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
        loop
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : theme"
        :data-choice="choice"
      >
        <slot />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style scoped lang="scss">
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

/* 共享浮层根样式还挂着 ef-overlay-bar-in 关键帧；关掉它，强调条只跟 transform 过渡走 */
:global(.ef-menu.ef-dropdown-menu::before) {
  animation: none;
  transition: transform var(--ef-duration-base) var(--ef-ease-exit);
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
