<script lang="ts">
/*
 * Reka 的 collection 会把 data-disabled="" 的项筛掉。参考只让“组 / 整条禁用”
 * 退出序列，自身禁用的项仍要走得到，所以在工具栏根上补一层捕获阶段的方向键。
 * 只有根里存在自身禁用项时才接管，其余情况完全交给 Reka。
 * 用法：使用方无需感知，它只补工具栏里的方向键。
 * 放在普通 script 里：这些状态和监听必须跨实例共享，不能每个钮各建一份。
 */
const rovingRoots = new WeakMap<HTMLElement, number>();

function rovingItems(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>("[data-reka-collection-item]"),
  ).filter(
    (item) =>
      !item.hasAttribute("data-roving-skip") &&
      !item.hasAttribute("disabled"),
  );
}

function handleToolbarKeydown(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

  const root = event.currentTarget as HTMLElement;
  if (
    !root.querySelector(
      "[data-reka-collection-item][data-disabled]:not([data-roving-skip])",
    )
  ) {
    return;
  }

  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  /*
   * 捕获阶段先于 Reka 的项监听，正常情况下不会被 preventDefault。
   * 若目标不是工具栏项本身（钮里嵌的输入控件等），它已经处理过的按键不再纠正。
   */
  if (event.defaultPrevented && !target.closest("[data-reka-collection-item]"))
    return;
  const items = rovingItems(root);
  if (items.length === 0) return;
  const current = items.indexOf(target);
  if (current === -1 && target !== root) return;

  const vertical =
    (root.getAttribute("aria-orientation") ??
      root.getAttribute("data-orientation")) === "vertical";
  const rtl =
    !vertical &&
    root.ownerDocument.defaultView?.getComputedStyle(root).direction === "rtl";

  let next: HTMLElement | undefined;
  if (event.key === "Home" || event.key === "PageUp") next = items[0];
  else if (event.key === "End" || event.key === "PageDown")
    next = items[items.length - 1];
  else {
    const forward = vertical
      ? event.key === "ArrowDown"
      : rtl
        ? event.key === "ArrowLeft"
        : event.key === "ArrowRight";
    const backward = vertical
      ? event.key === "ArrowUp"
      : rtl
        ? event.key === "ArrowRight"
        : event.key === "ArrowLeft";
    if (!forward && !backward) return;
    const step = forward ? 1 : -1;
    /* 焦点在工具栏根上时，第一次方向键落到首 / 尾项 */
    const from = current === -1 ? (forward ? -1 : 0) : current;
    next = items[(from + step + items.length) % items.length];
  }
  if (!next) return;

  event.preventDefault();
  next.focus();
}
</script>

<script setup lang="ts">
/*
 * 工具栏里的一个钮。
 *
 * 用法：
 *   <ToolbarButton>打印</ToolbarButton>
 *   <ToolbarButton>
 *     <template #icon><ExpandIcon /></template>
 *     全部展开
 *   </ToolbarButton>
 *   <ToolbarButton aria-label="全部展开">
 *     <template #icon><ExpandIcon /></template>
 *   </ToolbarButton>
 *   <ToolbarButton href="/archive">去档案</ToolbarButton>
 *   <ToolbarButton :as="RouterLink" to="/archive">档案</ToolbarButton>
 *
 * 只有图标时是方的，必须另给 aria-label；有文字时名称就是文字，图标是装饰。
 * 单项自身禁用仍留在工具栏的方向键序列里；组 / 整条禁用才用原生 disabled 或
 * tabindex="-1" 退出。data-disabled 值固定为空串，视觉和 aria-disabled 标出不可用。
 */
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  useSlots,
  type Component,
  type ComponentPublicInstance,
} from "vue";
import {
  RovingFocusItem,
  ToolbarButton as RekaToolbarButton,
  ToolbarLink as RekaToolbarLink,
} from "reka-ui";
import {
  TOOLBAR_GROUP_DISABLED,
  useToolbarContext,
} from "./Toolbar.vue";
import { useToolbarToggleGroupContext } from "./ToolbarToggleGroup.vue";

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    /** 传了就渲染成链接；禁用时自动去掉地址。 */
    href?: string;
    target?: string;
    rel?: string;
    /** 换成路由库的链接组件，例如 RouterLink。传了就按链接处理。 */
    as?: string | Component;
    /** 原生按钮类型，默认 button。 */
    type?: "button" | "submit" | "reset";
    /** 强制按“只有图标”排；ToolbarToggle 转发空插槽时用它保留方钮尺寸。 */
    iconOnly?: boolean;
    /** 只有图标时必填；有文字时读屏直接用文字。 */
    ariaLabel?: string;
  }>(),
  { disabled: false, type: "button", iconOnly: undefined },
);

