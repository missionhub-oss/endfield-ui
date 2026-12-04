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
  /**
   * 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理。
   * 组件要把 attrs 落到根元素上（`inheritAttrs: false` 时手动 `v-bind="$attrs"`），
   * 否则方块类名、`data-page-header-back` 和 ARIA 不会生效。
   */
  as?: string | Component;
  target?: string;
  rel?: string;
  disabled?: boolean;
  /**
   * @deprecated 按钮形态固定为 `type="button"`（和参考一致），传别的值不会再生效；
   * 保留这个字段只为不破坏已有调用方的类型。
   */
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
  /* 固定 button：参考把 type 从按钮属性里剔除了，表单里的返回不该提交 */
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
  /* 和参考的 transition-colors 同范围：焦点环、边框、描边也一起补间 */
  transition-property:
    color, background-color, border-color, outline-color,
    text-decoration-color, fill, stroke;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);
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
