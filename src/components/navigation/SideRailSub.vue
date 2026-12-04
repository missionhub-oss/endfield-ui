<script lang="ts">
/* 公开类型：二级栏目的名称与展开状态。 */
export type SideRailSubProps = {
  /** 这一组的名称：父项上的文字，也是子列表和菜单的名称。 */
  label: string;
  /** 展开着吗。传布尔值即受控；不传（null）由组件自己管。 */
  open?: boolean | null;
  /** 一开始展开着吗。默认：当前项在里面就展开。 */
  defaultOpen?: boolean | null;
};
</script>

<script setup lang="ts">
/*
 * 侧轨里带二级的栏目。
 *
 * 用法：
 *   <SideRailSub label="档案">
 *     <template #icon><ArchiveIcon /></template>
 *     <SideRailSubItem href="/archive/people" current>人员</SideRailSubItem>
 *     <SideRailSubItem href="/archive/stations">站点</SideRailSubItem>
 *   </SideRailSub>
 *
 * 父项本身不是一个去处：点它只是展开收起。侧轨收起时没有地方就地展开，
 * 改成向右弹出一块菜单（悬停或点击打开）。
 */
import {
  Comment,
  Fragment,
  Text,
  computed,
  inject,
  onBeforeUnmount,
  onBeforeUpdate,
  onUpdated,
  provide,
  ref,
  useSlots,
  watch,
  type VNode,
} from "vue";
import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from "reka-ui";
import { TriangleRight } from "../../icons/TriangleRight";
import { useControllableState } from "../../composables/useControllableState";
import { useOverlayScope } from "../overlay/overlay-style";
import {
  sideRailKey,
  sideRailSubKey,
  type SideRailSubPlacement,
} from "./context";

const props = withDefaults(defineProps<SideRailSubProps>(), {
  open: null,
  defaultOpen: null,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  change: [open: boolean];
}>();

const rail = inject(sideRailKey, null);
const collapsed = computed(() => rail?.collapsed.value ?? false);

const placement = computed<SideRailSubPlacement>(() =>
  collapsed.value ? "menu" : "list",
);

provide(sideRailSubKey, { placement });

const slots = useSlots();

/* 把 v-for 产生的 Fragment 拆平；只认直接放在 SideRailSub 里的子项 */
function flatten(nodes: VNode[]): VNode[] {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment) continue;
    if (node.type === Text && !String(node.children ?? "").trim()) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      result.push(...flatten(node.children as VNode[]));
      continue;
    }
    result.push(node);
  }
  return result;
}

/*
 * 当前项在不在里面：从子元素的 vnode props 上读，和设计规范一致。
 * 在渲染期间扫描，收起（子项还没挂载）时也读得到；每次渲染只扫一次。
 */
let currentInRender = false;
let scanned = false;

function scanCurrent(): boolean {
  if (scanned) return currentInRender;
  scanned = true;
  currentInRender = flatten(slots.default?.() ?? []).some(
    (node) =>
      (node.props as { current?: unknown } | null | undefined)?.current === true,
  );
  return currentInRender;
}

onBeforeUpdate(() => {
  scanned = false;
});

/*
 * 初始值直接按当前项算：当前项在里面时首帧就是展开的，不再等挂载后再 setOpen。
 * 这样不会多播一次 0→高度的展开过渡，SSR 也不会把当前项藏起来。
 */
const initialCurrent = scanCurrent();
let lastContains = initialCurrent;

const [open, setOpen] = useControllableState<boolean>({
  value: () => props.open ?? undefined,
  defaultValue: props.defaultOpen ?? initialCurrent,
  onChange: (next) => {
    emit("update:open", next);
    emit("change", next);
  },
});

/* 当前项换到了里面（从别处导航过来）：自己展开，否则它藏着，看不出人在哪 */
onUpdated(() => {
  if (currentInRender && !lastContains) setOpen(true);
  lastContains = currentInRender;
});

/* 收起的侧轨上，二级菜单自己的开关；它不受 open 控制 */
const menuOpen = ref(false);
const menuTrigger = ref<HTMLElement | null>(null);
const {
  theme: menuTheme,
  choice: menuChoice,
  sync: syncMenuTheme,
} = useOverlayScope(menuTrigger);
let closeTimer: number | undefined;
let hoverOpened = false;

function clearCloseTimer() {
  if (closeTimer !== undefined) {
    window.clearTimeout(closeTimer);
    closeTimer = undefined;
  }
}

function openMenu() {
  clearCloseTimer();
  syncMenuTheme();
  hoverOpened = true;
  menuOpen.value = true;
}

function scheduleMenuClose() {
  clearCloseTimer();
  closeTimer = window.setTimeout(() => {
    menuOpen.value = false;
  }, 120);
}

