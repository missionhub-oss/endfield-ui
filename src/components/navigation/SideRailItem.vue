<script lang="ts">
import type { Component } from "vue";

/* 这些 DOM 属性属于列表项本身；to、replace 等路由参数交给可点的控件 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

const isRootAttr = (name: string) =>
  // RouterLink 的 prop 恰好也是 aria- 开头，但它属于链接组件
  name !== "aria-current-value" &&
  (name === "class" ||
    name === "style" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(name));

/* 公开类型：一个栏目能是链接、按钮，也能交给路由库。 */
export type SideRailItemProps = {
  /** 图标；也可以用 #icon 插槽。收起时只剩它，所以每一项都要有。 */
  icon?: Component;
  /** 当前所在的栏目：墨色 + 左缘一条短竖条，输出 aria-current="page"。 */
  current?: boolean;
  disabled?: boolean;
  /** 传了就渲染成链接。 */
  href?: string;
  target?: string;
  rel?: string;
  /** 换成路由库的链接组件，例如 RouterLink；`to` 等它自己的参数写在组件上，会转给它。 */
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
 *   <SideRailItem :as="RouterLink" to="/archive">档案</SideRailItem>
 *   <SideRailItem @click="openSettings">设置</SideRailItem>
 *
 * 图标必填：收起成 64px 时只剩它。传 prop 或插槽都行。
 *   <SideRailItem :icon="GridIcon">总览</SideRailItem>
 *   <SideRailItem><template #icon><GridIcon /></template>总览</SideRailItem>
 *   <template #end><Badge :count="12" /></template>
 */
import { computed, inject, onMounted, useAttrs } from "vue";
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from "reka-ui";
import { sideRailKey } from "./context";

/* 外层 <li> 承接 id、data-*、aria-* 等根属性；to、replace 等路由参数交给真正的控件 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SideRailItemProps>(), {
  current: false,
  disabled: false,
});

const slots = defineSlots<{
  /** 图标；收起时只剩它，所以每一项都要有。 */
  icon(): unknown;
  /** 栏目的名称。收起时看不见，但仍然是这一项的可访问名称。 */
  default(): unknown;
  /** 行尾的补充：计数、角标。收起时不显示。 */
  end?(): unknown;
}>();

/* 图标是收起态唯一可见的内容：没传时开发期提醒，别让 64px 的行空着 */
if (import.meta.env.DEV) {
  onMounted(() => {
    if (!slots.icon && !props.icon) {
      console.warn(
        "[SideRailItem] 缺少图标：请传 icon 或 #icon 插槽，收起时这一项会是空白。",
      );
    }
  });
}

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

const attrs = useAttrs();

/* attrs 不是响应式对象：每次渲染现读，别放进 computed 缓存 */
function rootAttrs() {
  const onRoot: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "class" || name === "style") continue;
    if (isRootAttr(name)) onRoot[name] = value;
  }
  return onRoot;
}

function controlAttrs() {
  const onControl: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "class" || name === "style") continue;
    if (!isRootAttr(name)) onControl[name] = value;
  }
  return onControl;
}

/*
 * 只把当前形态真正用得上的属性交给控件。
 * 显式绑 undefined 会把 RouterLink 算好的 href 和它自己的
 * role / aria-current / target / rel 一起覆盖掉，所以按条件拼对象。
 */
function controlProps(popupOpen: boolean): Record<string, unknown> {
  return {
    ...controlAttrs(),
    ...(tag.value === "button"
      ? { type: "button", disabled: props.disabled }
      : {}),
    ...(isLink.value && props.href !== undefined && !props.disabled
      ? { href: props.href }
      : {}),
    ...(isLink.value && props.target !== undefined
      ? { target: props.target }
      : {}),
    ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
    ...(isLink.value && props.disabled ? { role: "link" } : {}),
    ...(props.disabled ? { "aria-disabled": "true" } : {}),
    ...(props.current ? { "aria-current": "page" } : {}),
    ...(props.disabled ? { "data-disabled": "" } : {}),
    ...(popupOpen ? { "data-popup-open": "" } : {}),
  };
}

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.(event);
}
</script>

<template>
  <li
    v-bind="rootAttrs()"
    :class="['ef-side-rail-item', $attrs.class]"
    :style="$attrs.style"
  >
    <TooltipProvider>
      <TooltipRoot
        v-slot="{ open: popupOpen }"
        :delay-duration="0"
        :disabled="!collapsed || disabled"
      >
        <TooltipTrigger as-child>
          <component
            :is="tag"
            v-bind="controlProps(popupOpen)"
            :class="classes"
            @click="handleClick"
          >
            <span class="ef-side-rail-item__icon" aria-hidden="true">
              <slot name="icon">
                <component :is="icon" v-if="icon" />
              </slot>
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
.ef-rail-item[data-popup-open]:not(.ef-rail-item--disabled) {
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
  animation: ef-rail-tip-in var(--ef-duration-fast) var(--ef-ease-exit);
}

/* 退场用 animation 而不是 transition：reka-ui 的 Presence 只认 animation-name，
 * transition 会被当作没有退场动画而立即卸载节点 */
.ef-side-rail-item__tip[data-state="closed"] {
  clip-path: inset(0 100% 0 0);
  animation: ef-rail-tip-out var(--ef-duration-fast) var(--ef-ease-exit) forwards;
}

@keyframes ef-rail-tip-in {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0);
  }
}

@keyframes ef-rail-tip-out {
  from {
    clip-path: inset(0);
  }
  to {
    clip-path: inset(0 100% 0 0);
  }
}

/* reka 在浮层内容外包了一层透明矩形；只对本组件的浮层关掉命中，点击穿过去 */
:global(
  [data-reka-popper-content-wrapper]:has(> .ef-side-rail-item__tip)
) {
  pointer-events: none;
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