const slots = useSlots();
const attrs = useAttrs();
const toolbar = useToolbarContext();
const groupDisabled = inject(TOOLBAR_GROUP_DISABLED, null);

/*
 * 模板根是 v-if 链，组件自己的 vnode.el 只拿到 fragment 的文本锚点。
 * 分支都是 Reka 的 as-child 包装：在包装组件上取 $el 才是真正渲染的钮 / 链接。
 */
const rootWrapper = ref<ComponentPublicInstance | null>(null);

function renderedRoot(): HTMLElement | null {
  const element = rootWrapper.value?.$el;
  return element instanceof HTMLElement ? element : null;
}

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);

/* 组禁用只硬化按钮与开关；整条 Toolbar 禁用连链接一起硬化 */
const toggleGroup = useToolbarToggleGroupContext();
const toolbarDisabled = computed(() => toolbar.disabled.value);
const groupDisabledContext = computed(
  () =>
    (groupDisabled?.value ?? false) ||
    (toggleGroup?.disabled.value ?? false),
);
/* 参考：组禁用只作用于按钮与开关，链接只受整条 Toolbar 的 disabled 影响 */
const isDisabled = computed(
  () =>
    props.disabled ||
    toolbarDisabled.value ||
    (!isLink.value && groupDisabledContext.value),
);
const isHardDisabled = computed(
  () =>
    toolbarDisabled.value ||
    (!isLink.value && groupDisabledContext.value),
);

/* 参考只在没有 render 替换时补 role；显式 as="a" 渲染的仍是 <a>，同样要补 */
const isNativeLink = computed(
  () => props.as === undefined || props.as === "a",
);

/*
 * 有默认插槽不等于有字：v-if 收起后插槽还在，只剩注释节点。
 * 量根元素里真正的子节点，动态收字后才回得到方钮。
 */
const renderedHasText = ref<boolean | null>(null);

function measureText() {
  const root = renderedRoot();
  if (!root) return;
  let found = false;
  for (const node of root.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent ?? "").trim() !== "") found = true;
    } else if (
      node.nodeType === Node.ELEMENT_NODE &&
      !(node as Element).classList.contains("ef-toolbar-button__icon")
    ) {
      /* 默认插槽里的元素就算没有文字也算“有内容”，和参考对 children 的判断一致 */
      found = true;
    }
    if (found) break;
  }
  renderedHasText.value = found;
}

onMounted(measureText);
onUpdated(measureText);

let rovingRoot: HTMLElement | null = null;

function bindToolbarRoving() {
  const element = renderedRoot();
  if (!element) return;
  const root =
    element.closest<HTMLElement>('[role="toolbar"]') ??
    element.closest<HTMLElement>(".ef-toolbar-toggle-group[tabindex]");
  if (!root) return;
  rovingRoot = root;
  const count = rovingRoots.get(root) ?? 0;
  if (count === 0) root.addEventListener("keydown", handleToolbarKeydown, true);
  rovingRoots.set(root, count + 1);
}

function unbindToolbarRoving() {
  if (!rovingRoot) return;
  const count = (rovingRoots.get(rovingRoot) ?? 1) - 1;
  if (count <= 0) {
    rovingRoot.removeEventListener("keydown", handleToolbarKeydown, true);
    rovingRoots.delete(rovingRoot);
  } else {
    rovingRoots.set(rovingRoot, count);
  }
  rovingRoot = null;
}

onMounted(bindToolbarRoving);
onBeforeUnmount(unbindToolbarRoving);

/* iconOnly 显式传了以它为准；否则等 DOM 量出结果，首帧先按插槽在不在判断 */
const hasText = computed(() => {
  if (props.iconOnly !== undefined) return !props.iconOnly;
  return renderedHasText.value ?? slots.default !== undefined;
});

const ariaLabel = computed(() => props.ariaLabel);

/* 只有图标时读屏没有名称：开发期提醒，别把无名称的钮发出去 */
if (import.meta.env.DEV) {
  onMounted(() => {
    if (!hasText.value && !ariaLabel.value && !attrs["aria-labelledby"]) {
      console.warn(
        "[ToolbarButton] 只有图标的钮需要 aria-label 或 aria-labelledby。",
      );
    }
  });
}

