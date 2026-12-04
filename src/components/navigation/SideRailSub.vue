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
  onMounted,
  onUpdated,
  provide,
  ref,
  useSlots,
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

/* 初始化按当前项展开不算用户操作，不往外发 change */
let ready = false;
let lastContains = false;

const [open, setOpen] = useControllableState<boolean>({
  value: () => props.open ?? undefined,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => {
    if (!ready) return;
    emit("update:open", next);
    emit("change", next);
  },
});

onMounted(() => {
  lastContains = currentInRender;
  if (props.open === null && props.defaultOpen === null && currentInRender) {
    setOpen(true);
  }
  ready = true;
});

/* 当前项换到了里面（从别处导航过来）：自己展开，否则它藏着，看不出人在哪 */
onUpdated(() => {
  if (currentInRender && !lastContains) setOpen(true);
  lastContains = currentInRender;
  ready = true;
});

/* 收起的侧轨上，二级菜单自己的开关；它不受 open 控制 */
const menuOpen = ref(false);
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
  menuOpen.value = next;
  if (!next) hoverOpened = false;
}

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
          type="button"
          class="ef-rail-item"
          :class="{ 'ef-rail-item--current': scanCurrent() }"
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

.ef-side-rail-sub__menu {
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
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-standard);
}

/* 顶部一条半宽的行动色细条 + 朝下的小三角，和下拉菜单同一套 */
.ef-side-rail-sub__menu::before {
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
  transition: transform var(--ef-duration-base) var(--ef-ease-exit);
  pointer-events: none;
}

.ef-side-rail-sub__menu[data-state="closed"] {
  opacity: 0;
  translate: -4px 0;
}

.ef-side-rail-sub__menu[data-state="closed"]::before {
  transform: scaleX(0);
}

.ef-side-rail-sub__menu-label {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
}

@media (forced-colors: active) {
  .ef-rail-item--current::before {
    background: Highlight;
  }

  .ef-side-rail-sub__list::before {
    background: CanvasText;
  }

  .ef-side-rail-sub__menu {
    border-color: CanvasText;
  }

  .ef-side-rail-sub__menu::before {
    display: none;
  }
}
</style>
