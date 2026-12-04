<script lang="ts">
/*
 * 菜单里的一个操作；传 href 或 as 就是一个链接。
 *
 * 用法：
 *   <DropdownMenuItem>
 *     <template #icon-start><Plus /></template>
 *     复制一份
 *   </DropdownMenuItem>
 *   <DropdownMenuItem end="L">锁定</DropdownMenuItem>
 *   <DropdownMenuItem href="#detail" :close-on-click="false">查看详情</DropdownMenuItem>
 *   <DropdownMenuItem tone="danger">销毁</DropdownMenuItem>
 *
 * 危险项放在最后并和其他项隔开；禁用项由 Reka 移出键盘导航。
 */
export type DropdownMenuItemTone = "neutral" | "danger";

export type DropdownMenuItemProps = {
  /** danger 用于删除一类的操作：文字变红，放在最后并和其他项隔开 */
  tone?: DropdownMenuItemTone;
  /** 行尾的补充：快捷键、计数。也可以用 #end 插槽 */
  end?: string | number;
  disabled?: boolean;
  /** 点了之后是否关掉菜单。操作项默认关，链接项默认不关 */
  closeOnClick?: boolean;
  /** 传了就渲染成链接 */
  href?: string;
  target?: string;
  rel?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理 */
  as?: string | Component;
};
</script>

<script setup lang="ts">
import { computed, type Component } from "vue";
import { DropdownMenuItem as RekaDropdownMenuItem } from "reka-ui";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuItemProps>(), {
  tone: "neutral",
  disabled: false,
  closeOnClick: undefined,
});

const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const tag = computed(() => props.as ?? (props.href !== undefined ? "a" : "div"));
const linkHref = computed(() => (props.disabled ? undefined : props.href));

/* 操作项默认关了菜单；链接项默认不关，让用户还能继续看 */
const shouldClose = computed(() => props.closeOnClick ?? !isLink.value);

function onSelect(event: Event) {
  if (!shouldClose.value) event.preventDefault();
}
</script>

<template>
  <RekaDropdownMenuItem
    v-bind="$attrs"
    as-child
    :disabled="disabled"
    @select="onSelect"
  >
    <component
      :is="tag"
      class="ef-menu-item"
      :data-tone="tone"
      :href="isLink ? linkHref : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
    >
      <span class="ef-menu-item__icon" aria-hidden="true">
        <slot name="icon-start" />
      </span>
      <span class="ef-menu-item__label"><slot /></span>
      <span class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </component>
  </RekaDropdownMenuItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-menu-item {
  @include menu-item;
}

.ef-menu-item[data-tone="danger"] {
  color: var(--ef-danger);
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