const classes = computed(() => [
  "ef-toolbar-button",
  `ef-toolbar-button--${toolbar.size.value}`,
  { "ef-toolbar-button--icon-only": !hasText.value },
]);

/* 禁用链接只拦跳转，点击仍会冒泡到外层 */
function guardLinkClick(event: MouseEvent) {
  if (!isDisabled.value) return;
  event.preventDefault();
}

/* 禁用按钮要像原生 disabled 一样：同一个元素上的处理器和外层都收不到 */
function guardButtonClick(event: MouseEvent) {
  if (!isDisabled.value) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}
</script>

<template>
  <!--
    as-child：Reka 只提供 roving tabindex 和方向键，真实元素由这里给，
    data-disabled / aria-disabled 才不会被它内部的空值覆盖。
  -->
  <!-- 组 / 整条禁用的链接没有原生 disabled：focusable=false + tabindex=-1 退出序列 -->
  <RovingFocusItem
    v-if="isLink && isHardDisabled"
    ref="rootWrapper"
    as-child
    :focusable="false"
  >
    <component
      :is="as ?? 'a'"
      :target="target"
      :rel="rel"
      :role="isNativeLink ? 'link' : undefined"
      :aria-label="ariaLabel"
      aria-disabled="true"
      data-disabled=""
      data-roving-skip=""
      tabindex="-1"
      :class="classes"
      @click="guardLinkClick"
    >
      <span class="ef-toolbar-button__icon">
        <slot name="icon" />
      </span>
      <slot />
    </component>
  </RovingFocusItem>

  <!-- 自身禁用的链接仍留在工具栏序列里：只去掉地址，不夺走 tabindex -->
  <RekaToolbarLink v-else-if="isLink && isDisabled" ref="rootWrapper" as-child>
    <component
      :is="as ?? 'a'"
      :target="target"
      :rel="rel"
      :role="isNativeLink ? 'link' : undefined"
      :aria-label="ariaLabel"
      aria-disabled="true"
      data-disabled=""
      :class="classes"
      @click="guardLinkClick"
    >
      <span class="ef-toolbar-button__icon">
        <slot name="icon" />
      </span>
      <slot />
    </component>
  </RekaToolbarLink>

  <RekaToolbarLink v-else-if="isLink" ref="rootWrapper" as-child>
    <component
      :is="as ?? 'a'"
      :href="href"
      :target="target"
      :rel="rel"
      :aria-label="ariaLabel"
      :class="classes"
    >
      <span class="ef-toolbar-button__icon">
        <slot name="icon" />
      </span>
      <slot />
    </component>
  </RekaToolbarLink>

  <!--
    硬禁用传给 Reka：原生 disabled + 退出 roving；自身禁用只标 aria / data。
    值用空串，和 Toolbar / ToolbarGroup 一致；选择器只判断属性在不在。
    as-child 的插槽只认一个子节点，注释要留在外面，否则根会变成 fragment。
  -->
  <RekaToolbarButton v-else ref="rootWrapper" as-child :disabled="isHardDisabled">
    <button
      :type="type"
      :disabled="isHardDisabled || undefined"
      v-bind="isHardDisabled ? { tabindex: -1 } : {}"
      :aria-label="ariaLabel"
      :aria-disabled="isDisabled || undefined"
      :data-disabled="isDisabled ? '' : undefined"
      :data-roving-skip="isHardDisabled ? '' : undefined"
      :class="classes"
      @click.capture="guardButtonClick"
    >
      <span class="ef-toolbar-button__icon">
        <slot name="icon" />
      </span>
      <slot />
    </button>
  </RekaToolbarButton>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-toolbar-button {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  border: 0;
  padding: 0;
  font-size: var(--ef-text-sm);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  cursor: pointer;
  color: var(--ef-ink-secondary);
  background: transparent;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /* 焦点环压在相邻的钮上面 */
  &:focus-visible {
    z-index: 1;
  }
}

/* 两档尺寸：带子高 32 / 40，钮 28 / 36 */
.ef-toolbar-button--sm {
  height: 1.75rem;
  min-width: 1.75rem;
}

.ef-toolbar-button--md {
  height: 2.25rem;
  min-width: 2.25rem;
}

