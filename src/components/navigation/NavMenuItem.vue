<script lang="ts">
/*
 * 全屏菜单里一个栏目的公开类型。
 */
import type { Component } from "vue";

/* 这些 DOM 属性属于列表项本身；换成 as 链接组件时仍留在 <li> 上 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

const isRootAttr = (name: string) =>
  // RouterLink 的 aria-current-value 也是 aria- 开头，但它属于链接组件
  name !== "aria-current-value" &&
  (name === "class" ||
    name === "style" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(name));

export type NavMenuItemProps = {
  /** 图标组件；也可以用 #icon 插槽。 */
  icon?: Component | null;
  /** 当前所在的栏目：整条变信号黄，输出 aria-current="page"。 */
  current?: boolean;
  disabled?: boolean;
  /** 点了之后是否关掉菜单，默认关。 */
  closeOnClick?: boolean;
  /** 传了就渲染成链接。 */
  href?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理；to 等路由参数会转给它。 */
  as?: string | Component;
  target?: string;
  rel?: string;
};
</script>

<script setup lang="ts">
/*
 * 全屏菜单里的一个栏目。
 *
 * 用法：
 *   <NavMenuItem href="/overview" current>
 *     <template #icon><Grid /></template>
 *     总览
 *   </NavMenuItem>
 *   <NavMenuItem href="/archive" :icon="Archive">档案</NavMenuItem>
 *   <NavMenuItem :as="RouterLink" to="/archive">档案</NavMenuItem>
 *   <NavMenuItem @click="switchLanguage" :close-on-click="false">切换语言</NavMenuItem>
 *   <NavMenuItem disabled>设置</NavMenuItem>
 *
 * as 换成路由链接组件时，to、replace、prefetch 等参数转给链接；
 * id、class、data-*、aria-* 留在外层 <li>。
 *
 * 槽位：
 *   #icon      图标，后面跟一条竖向分隔线；也可以用 icon 属性
 *   #default   栏目名
 */
import { computed, inject, useAttrs } from "vue";
import { ArrowRight } from "../../icons/ArrowRight";
import { navMenuCloseKey } from "./NavMenu.vue";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<NavMenuItemProps>(), {
  current: false,
  disabled: false,
  closeOnClick: true,
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();
const isCustomElement = useIsCustomElement();
const close = inject(navMenuCloseKey, () => {});
const attrs = useAttrs();

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);
const tag = computed(() => props.as ?? (isLink.value ? "a" : "button"));

/* 禁用的链接去掉地址，保留 link 角色；按钮交给原生 disabled */
const linkHref = computed(() =>
  props.href !== undefined && !props.disabled ? props.href : undefined,
);

/*
 * 没换元素时，<li> 像普通元素一样收下全部属性（和参考的 <li {...props}> 一致）。
 * 换成 as 链接组件时，只有 id / data-* / aria-* 等根属性留在 <li>。
 * class / style 始终由模板单独合并到 <li>。
 */
function rootAttrs() {
  const { class: _class, style: _style, ...rest } = attrs;
  if (props.as === undefined) return rest;
  return Object.fromEntries(
    Object.entries(rest).filter(([name]) => isRootAttr(name)),
  );
}

/* 其余属性是链接组件的参数（to、replace、prefetch、activeClass…），全部交给链接 */
function linkAttrs() {
  if (props.as === undefined) return {};
  return Object.fromEntries(
    Object.entries(attrs).filter(([name]) => !isRootAttr(name)),
  );
}

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  /* 自定义元素下原生冒泡已足够，再 emit 会让宿主收到两次 */
  if (!isCustomElement) emit("click", event);
  if (props.closeOnClick) close();
}

/*
 * 只把当前形态真正用得上的属性交给链接/按钮。
 * 显式绑 undefined 会覆盖自定义链接组件自己的 href，所以按条件拼对象。
 */
function controlProps() {
  return {
    ...linkAttrs(),
    ...(tag.value === "button"
      ? { type: "button", disabled: props.disabled }
      : {}),
    ...(isLink.value && props.href !== undefined
      ? { href: linkHref.value }
      : {}),
    ...(isLink.value && props.target !== undefined
      ? { target: props.target }
      : {}),
    ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
    ...(isLink.value && props.disabled
      ? { role: "link", "aria-disabled": "true" }
      : {}),
    ...(props.current ? { "aria-current": "page" } : {}),
    onClick: handleClick,
  };
}
</script>