/* 悬停打开时不要把键盘焦点从页面上抢走 */
function handleOpenAutoFocus(event: Event) {
  if (!hoverOpened) return;
  event.preventDefault();
  hoverOpened = false;
}

function handleMenuOpenChange(next: boolean) {
  if (next) syncMenuTheme();
  menuOpen.value = next;
  if (!next) hoverOpened = false;
}

/* 侧轨展开时收起分支整体卸载；把菜单开关一并复位，避免再次收起时自己弹出 */
watch(collapsed, (isCollapsed) => {
  if (isCollapsed) return;
  clearCloseTimer();
  hoverOpened = false;
  menuOpen.value = false;
});

onBeforeUnmount(clearCloseTimer);
</script>

<template>
  <li class="ef-side-rail-sub" :data-has-current="scanCurrent() ? '' : undefined">
    <!-- 收起：没有地方就地展开，父项变成一个真正会弹出菜单的按钮 -->
    <DropdownMenuRoot
      v-if="collapsed"
      :open="menuOpen"
      :modal="false"
      @update:open="handleMenuOpenChange"
    >
      <DropdownMenuTrigger as-child>
        <button
          ref="menuTrigger"
          type="button"
          class="ef-rail-item"
          :class="{ 'ef-rail-item--current': scanCurrent() }"
          :data-popup-open="menuOpen ? '' : undefined"
          @pointerenter="openMenu"
          @pointerleave="scheduleMenuClose"
        >
          <span class="ef-side-rail-sub__icon" aria-hidden="true">
            <slot name="icon" />
          </span>
          <span class="ef-side-rail-sub__sr">{{ label }}</span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuPortal>
        <DropdownMenuContent
          class="ef-side-rail-sub__menu"
          side="right"
          align="start"
          :side-offset="0"
          :data-theme="menuTheme"
          :data-choice="menuChoice"
          @pointerenter="clearCloseTimer"
          @pointerleave="scheduleMenuClose"
          @open-auto-focus="handleOpenAutoFocus"
        >
          <DropdownMenuGroup :aria-label="label">
            <DropdownMenuLabel class="ef-side-rail-sub__menu-label">
              {{ label }}
            </DropdownMenuLabel>
            <slot />
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>

    <!-- 展开：父项是带 aria-expanded 的按钮，子项在就地展开的列表里 -->
    <CollapsibleRoot v-else :open="open" @update:open="setOpen">
      <CollapsibleTrigger
        class="ef-rail-item ef-side-rail-sub__trigger"
        :class="{
          'ef-rail-item--current': scanCurrent() && !open,
          'ef-side-rail-sub__trigger--contains': scanCurrent(),
        }"
      >
        <span class="ef-side-rail-sub__icon" aria-hidden="true">
          <slot name="icon" />
        </span>
        <span class="ef-side-rail-sub__label">{{ label }}</span>
        <TriangleRight :size="8" class="ef-side-rail-sub__arrow" />
      </CollapsibleTrigger>

      <CollapsibleContent class="ef-side-rail-sub__panel">
        <!-- 引线对着父项图标的中线（左起 32px） -->
        <ul class="ef-side-rail-sub__list" :aria-label="label">
          <slot />
        </ul>
      </CollapsibleContent>
    </CollapsibleRoot>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 与 SideRailItem 同一行样式；父项和普通栏目看起来必须是一家人 */
.ef-rail-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  height: 3rem;
  padding-left: 1.25rem;
  padding-right: 1rem;
  border: 0;
  background: transparent;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  font-weight: 500;
  line-height: 1.4;
  text-align: left;
  text-decoration: none;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;
}

.ef-rail-item:hover {
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
}

/*
 * 收起时浮出来的菜单还开着：这一项保持同样的底，两块连成一条。
 * 只认显式的 data-popup-open；reka 的 data-state="open" 也会落在展开分支的
 * CollapsibleTrigger 上，用它会把展开态的父项整行染成悬停色。
 */
.ef-rail-item[data-popup-open] {
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
}

.ef-rail-item--current {
  color: var(--ef-ink);
  font-weight: 700;
}

.ef-rail-item--current::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 0;
  width: 0.25rem;
  height: 1.25rem;
  background: var(--ef-ink);
  translate: 0 -50%;
}

.ef-side-rail-sub__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
}

.ef-side-rail-sub__icon :deep(svg) {
  width: 1.25rem;
  height: 1.25rem;
}

.ef-side-rail-sub__sr {
  @include sr-only;
}

.ef-side-rail-sub__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 当前项在里面且展开着：父项不退回次要色，但不抢子项的加粗 */
.ef-side-rail-sub__trigger--contains {
  color: var(--ef-ink);
}