/* 有文字时左右留白；只有图标时留白为 0，钮是方的 */
.ef-toolbar-button--sm:not(.ef-toolbar-button--icon-only) {
  padding-inline: 0.5rem;
}

.ef-toolbar-button--md:not(.ef-toolbar-button--icon-only) {
  padding-inline: 0.625rem;
}

/*
 * 点击区用伪元素补出去。md 四周各 2px，正好盖住钮之间的缝和带子的内边距，
 * 到 40 × 40px；sm 横向只能补到缝为止（再多就盖到旁边的钮上了），是 32 × 40px。
 */
.ef-toolbar-button--sm::after {
  content: "";
  position: absolute;
  inset-block: -0.375rem;
  inset-inline: -0.125rem;
}

.ef-toolbar-button--md::after {
  content: "";
  position: absolute;
  inset: -0.125rem;
}

/* 只有图标时图标跟着档位走；旁边有字时都是 16px，和 text-sm 的字配 */
.ef-toolbar-button :deep(svg) {
  width: 1rem;
  height: 1rem;
}

.ef-toolbar-button--icon-only.ef-toolbar-button--md :deep(svg) {
  width: 1.25rem;
  height: 1.25rem;
}

.ef-toolbar-button__icon {
  display: flex;
  flex-shrink: 0;
}

/* 没有图标时插槽只留下注释节点，把空壳收掉，不占 gap */
.ef-toolbar-button__icon:empty {
  display: none;
}

/*
 * 悬停、按下。:where 把 :not 的特异性清零，让后面的按下态能盖住悬停；
 * 鼠标停在按下的开关钮、菜单开着的触发钮上时仍是反转填充。
 */
.ef-toolbar-button:hover:where(
  :not([data-disabled], [data-pressed], [data-popup-open], [data-state="open"])
) {
  color: var(--ef-ink);
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-toolbar-button:active:where(
  :not([data-disabled], [data-pressed], [data-popup-open], [data-state="open"])
) {
  background: color-mix(in srgb, var(--ef-ink) 10%, transparent);
}

/*
 * 按下的开关钮、还开着的菜单的触发钮：填充反转，图标变黄记号。
 * 菜单由 Reka 的 DropdownMenuTrigger 接管，只写 data-state="open"，没有 data-popup-open。
 */
.ef-toolbar-button[data-pressed],
.ef-toolbar-button[data-popup-open],
.ef-toolbar-button[data-state="open"] {
  color: var(--ef-ink-inverse);
  background: var(--ef-surface-inverse);
}

.ef-toolbar-button[data-pressed] .ef-toolbar-button__icon,
.ef-toolbar-button[data-popup-open] .ef-toolbar-button__icon,
.ef-toolbar-button[data-state="open"] .ef-toolbar-button__icon {
  color: var(--ef-accent-ink-inverse);
}

/* 禁用：透明底、灰字；按下的禁用钮用禁用色块 */
.ef-toolbar-button[data-disabled] {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
  background: transparent;
}

.ef-toolbar-button[data-disabled][data-pressed] {
  color: var(--ef-on-disabled);
  background: var(--ef-disabled);
}

.ef-toolbar-button[data-disabled][data-pressed] .ef-toolbar-button__icon {
  color: var(--ef-on-disabled);
}

/*
 * 高对比模式：底色被系统换掉，按下的和没按下的会成一个样子。
 * 按下的改用系统的“选中”色；这一个不让系统再改，文字和图标都写明，焦点环只换颜色。
 */
@media (forced-colors: active) {
  .ef-toolbar-button[data-pressed],
  .ef-toolbar-button[data-popup-open],
  .ef-toolbar-button[data-state="open"] {
    forced-color-adjust: none;
    color: HighlightText;
    background: Highlight;
    outline-color: Highlight;
  }

  .ef-toolbar-button[data-pressed] .ef-toolbar-button__icon,
  .ef-toolbar-button[data-popup-open] .ef-toolbar-button__icon,
  .ef-toolbar-button[data-state="open"] .ef-toolbar-button__icon {
    color: HighlightText;
  }

  .ef-toolbar-button[data-disabled][data-pressed] {
    color: Canvas;
    background: GrayText;
    outline-color: Highlight;
  }

  .ef-toolbar-button[data-disabled][data-pressed] .ef-toolbar-button__icon {
    color: Canvas;
  }

  .ef-toolbar-button[data-disabled] {
    color: GrayText;
  }
}
</style>
