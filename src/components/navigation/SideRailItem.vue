<script lang="ts">
/*
 * 侧轨里的一个栏目：图标 + 名称，可以是链接、路由链接或按钮。
 *
 * 用法：
 *   <SideRailItem href="/overview" current>总览</SideRailItem>
 *   <SideRailItem :as="RouterLink" to="/archive">档案</SideRailItem>
 *   <SideRailItem @click="openSettings">设置</SideRailItem>
 *
 * 图标必填：收起成 64px 时只剩它，传 prop 或 #icon 插槽都行。
 */
import type { Component, LiHTMLAttributes } from "vue";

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

/** 组件自己的 props；运行时只注册这些，其余原生属性继续走 $attrs。 */
type SideRailItemOwnProps = {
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

/*
 * 原生 li 属性只参与类型，不进运行时 props：@vue-ignore 让它们继续经
 * $attrs 落到列表项，公开的 SideRailItemProps 因此也带上 id / aria-* /
 * data-* / 事件。onClick 与组件自己的回调重名，已在 Omit 里排除。
 */
type SideRailItemNativeProps = Omit<
  LiHTMLAttributes,
  keyof SideRailItemOwnProps
> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

/*
 * 按 Input.vue 的两层写法：自有字段单独成对象，原生面被 @vue-ignore 跳过。
 * 不要写成 interface extends 导入类型再补自有字段，编译器会丢掉整份运行时 props。
 */
type SideRailItemDefineProps = SideRailItemOwnProps &
  /* @vue-ignore */ SideRailItemNativeProps;

/** 公开类型：自有 props + 原生 li 属性，TSX / h() 里也能写 to、id、data-*。 */
export type SideRailItemProps = SideRailItemDefineProps;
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
import {
  computed,
  defineComponent,
  inject,
  onMounted,
  ref,
  useAttrs,
  type ComponentPublicInstance,
} from "vue";
import {
  HoverCardContent,
  HoverCardPortal,
  HoverCardRoot,
  HoverCardTrigger,
} from "reka-ui";
import { elementOf, useOverlayScope } from "../overlay/overlay-style";
import { sideRailKey } from "./context";

/* 外层 <li> 承接 id、data-*、aria-* 等根属性；to、replace 等路由参数交给真正的控件 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SideRailItemDefineProps>(), {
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
    /* 名称是收起浮层和读屏共同的来源：缺了只剩一个没有名字的图标 */
    if (!slots.default) {
      console.warn(
        "[SideRailItem] 缺少名称：请把栏目名写进默认插槽，否则收起浮层和读屏都读不到它。",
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
    /* 短竖条和墨色都跟着 current；禁用时由 --disabled 的规则压回灰字、常规字重 */
    "ef-rail-item--current": props.current,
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

/* 收起且可用才有浮层；展开态和禁用项按参考直接渲染控件，不套浮层根 */
const showFlyout = computed(() => collapsed.value && !props.disabled);

/*
 * 浮层里的文字从行内那份名称现读，而不是再渲染一次默认插槽：
 *   1. 浮层里不会出现第二份同名文本（参考的 textContent 断言）；
 *   2. 原生自定义元素 Teleport 到 body 的 <slot> 永远填不上，现读行内文本
 *      正好绕开这个限制。
 */
const labelEl = ref<HTMLElement | null>(null);
const tipText = ref("");

function captureLabel() {
  tipText.value =
    labelEl.value?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

/* 浮层挂在 body 下，把触发处所在的 data-theme / data-choice 一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);

function handleOpenChange(next: boolean) {
  if (!next) return;
  /* 原生入口的插槽晚于挂载到达：打开时现读，别在 setup 里缓存 */
  captureLabel();
  sync(); // 每次打开前重新取主题，页面切换后不会残留旧值
}

/*
 * 两种外壳：
 *   HoverCardRoot / HoverCardTrigger —— 收起时负责悬停、聚焦和定位；
 *   SlotShell —— 展开或禁用时把内容原样透传，DOM 上不留浮层钩子。
 * 一个组件不能“有时是 Trigger 有时不是”，所以用 :is 切换。
 */
const SlotShell = defineComponent({
  name: "EfSideRailItemShell",
  inheritAttrs: false,
  setup(_, { slots: shellSlots }) {
    return () => shellSlots.default?.({});
  },
});

const shell = computed(() => (showFlyout.value ? HoverCardRoot : SlotShell));
const triggerShell = computed(() =>
  showFlyout.value ? HoverCardTrigger : SlotShell,
);
</script>

<template>
  <li
    v-bind="rootAttrs()"
    :class="['ef-side-rail-item', $attrs.class]"
    :style="$attrs.style"
  >
    <component
      :is="shell"
      v-slot="state"
      :open-delay="0"
      :close-delay="0"
      @update:open="handleOpenChange"
    >
      <component :is="triggerShell" ref="triggerRef" as-child>
        <component
          :is="tag"
          v-bind="controlProps(Boolean(state && state.open))"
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
            ref="labelEl"
            class="ef-side-rail-item__label"
            :class="{ 'ef-side-rail-item__label--hidden': collapsed }"
          >
            <slot />
          </span>

          <span v-if="!collapsed" class="ef-side-rail-item__end">
            <slot name="end" />
          </span>
        </component>
      </component>

      <HoverCardPortal v-if="showFlyout">
        <HoverCardContent
          side="right"
          align="center"
          :side-offset="0"
          class="ef-side-rail-item__tip"
          aria-hidden="true"
          :data-theme="theme"
          :data-choice="choice"
        >
          {{ tipText }}
        </HoverCardContent>
      </HoverCardPortal>
    </component>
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

/* 当前项：墨色 + 加粗；短竖条单独画，禁用时也留着标位置 */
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

/*
 * 禁用压过当前：参考的 railItemClass 在禁用分支里只写颜色和 cursor，
 * 但 current 的竖条在分支之外，所以位置提示保留、文字退回禁用色。
 * font-weight 必须显式改回 500：--current 的 700 在它之后声明也一样会
 * 被这条盖住，但两条规则同特异性，顺序一变就反转，写清楚更稳。
 */
.ef-rail-item--disabled,
.ef-rail-item--current.ef-rail-item--disabled {
  color: var(--ef-ink-disabled);
  font-weight: 500;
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

/*
 * 收起时从侧轨一侧拉开的一块底，高度跟着触发它的那一项。
 *
 * 这块内容由 reka 的 HoverCardContent 渲染、Teleport 到 body，
 * 元素本身不带本组件的 scope 标记（只有外层的 popper wrapper 继承到了），
 * 所以整组规则必须用 :global，否则在真实浏览器里一条都不生效。
 */
:global(.ef-side-rail-item__tip) {
  z-index: var(--ef-z-overlay);
  display: flex;
  align-items: center;
  height: var(--reka-popper-anchor-height, 3rem);
  padding-left: 0.25rem;
  padding-right: 1.25rem;
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  /* 参考的 text-sm 自带 1.4 行高，不跟随全局 1.5 */
  line-height: var(--ef-text-sm--line-height, 1.4);
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  clip-path: inset(0);
  /* 用 transition 做视觉：退场途中再聚焦，裁切宽度能从当前位置折返 */
  transition: clip-path var(--ef-duration-fast) var(--ef-ease-exit);
}

/* 进场起点：从侧轨一侧拉开。不支持 @starting-style 时直接出现在终态 */
@starting-style {
  :global(.ef-side-rail-item__tip[data-state="open"]) {
    clip-path: inset(0 100% 0 0);
  }
}

:global(.ef-side-rail-item__tip[data-state="closed"]) {
  clip-path: inset(0 100% 0 0);
  /* reka 的 Presence 只按 animation-name 等退场结束；这一支不可见，仅用来计时 */
  animation: ef-rail-tip-presence var(--ef-duration-fast) linear;
}

@keyframes ef-rail-tip-presence {
  from { outline-color: transparent; }
  to { outline-color: transparent; }
}

/*
 * reka 在浮层内容外包了一层透明矩形，它会挡住右侧页面的点击。
 * 这层 wrapper 是本组件渲染的 HoverCardContent 的根，带本组件的 scope 标记，
 * 直接按 scope 关掉命中：不用 :has()，旧 WebView 也不会漏。
 */
[data-reka-popper-content-wrapper] {
  pointer-events: none;
}

@media (forced-colors: active) {
  .ef-rail-item--current::before {
    background: Highlight;
  }

  .ef-rail-item--disabled {
    color: GrayText;
  }

  /* 浮层在 body 下、不带 scope 标记，同样走 :global */
  :global(.ef-side-rail-item__tip) {
    border: 1px solid ButtonText;
  }
}
</style>
