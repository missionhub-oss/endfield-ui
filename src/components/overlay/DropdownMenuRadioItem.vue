<script lang="ts">
/*
 * 单选菜单里的一个选项。当前项整行高亮，行尾仍可放补充。
 *
 * 用法：
 *   <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
 *   <DropdownMenuRadioItem value="name" end="N">按名称</DropdownMenuRadioItem>
 */
export type DropdownMenuRadioItemProps = {
  value: string;
  disabled?: boolean;
  /** 行尾的补充 */
  end?: string | number;
  /** 选了之后是否关掉菜单，默认关 */
  closeOnClick?: boolean;
};
</script>

<script setup lang="ts">
import { computed, inject } from "vue";
import { DropdownMenuRadioItem as RekaDropdownMenuRadioItem } from "reka-ui";
import {
  MENU_RADIO_DISABLED_KEY,
  MENU_VARIANT_KEY,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuRadioItemProps>(), {
  disabled: false,
  closeOnClick: true,
});

const variant = inject(MENU_VARIANT_KEY, computed(() => "plain" as const));
const groupDisabled = inject(MENU_RADIO_DISABLED_KEY, computed(() => false));
const isDisabled = computed(() => props.disabled || groupDisabled.value);

function onSelect(event: Event) {
  if (!props.closeOnClick) event.preventDefault();
}
</script>

<template>
  <RekaDropdownMenuRadioItem
    v-slot="{ checked }"
    v-bind="$attrs"
    as-child
    :value="value"
    :disabled="isDisabled"
    @select="onSelect"
  >
    <span
      class="ef-menu-item"
      :class="{
        'is-current': checked && variant === 'plain',
        'is-current-strong': checked && variant === 'strong',
      }"
    >
      <span class="ef-menu-item__label"><slot /></span>
      <span class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </span>
  </RekaDropdownMenuRadioItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-menu-item {
  @include menu-item;
}

/* 不是当前项的选项才有悬停底；当前项的底不能被悬停盖掉 */
.ef-menu-item.is-current {
  @include menu-item-current;
}

.ef-menu-item.is-current-strong {
  @include menu-item-current-strong;
}

.ef-menu-item__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ef-menu-item__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-left: 1rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);

  &:empty {
    display: none;
  }
}
</style>
