<script setup lang="ts">
/*
 * 工具栏里的一组钮：读屏里算成一组，看上去和普通的一排没有区别。
 *
 * 用法：
 *   <ToolbarGroup aria-label="单据" disabled>
 *     <ToolbarButton>打印</ToolbarButton>
 *     <ToolbarButton>导出</ToolbarButton>
 *   </ToolbarGroup>
 *
 * 要视觉上的分隔，在组和组之间放 ToolbarSeparator；组本身不画线。
 */
import { computed, provide, useAttrs } from "vue";
import {
  TOOLBAR_GROUP_DISABLED,
  useToolbarContext,
} from "./Toolbar.vue";

const props = withDefaults(
  defineProps<{
    /** 这一组管什么。必填，写成 aria-label。 */
    ariaLabel?: string;
    /** 整组禁用。 */
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const attrs = useAttrs();
const ariaLabel = computed(
  () => props.ariaLabel ?? (attrs["aria-label"] as string | undefined),
);
const toolbar = useToolbarContext();
const isDisabled = computed(() => props.disabled || toolbar.disabled.value);

/* 只传给组里的按钮，不改变按钮自己的 disabled 状态 */
provide(TOOLBAR_GROUP_DISABLED, isDisabled);
</script>

<template>
  <div
    role="group"
    :aria-label="ariaLabel"
    :data-orientation="toolbar.orientation.value"
    :data-disabled="isDisabled ? '' : undefined"
    :class="[
      'ef-toolbar-group',
      `ef-toolbar-group--${toolbar.orientation.value}`,
    ]"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
.ef-toolbar-group {
  display: flex;
  gap: 0.125rem;
}

.ef-toolbar-group--horizontal {
  flex-wrap: wrap;
  align-items: center;
}

.ef-toolbar-group--vertical {
  flex-direction: column;
}
</style>