.ef-side-rail-sub__arrow {
  flex-shrink: 0;
  transition: rotate var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-side-rail-sub__trigger[data-state="open"] .ef-side-rail-sub__arrow {
  rotate: 90deg;
}

.ef-side-rail-sub__panel {
  height: var(--reka-collapsible-content-height);
  overflow: hidden;
  transition: height var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-side-rail-sub__panel[data-state="closed"] {
  height: 0;
}

.ef-side-rail-sub__list {
  position: relative;
}

.ef-side-rail-sub__list::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 2rem;
  width: 1px;
  background: var(--ef-line);
}

/* --- 收起时的弹出菜单 --------------------------------------------- */

/*
 * 菜单根是 reka-ui 的组件根，Teleport 到 body 后拿不到本组件的 scoped 标记；
 * 这一层用 :global，里面的菜单项仍然按各自组件的 scoped 样式走。
 */
:global(.ef-side-rail-sub__menu) {
  --ef-side-rail-sub-menu-shift-x: 0px;
  --ef-side-rail-sub-menu-shift-y: 0px;

  position: relative;
  z-index: var(--ef-z-overlay);
  min-width: 10rem;
  max-height: var(--reka-dropdown-menu-content-available-height);
  padding-block: 0.25rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  box-shadow: var(--ef-shadow-sm);
  outline: none;
}

/* 浮层在触发元素的哪一侧，进场就从哪一侧挪过来 4px */
:global(.ef-side-rail-sub__menu[data-side="top"]) { --ef-side-rail-sub-menu-shift-y: 4px; }
:global(.ef-side-rail-sub__menu[data-side="bottom"]) { --ef-side-rail-sub-menu-shift-y: -4px; }
:global(.ef-side-rail-sub__menu[data-side="left"]) { --ef-side-rail-sub-menu-shift-x: 4px; }
:global(.ef-side-rail-sub__menu[data-side="right"]) { --ef-side-rail-sub-menu-shift-x: -4px; }

/* 进场：淡入 200ms，同时从触发侧挪过来 4px（300ms，和细条同一拍） */
:global(.ef-side-rail-sub__menu[data-state="open"]) {
  animation:
    ef-side-rail-sub-menu-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
    ef-side-rail-sub-menu-shift-in var(--ef-duration-base) var(--ef-ease-exit);
}

/* 退场只淡出——位移只写在进场起点上 */
:global(.ef-side-rail-sub__menu[data-state="closed"]) {
  animation: ef-side-rail-sub-menu-fade-out var(--ef-duration-fast)
    var(--ef-ease-standard) both;
}

/* 顶部一条半宽的行动色细条 + 朝下的小三角，和下拉菜单同一套 */
:global(.ef-side-rail-sub__menu::before) {
  content: "";
  position: absolute;
  top: -1px;
  left: -1px;
  z-index: 1;
  width: 50%;
  height: 7px;
  background: var(--ef-action);
  clip-path: polygon(
    0 0,
    100% 0,
    100% 3px,
    36px 3px,
    32px 100%,
    28px 3px,
    0 3px
  );
  transform-origin: left;
  pointer-events: none;
}

/* 细条随面板展开：只在进场时从 0 拉到半宽 */
:global(.ef-side-rail-sub__menu[data-state="open"]::before) {
  animation: ef-side-rail-sub-menu-bar-in var(--ef-duration-base)
    var(--ef-ease-exit);
}

:global(.ef-side-rail-sub__menu-label) {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
}

/* 参考里父项、子项和菜单项都用 text-sm 的 1.4，不继承全局 1.5 */
.ef-side-rail-sub__list :deep(.ef-side-rail-subitem),
:global(.ef-side-rail-sub__menu .ef-side-rail-subitem--menu) {
  line-height: 1.4;
}

@keyframes ef-side-rail-sub-menu-fade-in {
  from { opacity: 0; }
}

@keyframes ef-side-rail-sub-menu-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes ef-side-rail-sub-menu-shift-in {
  from {
    translate: var(--ef-side-rail-sub-menu-shift-x)
      var(--ef-side-rail-sub-menu-shift-y);
  }
}

@keyframes ef-side-rail-sub-menu-bar-in {
  from { scale: 0 1; }
  to { scale: 1 1; }
}

@media (forced-colors: active) {
  .ef-rail-item--current::before {
    background: Highlight;
  }

  .ef-side-rail-sub__list::before {
    background: CanvasText;
  }

  :global(.ef-side-rail-sub__menu) {
    border-color: CanvasText;
  }

  :global(.ef-side-rail-sub__menu::before) {
    display: none;
  }
}
</style>
