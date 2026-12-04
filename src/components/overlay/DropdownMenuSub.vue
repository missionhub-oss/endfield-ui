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
 * 只做一层，不要在子菜单里再套子菜单。
 */
export type DropdownMenuSubProps = {
  /** 这一行的文字 */
  label?: string;
  /** 文字左侧的图标，也可以用 #icon-start */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import { computed, inject, ref, type ComponentPublicInstance } from "vue";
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
const { theme } = useOverlayScope(anchor);
</script>

<template>
  <RekaDropdownMenuSub>
    <RekaDropdownMenuSubTrigger ref="subTriggerRef" as-child :disabled="disabled">
      <span class="ef-menu-item ef-menu-item--sub">
        <span class="ef-menu-item__icon" aria-hidden="true">
          <slot name="icon-start" />
        </span>
        <span class="ef-menu-item__label"><slot name="label">{{ label }}</slot></span>
        <span class="ef-menu-item__arrow" aria-hidden="true">
          <TriangleRight :size="10" />
        </span>
      </span>
    </RekaDropdownMenuSubTrigger>

    <RekaDropdownMenuPortal>
      <RekaDropdownMenuSubContent
        v-bind="$attrs"
        class="ef-menu ef-menu--sub"
        :side-offset="2"
        :align-offset="-5"
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : theme"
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

  &[data-state="open"] {
    animation:
      ef-sub-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-sub-shift-in var(--ef-duration-base) var(--ef-ease-exit);

    &::before {
      animation: ef-sub-bar-in var(--ef-duration-base) var(--ef-ease-exit);
    }
  }

  &[data-state="closed"] {
    animation: ef-sub-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }

  /* 子面板从这一行旁边挪过来 4px；方向由 Reka 写在 data-side 上 */
  &[data-side="left"] {
    --ef-sub-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-sub-shift-x: -4px;
  }
}

.ef-menu-item {
  @include menu-item;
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

@keyframes ef-sub-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-sub-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-sub-shift-in {
  from {
    translate: var(--ef-sub-shift-x) 0;
  }
}

@keyframes ef-sub-bar-in {
  from {
    transform: scaleX(0);
  }
}
</style>
