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
import { computed, provide, ref, watch, type ComponentPublicInstance } from "vue";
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

function onOpenChange(next: boolean) {
  if (next) sync();
  setOpen(next);
}
</script>

<template>
  <ContextMenuRoot :open="open" @update:open="onOpenChange">
    <ContextMenuTrigger ref="triggerRef" as-child :disabled="disabled">
      <slot name="trigger" />
    </ContextMenuTrigger>

    <ContextMenuPortal>
      <ContextMenuContent
        v-bind="$attrs"
        class="ef-menu"
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : theme"
        :data-choice="choice"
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

  &[data-state="open"] {
    animation:
      ef-context-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-context-shift-in var(--ef-duration-base) var(--ef-ease-exit);

    &::before {
      animation: ef-context-bar-in var(--ef-duration-base) var(--ef-ease-exit);
    }
  }

  &[data-state="closed"] {
    animation: ef-context-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

/* 右键菜单也沿用面板的 4px 位移；方向由 Reka 写在 data-side 上 */
@keyframes ef-context-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-context-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-context-shift-in {
  from {
    translate: var(--ef-context-shift-x) var(--ef-context-shift-y);
  }
}

@keyframes ef-context-bar-in {
  from {
    transform: scaleX(0);
  }
}
</style>
