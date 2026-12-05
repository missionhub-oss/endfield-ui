<script lang="ts">
import type { Component, LiHTMLAttributes, VNode } from "vue";

/* 这些 DOM 属性属于列表项本身；to、replace 等路由参数交给可点的控件 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "value", "writingsuggestions",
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

/* 组件自己的 props；原生 li 属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type SideRailSubItemOwnProps = {
  /** 当前所在的页面：墨色、加粗，引线在这一段变成粗条；输出 aria-current="page"。 */
  current?: boolean;
  disabled?: boolean;
  /** 传了就渲染成链接。 */
  href?: string;
  target?: string;
  rel?: string;
  /** 换成路由库的链接组件，例如 RouterLink；`to` 等它自己的参数写在组件上，会转给它。 */
  as?: string | Component;
  /** 行尾的补充：计数、角标；也可以写成 #end 插槽。 */
  end?: string | VNode;
  /** 没有 href 和 as 时渲染成按钮。 */
  onClick?: (event: MouseEvent) => void;
};

/*
 * 公开类型：列表态根节点是 <li>，id、class、style、data-*、aria-* 等原生属性
 * 都落在它上面；to、replace 等路由参数仍交给可点的控件。
 * 原生属性由 attrs 接管，不生成运行时 props。
 */
export type SideRailSubItemProps = SideRailSubItemOwnProps &
  Omit<LiHTMLAttributes, keyof SideRailSubItemOwnProps>;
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
import {
  cloneVNode,
  computed,
  defineComponent,
  inject,
  isVNode,
  useAttrs,
  type PropType,
} from "vue";
import { DropdownMenuItem } from "reka-ui";
import { sideRailSubKey } from "./context";

const props = withDefaults(defineProps<SideRailSubItemOwnProps>(), {
  current: false,
  disabled: false,
});

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

/* 一层壳，把 VNode 形式的行尾内容原样画出来；模板里不能直接插值节点 */
const SideRailSubItemEnd = defineComponent({
  name: "SideRailSubItemEnd",
  props: {
    content: {
      type: null as unknown as PropType<string | VNode>,
      required: true,
    },
  },
  setup(endProps) {
    /* 同一个 VNode 不能跨多次渲染复用，每次画一份新的 */
    return () =>
      isVNode(endProps.content)
        ? cloneVNode(endProps.content)
        : endProps.content;
  },
});

const sub = inject(sideRailSubKey, null);
const placement = computed(() => sub?.placement.value ?? "list");

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);

const tag = computed(() => {
  if (props.as) return props.as;
  return props.href !== undefined ? "a" : "button";
});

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

/*
 * attrs 不是响应式对象：每次渲染现读，别放进 computed 缓存。
 * 列表态里 id、class、data-*、aria-* 等根属性归 <li>；
 * to、replace、prefetch 等链接组件自己的参数留给可点控件。
 */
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

/* 菜单里没有 <li>：除 class/style 外的属性都交给菜单项，路由参数也能到链接组件 */
function menuAttrs() {
  const onMenu: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "class" || name === "style") continue;
    onMenu[name] = value;
  }
  return onMenu;
}

/*
 * 只把当前形态真正用得上的属性交给控件。
 * 显式绑 undefined 会把 RouterLink 算好的 href 和它自己的
 * role / aria-current / target / rel 一起覆盖掉，所以按条件拼对象。
 */
function controlProps() {
  return {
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
    ...(props.disabled ? { "aria-disabled": "true" } : {}),
    ...(props.current ? { "aria-current": "page" } : {}),
    ...(props.disabled ? { "data-disabled": "" } : {}),
  };
}

function listControlProps() {
  return {
    ...controlAttrs(),
    ...controlProps(),
    ...(isLink.value && props.disabled ? { role: "link" } : {}),
  };
}

function menuControlProps() {
  return {
    ...menuAttrs(),
    ...controlProps(),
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
  <!-- 收起的侧轨：这一项是弹出菜单里的一个菜单项 -->
  <DropdownMenuItem
    v-if="placement === 'menu'"
    as-child
    :disabled="disabled"
  >
    <!-- as 也要在菜单里生效：路由链接组件不能退化成普通 <a> -->
    <component
      :is="tag"
      v-bind="menuControlProps()"
      :class="[menuClasses, $attrs.class]"
      :style="$attrs.style"
      @click="handleClick"
    >
      <span class="ef-side-rail-subitem__label"><slot /></span>
      <span class="ef-side-rail-subitem__end">
        <slot name="end">
          <SideRailSubItemEnd v-if="end !== undefined" :content="end" />
        </slot>
      </span>
    </component>
  </DropdownMenuItem>

  <!-- 展开的侧轨：普通列表项，整行样式只在可点控件上，文字才对得齐父项 -->
  <li
    v-else
    v-bind="rootAttrs()"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <!-- 用户传的 to 等属性要落在真正的链接上，不能留在 <li> 上 -->
    <component
      :is="tag"
      v-bind="listControlProps()"
      :class="listClasses"
      @click="handleClick"
    >
      <span class="ef-side-rail-subitem__label"><slot /></span>
      <span class="ef-side-rail-subitem__end">
        <slot name="end">
          <SideRailSubItemEnd v-if="end !== undefined" :content="end" />
        </slot>
      </span>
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
  /* 参考的菜单项是块级 flex，按钮形态也要撑满面板、文字靠左 */
  width: 100%;
  min-height: 2.25rem;
  padding: 0.375rem 0.75rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  text-align: left;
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
