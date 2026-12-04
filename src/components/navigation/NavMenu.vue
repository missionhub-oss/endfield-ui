<script lang="ts">
/*
 * 全屏菜单的公开类型与关闭上下文。
 *
 * 菜单里的 NavMenuItem 通过注入的 close 函数在点选后关掉菜单；
 * 它不在 NavMenu 里时拿到的是空函数，单独用也不会报错。
 */
import type { InjectionKey } from "vue";

export type NavMenuProps = {
  /** 菜单的名称，读屏打开时读它；没有 brand 时也显示在最上面一行。省略时用 navLabel。 */
  title?: string;
  /** 受控开合；不传时组件自己记。 */
  open?: boolean;
  /** 非受控时的初始状态。 */
  defaultOpen?: boolean;
  /** 背景底部的一行镂空巨字，纯装饰。写一个短词。 */
  ghost?: string;
  /** 里面那组栏目的名称。 */
  navLabel?: string;
  /** 关闭钮的可访问名称。 */
  closeLabel?: string;
};

/** 点栏目后关菜单；NavMenuItem 注入这个。 */
export const navMenuCloseKey: InjectionKey<() => void> = Symbol("NavMenuClose");
</script>

<script setup lang="ts">
/*
 * 全屏菜单：窄屏上顶栏的菜单钮打开的那一整屏栏目。
 *
 * 用法：
 *   <NavMenu title="菜单" ghost="Seventh">
 *     <template #trigger><IconButton aria-label="打开菜单"><Menu /></IconButton></template>
 *     <template #brand><BrandMark /></template>
 *     <NavMenuItem href="/overview" current>总览</NavMenuItem>
 *   </NavMenu>
 *
 * 槽位：
 *   #trigger   菜单钮（通常是一个 IconButton）
 *   #brand     最上面一行左边的标志
 *   #title     菜单名称，优先于 title 属性
 *   #default   NavMenuItem
 *   #tools     导航项下面的一排工具按钮
 *   #footer    底部通宽的主行动块
 */
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "reka-ui";
import {
  computed,
  defineComponent,
  nextTick,
  provide,
  ref,
  useSlots,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { Close } from "../../icons/Close";
import IconButton from "../action/IconButton.vue";
import { navActionLayoutKey } from "./NavAction.vue";
import { useControllableState } from "../../composables/useControllableState";
import { elementOf, useOverlayScope } from "../overlay/overlay-style";

const props = withDefaults(defineProps<NavMenuProps>(), {
  open: undefined,
  defaultOpen: false,
  navLabel: "主导航",
  closeLabel: "关闭菜单",
});

const emit = defineEmits<{ "update:open": [open: boolean] }>();
const slots = useSlots();

const [isOpen, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen,
  onChange: (next) => emit("update:open", next),
});

const hasBrand = computed(() => Boolean(slots.brand));
const resolvedTitle = computed(() => props.title || props.navLabel);
const bodyRef = ref<HTMLElement | null>(null);

/* 菜单挂在 body 下，把触发处的 data-theme / data-choice 一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
/*
 * 根主题不抄到浮层上：只在触发处有局部 data-theme（含 inverse）时才写。
 * 不写就继续继承 <html>，打开期间切亮 / 暗也会跟着走。
 */
const hasLocalTheme = ref(false);
function syncScope() {
  sync();
  const themed = anchor.value?.closest<HTMLElement>("[data-theme]") ?? null;
  hasLocalTheme.value = !!themed && themed !== document.documentElement;
}
watch(isOpen, (next) => {
  if (next) syncScope();
});
/* 触发元素在挂载后才出现；defaultOpen 不经过 isOpen 的 watch */
watch(
  anchor,
  (element) => {
    if (isOpen.value && element) syncScope();
  },
  { flush: "post" },
);

/* 栏目点完自己关菜单；点"切换语言"这类不该关的项时，NavMenuItem 会跳过 */
provide(navMenuCloseKey, () => setOpen(false));

/*
 * 只有底部行动区按通宽排：工具带和栏目里的 NavAction 不写 layout 时仍是 inline。
 * 用一个不发 DOM 的小组件把 provide 限制在 footer 的子树里。
 */
const NavActionBlock = defineComponent({
  name: "NavMenuActionBlock",
  setup(_, { slots: innerSlots }) {
    provide(navActionLayoutKey, "block");
    return () => innerSlots.default?.();
  },
});

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 焦点先落在第一个栏目上，而不是右上角的关闭钮：
 * 菜单一打开就是给人选栏目，关闭是退路。
 */
function handleOpenAutoFocus(event: Event) {
  const first = bodyRef.value?.querySelector<HTMLElement>(FOCUSABLE);
  if (!first) return;
  event.preventDefault();
  nextTick(() => first.focus({ preventScroll: true }));
}
</script>

