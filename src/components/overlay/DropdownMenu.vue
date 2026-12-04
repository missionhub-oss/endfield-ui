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
 *       <DropdownMenuSeparator />
 *       <DropdownMenuItem tone="danger">销毁</DropdownMenuItem>
 *     </DropdownMenuGroup>
 *   </DropdownMenu>
 *
 * direction、回车、Esc、按首字母跳转都由 Reka 的 Menu 处理；危险项放在最后
 * 并和其他项隔开。strong 是固定的深色面板，当前项整行黄底墨字。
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
import { computed, provide, ref, watch, type ComponentPublicInstance } from "vue";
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
</script>

<template>
  <DropdownMenuRoot :open="open" @update:open="onOpenChange">
    <DropdownMenuTrigger ref="triggerRef" as-child>
      <slot name="trigger" />
    </DropdownMenuTrigger>

    <DropdownMenuPortal>
      <DropdownMenuContent
        v-bind="$attrs"
        class="ef-menu"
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
@use "./overlay-shared" as *;

.ef-menu {
  @include menu-panel;

  max-height: var(--reka-popper-available-height, calc(100vh - 2rem));
  overflow-y: auto;
  overscroll-behavior: contain;

  --ef-menu-shift-x: 0px;
  --ef-menu-shift-y: 0px;

  &[data-side="top"] {
    --ef-menu-shift-y: 4px;
  }

  &[data-side="bottom"] {
    --ef-menu-shift-y: -4px;
  }

  &[data-side="left"] {
    --ef-menu-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-menu-shift-x: -4px;
  }

  /* 进场：淡入 200ms，同时从触发处那一侧挪过来 4px（300ms，和细条同一拍） */
  &[data-state="open"] {
    animation:
      ef-menu-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-menu-shift-in var(--ef-duration-base) var(--ef-ease-exit);

    &::before {
      animation: ef-menu-bar-in var(--ef-duration-base) var(--ef-ease-exit);
    }
  }

  /* 退场只淡出——位移只写在起点上 */
  &[data-state="closed"] {
    animation: ef-menu-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

@keyframes ef-menu-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-menu-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-menu-shift-in {
  from {
    translate: var(--ef-menu-shift-x) var(--ef-menu-shift-y);
  }
}

@keyframes ef-menu-bar-in {
  from {
    transform: scaleX(0);
  }
}
</style>
