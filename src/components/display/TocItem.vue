<script lang="ts">
import type { Component, LiHTMLAttributes } from "vue";
import type { TocLevel } from "./Toc.vue";

/* 组件自己的 props；原生 li 属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type TocItemOwnProps = {
  /** #小节的 id。小节就是按 # 后面这一段找的。 */
  href?: string;
  /** 小节的 id。地址在路由库链接组件手里时用它。 */
  section?: string;
  /** 第几级，只影响缩进。默认 1。 */
  level?: TocLevel;
  /** 换成路由库的链接组件，例如 RouterLink；`to`、`replace` 等链接参数交给它。 */
  as?: string | Component;
  /** 点击时先调它；它 `preventDefault()` 之后就不算点了这一项。 */
  onClick?: (event: MouseEvent) => void;
};

/*
 * 公开类型：根节点是 <li>，id、role、data-*、aria-*、事件等原生属性都能传。
 * 原生属性由 attrs 接管，不生成运行时 props。
 */
export interface TocItemProps
  extends TocItemOwnProps,
    /* @vue-ignore */ Omit<LiHTMLAttributes, "onClick"> {}

/*
 * 这些名字归 <li>：Vue 的 LiHTMLAttributes 里的全局属性和 li 的 value。
 * 其余属性按链接组件自己的参数处理（to、replace、target、rel 等）。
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

const sectionOf = (href: string | undefined) => {
  const hash = href?.split("#")[1];
  if (!hash) return undefined;
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
};
</script>

<script setup lang="ts">
/*
 * 目录里的一项：一个指向小节的锚点链接。
 *
 * 用法：
 *   <TocItem href="#bulletin">最新情报</TocItem>
 *   <TocItem href="#fieldwork" level="2">日常作业</TocItem>
 *   <TocItem :as="RouterLink" to="/archive" section="archive">档案</TocItem>
 *
 * 缩进只分三级；当前项由父级 Toc 的 IntersectionObserver 决定，
 * 文字不加粗（加粗会让折行变掉、整列目录跟着跳），靠引线上的粗条标出来。
 * 点击先走 onClick，它 preventDefault 之后就不再钉住这一项。
 * 监听器挂在链接的捕获阶段：RouterLink 自己的导航处理器在冒泡阶段，
 * 这样使用方的 preventDefault 也能在它算地址之前生效。
 * id、role、data-*、aria-*、事件等 li 原生属性留在 <li>；
 * to、replace、target、rel 等链接参数才交给 as 组件。
 * 没有 Toc 时按普通链接画，只是不会亮——单测、故事里可以单独用。
 */
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  watch,
} from "vue";
import { tocContextKey } from "./Toc.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TocItemProps>(), {
  level: 1,
});

const attrs = useAttrs();

/* 没有 Toc 时只是一个不会亮的链接，不报错 */
const fallbackActive = ref<string | null>(null);
const context = inject(tocContextKey, {
  active: fallbackActive,
  pick: () => {},
  notify: () => {},
});

const section = computed(() => props.section ?? sectionOf(props.href));
const current = computed(
  () => section.value !== undefined && section.value === context.active.value,
);
const tag = computed(() => props.as ?? "a");
const classes = computed(() => [
  "ef-toc__link",
  `ef-toc__link--level-${props.level}`,
  { "is-current": current.value },
]);

/* class / style 模板单独绑，其余 attrs 每次渲染现取，别让 computed 缓存住旧值 */
function restAttrs() {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
}

/*
 * 根节点始终是 <li>：id、role、data-*、aria-*、事件等 li 原生属性都留在这里。
 * 链接项只把链接自己的参数分出去，别让 id 这类选择器改挂到 <a> 上。
 */
function rootAttrs() {
  return Object.fromEntries(
    Object.entries(restAttrs()).filter(([name]) => isRootAttr(name)),
  );
}

function linkAttrs() {
  return Object.fromEntries(
    Object.entries(restAttrs()).filter(([name]) => !isRootAttr(name)),
  );
}

/*
 * 只绑当前用得上的属性，不写 undefined：显式绑 undefined 会盖掉链接组件自己的
 * href / aria-current。链接属性先铺进去（RouterLink 的 to 等），再让固定属性覆盖。
 */
function linkProps() {
  const merged: Record<string, unknown> = {
    ...linkAttrs(),
    "data-level": props.level,
    onClickCapture: handleLinkClick,
  };
  if (section.value !== undefined) merged["data-toc-section"] = section.value;
  if (current.value) merged["aria-current"] = "location";
  if (props.href !== undefined) merged.href = props.href;
  return merged;
}

function handleLinkClick(event: MouseEvent) {
  // 使用方先拦：preventDefault 之后不再算点了这一项
  props.onClick?.(event);
  if (event.defaultPrevented) return;
  // 父级 Toc 负责钉住当前项并安排这一次平滑滚动
  if (section.value !== undefined) context.pick(section.value);
}

onMounted(() => context.notify());

onBeforeUnmount(() => context.notify());

watch(section, () => context.notify());
</script>

<template>
  <li v-bind="rootAttrs()" :class="$attrs.class" :style="$attrs.style">
    <component
      :is="tag"
      v-bind="linkProps()"
      :class="classes"
    >
      <slot />
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-toc__link {
  position: relative;
  display: block;
  padding-block: 0.5rem;
  padding-inline-end: 0.5rem;
  line-height: 1.375;
  /* 长标题正常折行、不截断：目录可能被挤到很窄 */
  white-space: normal;
  text-overflow: clip;
  overflow-wrap: anywhere;
  color: var(--ef-ink-secondary);
  /* 和参考的 transition-colors 同一组属性：以后加背景、边框、下划线也一起过渡 */
  transition:
    color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    text-decoration-color var(--ef-duration-fast) var(--ef-ease-standard),
    fill var(--ef-duration-fast) var(--ef-ease-standard),
    stroke var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;

  &:hover {
    color: var(--ef-ink);
  }

  /* 只认 Toc 自己算出来的当前项；RouterLink 也会给自己写 aria-current="page" */
  &.is-current {
    color: var(--ef-ink);
  }
}

/* 三级缩进：4 / 7 / 10 个 0.25rem */
.ef-toc__link--level-1 { padding-inline-start: 1rem; }
.ef-toc__link--level-2 { padding-inline-start: 1.75rem; }
.ef-toc__link--level-3 { padding-inline-start: 2.5rem; }

/* 量不到位置时的兜底：当前项自己画一条粗条。列表能画滑动条时让出来。 */
.ef-toc__link.is-current::before {
  content: "";
  position: absolute;
  inset-block: 0.25rem;
  left: 0;
  inline-size: 3px;
  background: var(--ef-ink);
}

.ef-toc__list[data-indicator] .ef-toc__link.is-current::before {
  display: none;
}

@media (forced-colors: active) {
  .ef-toc__link.is-current::before {
    background: Highlight;
  }
}
</style>
