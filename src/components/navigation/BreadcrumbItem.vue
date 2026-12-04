<script lang="ts">
import type { Component, LiHTMLAttributes } from "vue";

/* 组件自己的 props；原生 li 属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type BreadcrumbItemOwnProps = {
  /** 传了就渲染成链接；和 as 同时给时 as 优先，as 是组件时不再传这个 href。 */
  href?: string;
  /**
   * 换成路由库的链接组件，例如 RouterLink；`:to` 等路由属性直接写在组件上。
   * 和 href 同时给时 as 优先：地址由组件自己的参数决定，不再收到这个 href。
   */
  as?: string | Component;
  /** 当前页：加粗、不可点击，输出 aria-current="page"。给最后一项。 */
  current?: boolean;
};

/*
 * 公开类型：根节点是 <li>，id、class、style、data-*、aria-*、事件等原生属性都能传。
 * 原生属性由 attrs 接管，不生成运行时 props。
 */
export interface BreadcrumbItemProps
  extends BreadcrumbItemOwnProps,
    /* @vue-ignore */ LiHTMLAttributes {}

/*
 * 这些名字归 <li>：Vue 的 LiHTMLAttributes 里的全局属性和 li 的 value。
 * 其余属性按链接组件自己的参数处理（to、replace、target 等）。
 */
const ROOT_ATTRS = new Set<string>([
  "about", "accesskey", "autocapitalize", "autocorrect", "autofocus",
  "autosave", "color", "contenteditable", "contextmenu", "datatype", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "inlist", "is", "itemid", "itemprop", "itemref", "itemscope",
  "itemtype", "lang", "nonce", "part", "placeholder", "popover", "prefix",
  "property", "radiogroup", "resource", "results", "role", "security", "slot",
  "spellcheck", "tabindex", "title", "translate", "typeof", "unselectable",
  "value", "vocab", "writingsuggestions",
]);

const isRootAttr = (name: string) =>
  // RouterLink 的 aria-current-value 是它自己的 prop，虽然也以 aria- 开头
  name !== "aria-current-value" &&
  (name === "class" ||
    name === "style" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(name));
</script>

<script setup lang="ts">
/*
 * 面包屑里的一项。
 *
 * 用法：
 *   <BreadcrumbItem href="/archive">档案</BreadcrumbItem>
 *   <BreadcrumbItem :as="RouterLink" to="/archive">档案</BreadcrumbItem>
 *   <BreadcrumbItem current>详情</BreadcrumbItem>
 *
 * 斜杠由这一项自己画，第一项的那条用 CSS 藏掉；读屏只读列表项。
 * id、class、style、data-*、aria-*、事件等 li 原生属性始终留在 <li>；
 * 链接形态只把链接自己的参数（href、target、to、prefetch 等）交给内容元素。
 * href 与 as 同时给时 as 优先：as 是组件就由它自己算地址；没有 as 或 as 是字符串标签时，href 照常生效。
 */
import { computed, useAttrs } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<BreadcrumbItemProps>(), {
  current: false,
});

const attrs = useAttrs();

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

/* class / style 模板单独绑，其余 attrs 每次渲染现取，别让 computed 缓存住旧值 */
function restAttrs() {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
}

/*
 * 根节点始终是 <li>：id、data-*、aria-*、事件等 li 原生属性都留在这里。
 * 链接项只把链接自己的参数分出去，别让 id 这类选择器改挂到 <a> 上。
 */
function rootAttrs() {
  const rest = restAttrs();
  if (!isLink.value) return rest;
  return Object.fromEntries(
    Object.entries(rest).filter(([name]) => isRootAttr(name)),
  );
}

/*
 * 链接只拿链接属性（href、target、to、prefetch 等）。
 * as 是组件时地址由它自己算，显式 href 不往它身上塞，免得覆盖 RouterLink 的 href；
 * as 是字符串标签（含 "a"）时，href 照常生效。
 */
function linkAttrs() {
  if (!isLink.value) return {};
  const rest = Object.fromEntries(
    Object.entries(restAttrs()).filter(([name]) => !isRootAttr(name)),
  );
  if (
    props.href === undefined ||
    (props.as !== undefined && typeof props.as !== "string")
  ) {
    return rest;
  }
  return { ...rest, href: props.href };
}

/* 当前项只在内容上补 aria-current；其余属性都留在 <li> 上 */
function contentAttrs() {
  if (props.current) return { "aria-current": "page" };
  return isLink.value ? linkAttrs() : {};
}
</script>

<template>
  <li
    v-bind="rootAttrs()"
    :class="['ef-breadcrumb__item', $attrs.class]"
    :style="$attrs.style"
  >
    <span class="ef-breadcrumb__separator" aria-hidden="true">/</span>
    <component :is="tag" v-bind="contentAttrs()" :class="contentClass">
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
