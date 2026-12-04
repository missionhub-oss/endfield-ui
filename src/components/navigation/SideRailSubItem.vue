<script lang="ts">
import type { Component } from "vue";

/* 公开类型：二级里的一个去处。 */
export type SideRailSubItemProps = {
  /** 当前所在的页面：墨色、加粗，引线在这一段变成粗条；输出 aria-current="page"。 */
  current?: boolean;
  disabled?: boolean;
  /** 传了就渲染成链接。 */
  href?: string;
  target?: string;
  rel?: string;
  /** 换成路由库的链接组件，例如 RouterLink。 */
  as?: string | Component;
  /** 没有 href 和 as 时渲染成按钮。 */
  onClick?: (event: MouseEvent) => void;
};
</script>

<script setup lang="ts">
/*
 * 二级里的一项。直接放在 SideRailSub 里。
 *
 * 用法：
 *   <SideRailSubItem href="/archive/people" current>人员</SideRailSubItem>
 *   <SideRailSubItem href="/archive/stations" disabled>站点</SideRailSubItem>
 *
 * 展开的侧轨里是列表项；收起的侧轨里是弹出菜单里的菜单项。
 * 当前项的线只画一处：列表里是引线上的粗条，菜单里是左缘的竖条。
 */
import { computed, inject } from "vue";
import { DropdownMenuItem } from "reka-ui";
import { sideRailSubKey } from "./context";

const props = withDefaults(defineProps<SideRailSubItemProps>(), {
  current: false,
  disabled: false,
});

defineOptions({ inheritAttrs: false });

const sub = inject(sideRailSubKey, null);
const placement = computed(() => sub?.placement.value ?? "list");

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);

const tag = computed(() => {
  if (props.as) return props.as;
  return props.href !== undefined ? "a" : "button";
});

const linkHref = computed(() => (props.disabled ? undefined : props.href));

const listClasses = computed(() => [
  "ef-side-rail-subitem",
  {
    /* 当前项即使被禁用，引线上的粗条也要留着；文字颜色由 --disabled 压回去 */
    "ef-side-rail-subitem--current": props.current,
    "ef-side-rail-subitem--disabled": props.disabled,
  },
]);

const menuClasses = computed(() => [
  "ef-side-rail-subitem--menu",
  {
    /* 参考里菜单当前项不看 disabled：禁用仍有当前底色和左竖条 */
    "is-current": props.current,
    "is-disabled": props.disabled,
  },
]);

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.(event);
}
</script>

<template>
  <!-- 收起的侧轨：这一项是弹出菜单里的一个菜单项 -->
  <DropdownMenuItem
    v-if="placement === 'menu'"
    as-child
    :disabled="disabled"
  >
    <!-- as 也要在菜单里生效：路由链接组件不能退化成普通 <a> -->
    <component
      :is="tag"
      v-bind="$attrs"
      :class="menuClasses"
      :href="isLink ? linkHref : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
      :type="tag === 'button' ? 'button' : undefined"
      :disabled="tag === 'button' ? disabled : undefined"
      :aria-disabled="disabled || undefined"
      :aria-current="current ? 'page' : undefined"
      :data-disabled="disabled ? '' : undefined"
      @click="handleClick"
    >
      <span class="ef-side-rail-subitem__label"><slot /></span>
      <span class="ef-side-rail-subitem__end"><slot name="end" /></span>
    </component>
  </DropdownMenuItem>

  <!-- 展开的侧轨：普通列表项，整行样式只在可点控件上，文字才对得齐父项 -->
  <li v-else>
    <!-- 用户传的 to 等属性要落在真正的链接上，不能留在 <li> 上 -->
    <component
      :is="tag"
      v-bind="$attrs"
      :class="listClasses"
      :href="isLink ? linkHref : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
      :type="tag === 'button' ? 'button' : undefined"
      :disabled="tag === 'button' ? disabled : undefined"
      :role="isLink && disabled ? 'link' : undefined"
      :aria-disabled="disabled || undefined"
      :aria-current="current ? 'page' : undefined"
      :data-disabled="disabled ? '' : undefined"
      @click="handleClick"
    >
      <span class="ef-side-rail-subitem__label"><slot /></span>
      <span class="ef-side-rail-subitem__end"><slot name="end" /></span>
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 文字和父项的文字对齐：20px 内边距 + 24px 图标位 + 12px 间隔 */
.ef-side-rail-subitem {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  height: 2.5rem;
  padding-left: 3.5rem;
  padding-right: 1rem;
  border: 0;
  background: transparent;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  /* 参考 text-sm 自带 1.4 行高，紧凑行里不跟随全局 1.5 */
  line-height: 1.4;
  text-align: left;
  text-decoration: none;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;
}

.ef-side-rail-subitem:hover:not(.ef-side-rail-subitem--disabled) {
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
}

/* 当前项被禁用时只留引线上的粗条，文字仍走 disabled 的次要色、不加粗 */
.ef-side-rail-subitem--current:not(.ef-side-rail-subitem--disabled) {
  color: var(--ef-ink);
  font-weight: 700;
}

/* 引线在当前项这一段换成粗条 */
.ef-side-rail-subitem--current::before {
  content: "";
  position: absolute;
  top: 0.5rem;
  bottom: 0.5rem;
  left: 1.9375rem;
  width: 0.1875rem;
  background: var(--ef-ink);
}

.ef-side-rail-subitem--disabled {
  color: var(--ef-ink-disabled);
  cursor: not-allowed;
}

.ef-side-rail-subitem__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-side-rail-subitem__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}
.ef-side-rail-subitem__end:empty { display: none; }

/* --- 弹出菜单里的项 ----------------------------------------------- */

.ef-side-rail-subitem--menu {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.25rem;
  padding: 0.375rem 0.75rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  text-decoration: none;
  user-select: none;
  cursor: default;
  @include focus-ring-inset;
}

.ef-side-rail-subitem--menu[data-highlighted]:not(.is-current) {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-side-rail-subitem--menu.is-current {
  background: var(--ef-surface-muted);
  font-weight: 500;
}

.ef-side-rail-subitem--menu.is-current::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 0.1875rem;
  background: var(--ef-ink);
}

.ef-side-rail-subitem--menu.is-disabled {
  color: var(--ef-ink-disabled);
}

@media (forced-colors: active) {
  .ef-side-rail-subitem--current::before,
  .ef-side-rail-subitem--menu.is-current::before {
    background: Highlight;
  }

  .ef-side-rail-subitem--disabled,
  .ef-side-rail-subitem--menu.is-disabled {
    color: GrayText;
  }
}
</style>
