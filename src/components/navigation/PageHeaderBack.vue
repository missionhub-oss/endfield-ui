<script lang="ts">
/*
 * 页头返回方块的公开类型。
 */
import type { Component } from "vue";

export type PageHeaderBackProps = {
  /** 默认"返回"。建议写成"返回某某"。模板里写 aria-label。 */
  ariaLabel?: string;
  /** 传了就渲染成链接。 */
  href?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理。 */
  as?: string | Component;
  target?: string;
  rel?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
};
</script>

<script setup lang="ts">
/*
 * 页头里的返回：40px 的深灰斜纹方块加一个左箭头，`back` 按钮收成的图标形态。
 *
 * 用法：
 *   <PageHeaderBack @click="history.back()" />
 *   <PageHeaderBack href="/archive" aria-label="返回档案" />
 *   <PageHeaderBack :as="RouterLink" to="/archive" aria-label="返回档案" />
 */
import { computed } from "vue";
import { ArrowLeft } from "../../icons/ArrowLeft";

const props = withDefaults(defineProps<PageHeaderBackProps>(), {
  ariaLabel: "返回",
  disabled: false,
  type: "button",
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();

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
}

/* 只绑当前形态用得上的属性，避免 undefined 覆盖自定义链接组件的 href */
const backProps = computed(() => ({
  "aria-label": props.ariaLabel,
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
    v-bind="backProps"
    :class="['ef-page-header-back', { 'is-disabled': disabled }]"
    data-page-header-back=""
  >
    <ArrowLeft :size="20" />
  </component>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-page-header-back {
  position: relative;
  display: inline-flex;
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--ef-radius-sm);
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /* 有意不随主题翻转：和 back 按钮是同一块深灰 */
  background-color: var(--ef-control);
  color: var(--ef-white);
  box-shadow: var(--ef-shadow-xs);
  @include hatch(var(--ef-neutral-700), 1.5px);

  &:hover:not(.is-disabled) {
    background-color: var(--ef-neutral-600);
  }

  &:active:not(.is-disabled) {
    background-color: var(--ef-control-pressed);
  }
}

.ef-page-header-back.is-disabled {
  cursor: not-allowed;
  background: var(--ef-disabled);
  background-image: none;
  color: var(--ef-on-disabled);
  box-shadow: none;
}

@media (forced-colors: active) {
  .ef-page-header-back {
    border: 1px solid ButtonText;
  }

  .ef-page-header-back.is-disabled {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
