<script lang="ts">
import type { Component } from "vue";

/* 公开类型：链接形态与当前项。 */
export type BreadcrumbItemProps = {
  /** 传了就渲染成链接。 */
  href?: string;
  /** 换成路由库的链接组件，例如 RouterLink。 */
  as?: string | Component;
  /** 当前页：加粗、不可点击，输出 aria-current="page"。给最后一项。 */
  current?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 面包屑里的一项。
 *
 * 用法：
 *   <BreadcrumbItem href="/archive">档案</BreadcrumbItem>
 *   <BreadcrumbItem :as="RouterLink" href="/archive">档案</BreadcrumbItem>
 *   <BreadcrumbItem current>详情</BreadcrumbItem>
 *
 * 斜杠由这一项自己画，第一项的那条用 CSS 藏掉；读屏只读列表项。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<BreadcrumbItemProps>(), {
  current: false,
});

const isLink = computed(
  () =>
    !props.current &&
    (props.href !== undefined || props.as !== undefined),
);

/* 当前项永远不是链接；没地址就是纯文字 */
const tag = computed(() => {
  if (props.current) return "span";
  if (props.as) return props.as;
  return props.href !== undefined ? "a" : "span";
});

const contentClass = computed(() => {
  if (props.current) return "ef-breadcrumb__current";
  return isLink.value ? "ef-breadcrumb__link" : "ef-breadcrumb__text";
});
</script>

<template>
  <li class="ef-breadcrumb__item">
    <span class="ef-breadcrumb__separator" aria-hidden="true">/</span>
    <component
      :is="tag"
      :class="contentClass"
      :href="isLink ? href : undefined"
      :aria-current="current ? 'page' : undefined"
    >
      <slot />
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-breadcrumb__item {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
}

/* 路径最前面不画分隔：开头已经有 // */
.ef-breadcrumb__item:first-child > .ef-breadcrumb__separator {
  display: none;
}

.ef-breadcrumb__separator {
  color: var(--ef-ink-tertiary);
}

.ef-breadcrumb__link {
  color: var(--ef-ink-secondary);
  text-underline-offset: 0.25rem;
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  &:hover {
    color: var(--ef-ink);
    text-decoration: underline;
  }
}

.ef-breadcrumb__current {
  font-weight: 700;
  color: var(--ef-ink);
}

.ef-breadcrumb__text {
  color: var(--ef-ink-secondary);
}

@media (forced-colors: active) {
  .ef-breadcrumb__separator {
    color: CanvasText;
  }

  .ef-breadcrumb__link:hover {
    text-decoration: underline;
  }
}
</style>
