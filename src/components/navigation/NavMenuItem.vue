<script lang="ts">
/*
 * 全屏菜单里一个栏目的公开类型。
 */
import type { Component } from "vue";

export type NavMenuItemProps = {
  /** 当前所在的栏目：整条变信号黄，输出 aria-current="page"。 */
  current?: boolean;
  disabled?: boolean;
  /** 点了之后是否关掉菜单，默认关。 */
  closeOnClick?: boolean;
  /** 传了就渲染成链接。 */
  href?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理。 */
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
 *   <NavMenuItem @click="switchLanguage" :close-on-click="false">切换语言</NavMenuItem>
 *   <NavMenuItem disabled>设置</NavMenuItem>
 *
 * 槽位：
 *   #icon      图标，后面跟一条竖向分隔线
 *   #default   栏目名
 */
import { computed, inject, useAttrs } from "vue";
import { ArrowRight } from "../../icons/ArrowRight";
import { navMenuCloseKey } from "./NavMenu.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<NavMenuItemProps>(), {
  current: false,
  disabled: false,
  closeOnClick: true,
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();
const attrs = useAttrs();
const close = inject(navMenuCloseKey, () => {});

/* class / style 留在 <li> 上（设计规范把整项当容器）；其余属性交给真正可点的那个元素 */
const rootClass = computed(() => attrs.class);
const rootStyle = computed(() => attrs.style);
const controlAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);
const tag = computed(() => props.as ?? (isLink.value ? "a" : "button"));

/* 禁用的链接去掉地址，保留 link 角色；按钮交给原生 disabled */
const linkHref = computed(() =>
  props.href !== undefined && !props.disabled ? props.href : undefined,
);

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  emit("click", event);
  if (props.closeOnClick) close();
}

/*
 * 只把当前形态真正用得上的属性交给链接/按钮。
 * 显式绑 undefined 会覆盖自定义链接组件自己的 href，所以按条件拼对象。
 */
const controlProps = computed(() => ({
  ...controlAttrs.value,
  ...(tag.value === "button"
    ? { type: "button", disabled: props.disabled }
    : {}),
  ...(isLink.value && props.href !== undefined ? { href: linkHref.value } : {}),
  ...(isLink.value && props.target !== undefined
    ? { target: props.target }
    : {}),
  ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
  ...(isLink.value && props.disabled
    ? { role: "link", "aria-disabled": "true" }
    : {}),
  ...(props.current ? { "aria-current": "page" } : {}),
  onClick: handleClick,
}));
</script>

<template>
  <li :class="['ef-nav-menu-item', rootClass]" :style="rootStyle">
    <component
      :is="tag"
      v-bind="controlProps"
      :class="[
        'ef-nav-menu-item__control',
        {
          'is-current': current,
          'is-disabled': disabled,
        },
      ]"
    >
      <span class="ef-nav-menu-item__icon" aria-hidden="true">
        <slot name="icon" />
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