<template>
  <DialogRoot :open="isOpen" @update:open="setOpen">
    <DialogTrigger v-if="$slots.trigger" ref="triggerRef" as-child>
      <slot name="trigger" />
    </DialogTrigger>

    <DialogPortal>
      <!-- 不画遮罩，但要它把背景滚动锁住（Reka 只在有 overlay 时锁） -->
      <DialogOverlay class="ef-nav-menu__overlay" />
      <DialogContent
        v-bind="$attrs"
        class="ef-nav-menu"
        aria-modal="true"
        :aria-describedby="undefined"
        :data-theme="hasLocalTheme ? theme : undefined"
        :data-choice="choice"
        @open-auto-focus="handleOpenAutoFocus"
      >
        <!-- 和顶栏等高：关闭钮正好落在菜单钮的位置上 -->
        <div class="ef-nav-menu__bar">
          <div class="ef-nav-menu__brand">
            <slot name="brand" />
            <DialogTitle
              :class="[
                'ef-nav-menu__title',
                { 'ef-nav-menu__title--sr': hasBrand },
              ]"
            >
              <slot name="title">{{ resolvedTitle }}</slot>
            </DialogTitle>
          </div>
          <DialogClose as-child>
            <IconButton :aria-label="closeLabel">
              <Close />
            </IconButton>
          </DialogClose>
        </div>

        <div ref="bodyRef" class="ef-nav-menu__body">
          <nav :aria-label="navLabel">
            <ul class="ef-nav-menu__list">
              <slot />
            </ul>
          </nav>

          <div class="ef-nav-menu__tools"><slot name="tools" /></div>

          <!-- 栏目和底部按钮之间的空白；巨字贴着它的下沿，下半截被裁掉 -->
          <div
            aria-hidden="true"
            :class="[
              'ef-nav-menu__spacer',
              { 'ef-nav-menu__spacer--ghost': ghost },
            ]"
          >
            <span v-if="ghost" class="ef-nav-menu__ghost">{{ ghost }}</span>
          </div>

          <div class="ef-nav-menu__footer">
            <NavActionBlock><slot name="footer" /></NavActionBlock>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 只为锁滚动存在，不画也不挡住菜单 */
.ef-nav-menu__overlay {
  display: none;
}

.ef-nav-menu {
  line-height: 1.6;
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ef-surface);
  color: var(--ef-ink);
  outline: none;

  /* 整层淡入；里面的栏目另有自己的入场（见 NavMenuItem） */
  &[data-state="open"] {
    animation: ef-nav-menu-in var(--ef-duration-fast) var(--ef-ease-standard)
      both;
  }

  &[data-state="closed"] {
    animation: ef-nav-menu-out var(--ef-duration-fast) var(--ef-ease-standard)
      both;
  }
}

@keyframes ef-nav-menu-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-nav-menu-out {
  to {
    opacity: 0;
  }
}

/* --- 最上面一行：标志 → 名称 → 关闭钮 ------------------------------ */

.ef-nav-menu__bar {
  display: flex;
  height: 3.5rem;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
  border-bottom: 1px solid var(--ef-line);
  padding-inline: 1rem;
  background: var(--ef-surface);
}

.ef-nav-menu__brand {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
}

.ef-nav-menu__title {
  overflow: hidden;
  font-size: var(--ef-text-base);
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 有标志时菜单名只留给读屏；--sr 给 Vue 的插槽，:has 兜底原生插槽晚到 */
.ef-nav-menu__title--sr,
.ef-nav-menu__brand:has(> :not(.ef-nav-menu__title)) .ef-nav-menu__title {
  @include sr-only;
}

/* --- 主体：栏目 → 工具带 → 空白 → 底部按钮 ------------------------- */

.ef-nav-menu__body {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ef-nav-menu__list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1rem;
}

.ef-nav-menu__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-inline: 1rem;
  padding: 0.25rem;
  background: var(--ef-surface-muted);
}

/* 槽位没给内容时不占位：自定义元素的原生插槽可能晚到 */
.ef-nav-menu__tools:empty,
.ef-nav-menu__footer:empty {
  display: none;
}

.ef-nav-menu__spacer {
  position: relative;
  flex: 1;
  overflow: hidden;
}

/* 有巨字时留出高度，否则巨字会把栏目顶上去 */
.ef-nav-menu__spacer--ghost {
  min-height: 5rem;
}

/* 描边巨字：字形透明，只留一圈浅色线，贴着底部裁掉下四分之一 */
.ef-nav-menu__ghost {
  position: absolute;
  bottom: 0;
  left: 1rem;
  translate: 0 25%;
  color: transparent;
  font-family: var(--ef-font-display);
  font-size: clamp(5rem, 10.4vw, 12.5rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  white-space: nowrap;
  text-transform: uppercase;
  font-variation-settings: "wdth" 125;
  -webkit-text-stroke: 1.5px
    color-mix(in srgb, var(--ef-ink) 22%, transparent);
  pointer-events: none;
  user-select: none;
}

/* 装饰字不进打印，也不跟着页面被选中 */
@media print {
  .ef-nav-menu__ghost {
    display: none;
  }
}

.ef-nav-menu__footer {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1rem;
}

/* --- 高对比模式：底色被系统换掉，补线保持分界 ---------------------- */

@media (forced-colors: active) {
  .ef-nav-menu {
    background: Canvas;
    color: CanvasText;
  }

  .ef-nav-menu__bar,
  .ef-nav-menu__tools {
    background: Canvas;
  }

  .ef-nav-menu__bar {
    border-bottom-color: CanvasText;
  }

  /* 高对比下整行装饰字去掉，只留空白，别让它抢正文 */
  .ef-nav-menu__ghost {
    display: none;
  }
}
</style>
