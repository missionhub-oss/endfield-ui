<script lang="ts">
/*
 * 子菜单：菜单里的一行，停留或按 → 时在侧边展开另一块面板。
 *
 * 用法：
 *   <DropdownMenuSub label="导出为">
 *     <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
 *     <DropdownMenuItem>纯文本</DropdownMenuItem>
 *   </DropdownMenuSub>
 *
 *   <DropdownMenuSub label="导出为" :icon-start="Share">…</DropdownMenuSub>
 *
 * 只做一层，不要在子菜单里再套子菜单。Esc 只收起这一级，主菜单留着；
 * 禁用行仍会进入方向键的候选，读屏通过 aria-disabled 知道它不可用。
 */
import type { Component } from "vue";

export type DropdownMenuSubProps = {
  /** 这一行的文字 */
  label?: string;
  /** 文字左侧的图标组件，也可以用 #icon-start 插槽 */
  iconStart?: Component | null;
  /** 这一行不可用；方向键仍然走得到 */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  watchEffect,
  type ComponentPublicInstance,
} from "vue";
import {
  DropdownMenuPortal as RekaDropdownMenuPortal,
  DropdownMenuSub as RekaDropdownMenuSub,
  DropdownMenuSubContent as RekaDropdownMenuSubContent,
  DropdownMenuSubTrigger as RekaDropdownMenuSubTrigger,
} from "reka-ui";
import { TriangleRight } from "../../icons/TriangleRight";
import {
  MENU_VARIANT_KEY,
  elementOf,
  useOverlayScope,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuSubProps>(), {
  disabled: false,
});

const variant = inject(MENU_VARIANT_KEY, computed(() => "plain" as const));

/* 子面板挂在 body 下：从这一行往上找，能找到主面板带着的主题 */
const subTriggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(subTriggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);

/* 开关自己拿着：Esc 才能只收这一级，禁用时也能拒绝展开 */
const subOpen = ref(false);

function onSubOpenChange(next: boolean) {
  if (next && props.disabled) return;
  subOpen.value = next;
}

/* 每次展开前重新取主题和 data-choice：主菜单开着时切了主题也能跟上 */
watch(subOpen, (open) => {
  if (open) sync();
});

const subContentRef = ref<ComponentPublicInstance | null>(null);
let subContentEl: HTMLElement | null = null;

function focusTrigger() {
  nextTick(() => elementOf(subTriggerRef.value)?.focus({ preventScroll: true }));
}

function closeSub() {
  if (!subOpen.value) return;
  subOpen.value = false;
  focusTrigger();
}

/* 参考里 Esc 只退一级；Reka 默认会关掉整棵菜单，所以在捕获阶段截住 */
function onSubEscape(event: KeyboardEvent) {
  if (event.key !== "Escape" || !subOpen.value) return;
  event.preventDefault();
  event.stopPropagation();
  closeSub();
}

/* 子面板在 Presence 里晚于这一层挂载，挂上之后再接捕获监听 */
function bindSubContent(instance: ComponentPublicInstance | null) {
  const el = elementOf(instance);
  if (el === subContentEl) return;
  subContentEl?.removeEventListener("keydown", onSubEscape, true);
  subContentEl = el;
  subContentEl?.addEventListener("keydown", onSubEscape, true);
}

watch(subContentRef, bindSubContent, { flush: "post" });

onBeforeUnmount(() => {
  subContentEl?.removeEventListener("keydown", onSubEscape, true);
  subContentEl = null;
});

/*
 * Reka 的方向键候选会跳过 [data-disabled]；参考要求禁用行也能走到。
 * 只摘掉这个给导航看的属性，ARIA 的 aria-disabled 还留着给读屏。
 */
watchEffect(
  () => {
    if (props.disabled) elementOf(subTriggerRef.value)?.removeAttribute("data-disabled");
  },
  { flush: "post" },
);

/* 动态禁用：已经展开的子面板跟着收起来，焦点回到这一行 */
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) closeSub();
  },
);
</script>

<template>
  <RekaDropdownMenuSub :open="subOpen" @update:open="onSubOpenChange">
    <RekaDropdownMenuSubTrigger ref="subTriggerRef" as-child :disabled="disabled">
      <span class="ef-menu-item ef-menu-item--sub">
        <span class="ef-menu-item__icon" aria-hidden="true">
          <slot name="icon-start">
            <component :is="iconStart" v-if="iconStart" />
          </slot>
        </span>
        <span class="ef-menu-item__label"><slot name="label">{{ label }}</slot></span>
        <span class="ef-menu-item__arrow" aria-hidden="true">
          <TriangleRight :size="10" />
        </span>
      </span>
    </RekaDropdownMenuSubTrigger>

    <RekaDropdownMenuPortal>
      <RekaDropdownMenuSubContent
        ref="subContentRef"
        v-bind="$attrs"
        class="ef-menu ef-menu--sub"
        :side-offset="2"
        :align-offset="-5"
        :collision-padding="5"
        loop
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : theme"
        :data-choice="choice"
      >
        <slot />
      </RekaDropdownMenuSubContent>
    </RekaDropdownMenuPortal>
  </RekaDropdownMenuSub>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-menu {
  @include menu-panel;

  max-height: var(--reka-popper-available-height, calc(100vh - 2rem));
  overflow-y: auto;
  overscroll-behavior: contain;

  --ef-sub-shift-x: 0px;

  /* 淡入 200ms、位移 300ms：两条时长、两条缓动按属性分开走 */
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);

  /* 顶部细条和面板同一拍展开 */
  &::before {
    transition: transform var(--ef-duration-base) var(--ef-ease-exit);
  }

  /* 子面板从这一行旁边挪过来 4px；方向由 Reka 写在 data-side 上 */
  &[data-side="left"] {
    --ef-sub-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-sub-shift-x: -4px;
  }

  /* 进场起点只写在 starting-style：元素一挂上就淡入、挪回原位 */
  @starting-style {
    &[data-state="open"] {
      opacity: 0;
      translate: var(--ef-sub-shift-x) 0;
    }

    &[data-state="open"]::before {
      transform: scaleX(0);
    }
  }

  /*
   * 退场只淡出，不写位移。Reka 的 Presence 只看 animation，不看 transition，
   * 所以补一段不画东西的动画把淡出的 200ms 撑住。
   */
  &[data-state="closed"] {
    opacity: 0;
    animation: ef-sub-exit-hold var(--ef-duration-fast) linear;
  }
}

.ef-menu-item {
  @include menu-item;
}

/* 摘掉 data-disabled 后颜色改看 aria-disabled；行仍可被方向键走到 */
.ef-menu-item[aria-disabled="true"] {
  color: var(--ef-ink-disabled);
}

/* 子面板开着的时候这一行保持高亮：看得出面板是从哪一行出来的 */
.ef-menu-item[data-state="open"] {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-menu-item__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;

  &:empty {
    display: none;
  }

  :deep(svg) {
    width: 1rem;
    height: 1rem;
  }
}

.ef-menu-item__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ef-menu-item__arrow {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-left: 1rem;
  color: var(--ef-ink-secondary);
}

@keyframes ef-sub-exit-hold {
  from,
  to {
    visibility: visible;
  }
}
</style>