<!-- 附加属性落在列表项上，和参考的 <li {...props}> 一致；可点元素只收自身状态和路由参数 -->
<template>
  <li
    v-bind="rootAttrs()"
    :class="['ef-nav-menu-item', $attrs.class]"
    :style="$attrs.style"
  >
    <component
      :is="tag"
      v-bind="controlProps()"
      :class="[
        'ef-nav-menu-item__control',
        {
          'is-current': current,
          'is-disabled': disabled,
        },
      ]"
    >
      <span class="ef-nav-menu-item__icon" aria-hidden="true">
        <slot name="icon">
          <component :is="icon" v-if="icon" />
        </slot>
      </span>
      <span class="ef-nav-menu-item__divider" aria-hidden="true" />

      <span class="ef-nav-menu-item__label"><slot /></span>
      <ArrowRight class="ef-nav-menu-item__arrow" :size="16" />
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 整项：逐条从左滑入 ------------------------------------------- */

.ef-nav-menu-item {
  position: relative;
  display: flex;
  width: 100%;
  animation: ef-shift-in var(--ef-duration-base) var(--ef-ease-exit) both;
  animation-delay: 100ms;
  --shift-x: calc(var(--ef-motion-shift-lg) * -1);
}

/* 第一项等整层淡入过半，之后每项晚 50ms；第六项起一起到 */
.ef-nav-menu-item:nth-child(2) {
  animation-delay: 150ms;
}

.ef-nav-menu-item:nth-child(3) {
  animation-delay: 200ms;
}

.ef-nav-menu-item:nth-child(4) {
  animation-delay: 250ms;
}

.ef-nav-menu-item:nth-child(5) {
  animation-delay: 300ms;
}

.ef-nav-menu-item:nth-child(n + 6) {
  animation-delay: 350ms;
}

/* --- 可点的那一条 -------------------------------------------------- */

.ef-nav-menu-item__control {
  position: relative;
  display: flex;
  width: 100%;
  height: 3.5rem;
  align-items: center;
  gap: 0.75rem;
  padding-inline: 1rem;
  text-align: left;
  font-size: var(--ef-text-base);
  /* 参考 text-base 带 1.6 行高；独立于 NavMenu 使用时也保持一致 */
  line-height: 1.6;
  font-weight: 500;
  background: var(--ef-surface-sunken);
  color: var(--ef-ink);
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;

  &:hover {
    background: var(--ef-surface-muted);
  }

  &:active {
    background: var(--ef-line);
  }
}

/* 当前项：黄底 + 加粗 + 左缘墨条，不只靠颜色 */
.ef-nav-menu-item__control.is-current {
  background: var(--ef-action);
  color: var(--ef-on-action);
  font-weight: 700;

  &::before {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 0.25rem;
    background: var(--ef-on-action);
    content: "";
  }

  /* 暗色主题的焦点色也是黄的，压在黄底上看不见；换墨色并往内收 4px */
  &:focus-visible {
    outline-color: var(--ef-on-action);
    outline-offset: -4px;
  }
}

.ef-nav-menu-item__control.is-disabled {
  cursor: not-allowed;
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-disabled);
  /* 状态优先级 disabled > current：禁用项保持常规字重，不继承 current 的 700 */
  font-weight: 500;

  &::before {
    display: none;
  }
}

/* --- 内部：图标 → 竖线 → 文字 → 箭头 ------------------------------- */

.ef-nav-menu-item__icon {
  display: flex;
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: var(--ef-ink-secondary);
}

.ef-nav-menu-item__icon :deep(svg) {
  width: 1.25rem;
  height: 1.25rem;
}

.ef-nav-menu-item__divider {
  width: 1px;
  height: 1.25rem;
  flex-shrink: 0;
  background: var(--ef-line-strong);
}

/* 图标槽没给内容时，图标位和它后面的分隔线一起不占位 */
.ef-nav-menu-item__icon:empty {
  display: none;
}

.ef-nav-menu-item__icon:empty + .ef-nav-menu-item__divider {
  display: none;
}

.ef-nav-menu-item__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-nav-menu-item__arrow {
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
}

/* 图标、分隔线、箭头跟着整条的状态走 */
.ef-nav-menu-item__control.is-current {
  .ef-nav-menu-item__icon,
  .ef-nav-menu-item__arrow {
    color: var(--ef-on-action);
  }

  .ef-nav-menu-item__divider {
    background: var(--ef-on-action);
  }
}

.ef-nav-menu-item__control.is-disabled {
  .ef-nav-menu-item__icon,
  .ef-nav-menu-item__arrow {
    color: var(--ef-ink-disabled);
  }

  .ef-nav-menu-item__divider {
    background: var(--ef-line-strong);
  }
}

/* --- 高对比模式：当前项交给系统的"选中"色 -------------------------- */

@media (forced-colors: active) {
  .ef-nav-menu-item__control {
    border: 1px solid ButtonText;
  }

  .ef-nav-menu-item__control.is-current {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;

    &::before {
      background: HighlightText;
    }
  }

  .ef-nav-menu-item__control.is-disabled {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
