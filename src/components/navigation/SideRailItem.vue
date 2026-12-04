<script lang="ts">
import type { Component } from "vue";

/* 公开类型：一个栏目能是链接、按钮，也能交给路由库。 */
export type SideRailItemProps = {
  /** 当前所在的栏目：墨色 + 左缘一条短竖条，输出 aria-current="page"。 */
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
 * 侧轨里的一个栏目。
 *
 * 用法：
 *   <SideRailItem href="/overview" current>总览</SideRailItem>
 *   <SideRailItem :as="RouterLink" href="/archive">档案</SideRailItem>
 *   <SideRailItem @click="openSettings">设置</SideRailItem>
 *
 * 图标必填：收起成 64px 时只剩它。
 *   <template #icon><GridIcon /></template>
 *   <template #end><Badge :count="12" /></template>
 */
import { computed, inject } from "vue";
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from "reka-ui";
import { sideRailKey } from "./context";

const props = withDefaults(defineProps<SideRailItemProps>(), {
  current: false,
  disabled: false,
});

const rail = inject(sideRailKey, null);
const collapsed = computed(() => rail?.collapsed.value ?? false);

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);

const tag = computed(() => {
  if (props.as) return props.as;
  return props.href !== undefined ? "a" : "button";
});

const classes = computed(() => [
  "ef-rail-item",
  {
    "ef-rail-item--current": props.current && !props.disabled,
    "ef-rail-item--disabled": props.disabled,
  },
]);

/* 禁用的链接去掉 href，保留 link 角色，让读屏仍能读出“不可用” */
const linkHref = computed(() =>
  props.disabled ? undefined : props.href,
);

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.(event);
}
</script>

<template>
  <li class="ef-side-rail-item">
    <TooltipProvider>
      <TooltipRoot
        :delay-duration="0"
        :disabled="!collapsed || disabled"
      >
        <TooltipTrigger as-child>
          <component
            :is="tag"
            :class="classes"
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
            <span class="ef-side-rail-item__icon" aria-hidden="true">
              <slot name="icon" />
            </span>

            <!-- 收起时文字只留给读屏；浮出来的那块只给眼睛看 -->
            <span
              class="ef-side-rail-item__label"
              :class="{ 'ef-side-rail-item__label--hidden': collapsed }"
            >
              <slot />
            </span>

            <span v-if="!collapsed" class="ef-side-rail-item__end">
              <slot name="end" />
            </span>
          </component>
        </TooltipTrigger>

        <TooltipPortal v-if="collapsed && !disabled">
          <TooltipContent
            side="right"
            align="center"
            :side-offset="0"
            class="ef-side-rail-item__tip"
            aria-hidden="true"
          >
            <slot />
          </TooltipContent>
        </TooltipPortal>
      </TooltipRoot>
    </TooltipProvider>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一行栏目的样子；SideRailSub 的父项也画成同一套 */
.ef-rail-item {
  line-height: 1.4;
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

.ef-rail-item:hover:not(.ef-rail-item--disabled) {
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
}

/* 收起时浮出来的文字还开着：这一项保持同样的底，两块连成一条 */
.ef-rail-item[data-state="open"]:not(.ef-rail-item--disabled) {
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

.ef-rail-item--disabled {
  color: var(--ef-ink-disabled);
  cursor: not-allowed;
}

.ef-side-rail-item__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
}

.ef-side-rail-item__icon :deep(svg) {
  width: 1.25rem;
  height: 1.25rem;
}

.ef-side-rail-item__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-side-rail-item__label--hidden {
  @include sr-only;
}

.ef-side-rail-item__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}
.ef-side-rail-item__end:empty { display: none; }

/* 收起时从侧轨一侧拉开的一块底，高度跟着触发它的那一项 */
.ef-side-rail-item__tip {
  z-index: var(--ef-z-overlay);
  display: flex;
  align-items: center;
  height: var(--reka-popper-anchor-height, 3rem);
  padding-left: 0.25rem;
  padding-right: 1.25rem;
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  clip-path: inset(0);
  transition: clip-path var(--ef-duration-fast) var(--ef-ease-exit);
}

.ef-side-rail-item__tip[data-state="closed"] {
  clip-path: inset(0 100% 0 0);
}

@media (forced-colors: active) {
  .ef-rail-item--current::before {
    background: Highlight;
  }

  .ef-rail-item--disabled {
    color: GrayText;
  }

  .ef-side-rail-item__tip {
    border: 1px solid ButtonText;
  }
}
</style>
