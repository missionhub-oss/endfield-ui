<script lang="ts">
/*
 * 主行动块的公开类型与摆法上下文。
 *
 * 侧轨、全屏菜单把它按在底部时，用 provide 改这里，里面的 NavAction 不用自己写 layout。
 */
import type { Component, InjectionKey } from "vue";

export type NavActionLayout = "inline" | "block" | "stacked";

/** 侧轨 / 全屏菜单用它告诉里面的主行动块怎么摆；不对外导出。 */
export const navActionLayoutKey: InjectionKey<NavActionLayout | null> =
  Symbol("NavActionLayout");

export type NavActionProps = {
  /** 摆法；不写时听容器的。inline 顶栏、block 通宽、stacked 竖排。 */
  layout?: NavActionLayout;
  /** 传了就渲染成链接。 */
  href?: string;
  /** 换成路由库的链接组件；只替换根元素，其余用法不变。 */
  as?: string | Component;
  target?: string;
  rel?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
};
</script>

<script setup lang="ts">
/*
 * 主行动块：整个产品最主要的那一个去处（"前往控制台"）。
 *
 * 用法：
 *   <NavAction href="/console">前往控制台</NavAction>
 *   <NavAction layout="block">前往控制台</NavAction>
 *   <NavAction layout="stacked">控制台</NavAction>
 *
 * 槽位：
 *   #icon      换掉默认的三角
 *   #default   文字
 */
import { computed, inject } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";

const props = withDefaults(defineProps<NavActionProps>(), {
  disabled: false,
  type: "button",
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();

/* 没写 layout 时听容器的：侧轨给 stacked，全屏菜单的底部给 block */
const inherited = inject(navActionLayoutKey, null);
const layout = computed(() => props.layout ?? inherited ?? "inline");

/* href 和 as 都算链接；都不给时是按钮 */
const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);
const tag = computed(() => props.as ?? (isLink.value ? "a" : "button"));

/* 禁用的链接去掉地址，但保留 link 角色，读屏仍听得出"不可用" */
const linkHref = computed(() =>
  props.href !== undefined && !props.disabled ? props.href : undefined,
);

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  emit("click", event);
}

/*
 * 只把当前形态真正用得上的属性交给根元素。
 * 注意不能写成 :href="tag === 'a' ? … : undefined"：Vue 会把 undefined 当成显式属性，
 * 透传到自定义链接组件上时会把组件自己算好的 href 覆盖掉。
 */
const actionProps = computed(() => ({
  ...(tag.value === "button"
    ? { type: props.type, disabled: props.disabled }
    : {}),
  ...(isLink.value && props.href !== undefined ? { href: linkHref.value } : {}),
  ...(isLink.value && props.target !== undefined
    ? { target: props.target }
    : {}),
  ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
  ...(isLink.value && props.disabled
    ? { role: "link", "aria-disabled": "true" }
    : {}),
  onClick: handleClick,
}));
</script>

<template>
  <component
    :is="tag"
    v-bind="actionProps"
    :class="[
      'ef-nav-action',
      `ef-nav-action--${layout}`,
      { 'is-disabled': disabled },
    ]"
    :data-layout="layout"
  >
    <!-- 三角、分隔线都只是画的：读屏只读文字 -->
    <span class="ef-nav-action__icon" aria-hidden="true">
      <slot name="icon">
        <TriangleRight />
      </slot>
    </span>
    <span class="ef-nav-action__divider" aria-hidden="true" />
    <span
      :class="[
        'ef-nav-action__label',
        { 'ef-nav-action__label--stacked': layout === 'stacked' },
      ]"
    >
      <slot />
    </span>
  </component>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 形状：三种摆法共用同一套颜色与内部结构 ------------------------ */

.ef-nav-action {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  border-radius: var(--ef-radius-sm);
  font-weight: 500;
  white-space: nowrap;
  user-select: none;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  @media (forced-colors: active) {
    border: 1px solid ButtonText;
  }
}

/* inline：顶栏里，高 40px；block：通宽横条；stacked：竖排、至少 96px */
.ef-nav-action--inline {
  height: 2.5rem;
  gap: 0.625rem;
  padding-inline: 1rem;
  font-size: var(--ef-text-sm);
}

.ef-nav-action--block {
  display: flex;
  width: 100%;
  height: 3rem;
  gap: 0.75rem;
  padding-inline: 1rem;
  font-size: var(--ef-text-base);
}

.ef-nav-action--stacked {
  display: flex;
  width: 3rem;
  min-height: 6rem;
  flex-direction: column;
  justify-content: center;
  gap: 0.5rem;
  padding-block: 0.75rem;
  font-size: var(--ef-text-sm);
}

/* --- 颜色：反转填充，悬停换信号黄 ---------------------------------- */

.ef-nav-action:not(.is-disabled) {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}

.ef-nav-action:not(.is-disabled):hover {
  background: var(--ef-action);
  color: var(--ef-on-action);
}

.ef-nav-action:not(.is-disabled):active {
  background: var(--ef-action-pressed);
  color: var(--ef-on-action);
}

.ef-nav-action.is-disabled {
  cursor: not-allowed;
  background: var(--ef-disabled);
  color: var(--ef-on-disabled);
}

/* --- 内部：图标 → 30% 细线 → 文字 --------------------------------- */

.ef-nav-action__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.ef-nav-action__icon :deep(svg) {
  width: 0.75rem;
  height: 0.75rem;
}

/* 横条里是一条竖线，竖块里是一条横线；颜色跟着 currentColor */
.ef-nav-action__divider {
  flex-shrink: 0;
  width: 1px;
  height: 1rem;
  background: currentColor;
  opacity: 0.3;
}

.ef-nav-action--stacked .ef-nav-action__divider {
  width: 1rem;
  height: 1px;
}

.ef-nav-action__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 竖排时文字竖着读；字距稍微拉开，免得笔画挨在一起 */
.ef-nav-action__label--stacked {
  letter-spacing: 0.05em;
  writing-mode: vertical-rl;
}

/* --- 高对比模式：底色会被系统换掉，补一圈线 ------------------------ */

@media (forced-colors: active) {
  .ef-nav-action.is-disabled {
    border-color: GrayText;
    color: GrayText;
  }

  .ef-nav-action__divider {
    background: ButtonText;
    opacity: 1;
  }
}
</style>
