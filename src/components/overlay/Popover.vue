<script lang="ts">
/*
 * 气泡卡片：点击触发、里面可以操作的一小块面板。
 *
 * 用法：
 *   <Popover title="显示" description="只影响这一页。" side="bottom">
 *     <template #trigger><Button variant="light">显示设置</Button></template>
 *     <Switch v-model="thumbnails">缩略图</Switch>
 *     <PopoverClose>
 *       <Button size="sm">完成</Button>
 *     </PopoverClose>
 *   </Popover>
 *
 * 默认插槽 = 面板内容；#trigger = 触发按钮；#title / #description 可代替同名属性。
 * 不是模态：点别处、按 Esc、焦点移出去都会关。必须做完才能继续的用 Dialog。
 */
export type PopoverSide = "top" | "bottom" | "left" | "right";
export type PopoverAlign = "start" | "center" | "end";

export type PopoverProps = {
  /** 标题。有它时它就是面板的可访问名称；没有时自己传 aria-label */
  title?: string;
  /** 标题下的一行说明，会关联给读屏 */
  description?: string;
  /** 面板出现在触发按钮的哪一侧。默认 bottom */
  side?: PopoverSide;
  /** 和触发按钮的哪一边对齐。默认 start */
  align?: PopoverAlign;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
  type ComponentPublicInstance,
} from "vue";
import {
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useIsCustomElement } from "../../composables/useIsCustomElement";
import { elementOf, useOverlayScope } from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopoverProps>(), {
  side: "bottom",
  align: "start",
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

/* 原生入口的触发壳：isCE 时 Trigger 的 click 到不了真实按钮 */
const isCustomElement = useIsCustomElement();
const triggerShellRef = ref<HTMLSpanElement | null>(null);

function toggleFromTrigger() {
  setOpen(!open.value);
}

/*
 * 原生入口里 ef-popover-close 是独立 CE，面板被 Teleport 到 body 后
 * provide 链接不回 PopoverRoot；关闭请求改走 DOM：close 壳在面板根上
 * 冒泡一个 ef-close 事件，这里接住统一关。
 */
function onPanelCloseRequest() {
  setOpen(false);
}

const slots = useSlots();
const attrs = useAttrs();
const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

const titleId = useId();
const descriptionId = useId();
/* 参考用真值判断：空字符串的标题/说明不渲染，也不参与命名 */
const hasTitle = computed(() => !!props.title || !!slots.title);
const hasDescription = computed(() => !!props.description || !!slots.description);

const describedBy = computed(() =>
  hasDescription.value ? { "aria-describedby": descriptionId } : {},
);
/* 作者自己传的 aria-labelledby 也要保留，Reka 会把这条关系改成触发按钮 */
const authorLabelledBy = computed(() => {
  const value = attrs["aria-labelledby"];
  return typeof value === "string" ? value : undefined;
});

/*
 * Reka 默认把面板的 aria-labelledby 指回触发按钮。有标题时，等内容真正挂上后
 * 把名称改成标题本身；没有标题时摘掉这条关系，让作者传的 aria-label 生效。
 * 面板是异步组件 + 每次打开都会重渲染，所以在内容引用和 open 上都挂一次。
 */
const contentRef = ref<HTMLElement | null>(null);
const content = (value: Element | ComponentPublicInstance | null) => {
  contentRef.value =
    value instanceof HTMLElement
      ? value
      : elementOf(value as ComponentPublicInstance | null);
};

function namePanel(panel: HTMLElement | null) {
  if (!panel) return;
  if (hasTitle.value) panel.setAttribute("aria-labelledby", titleId);
  else if (authorLabelledBy.value) {
    panel.setAttribute("aria-labelledby", authorLabelledBy.value);
  } else panel.removeAttribute("aria-labelledby");
}

watch(
  [contentRef, open, hasTitle, authorLabelledBy],
  () => {
    if (!open.value) return;
    namePanel(contentRef.value);
  },
  { flush: "post" },
);

/* 面板挂在 body 下，把触发处的主题一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
/*
 * 原生入口的锚点：壳是 display:contents，定位取壳里的真实触发元素；
 * Vue 入口照旧从 Trigger 实例上取。
 */
const anchor = computed(() => {
  const direct = elementOf(triggerRef.value);
  if (direct) return direct;
  const inner = triggerShellRef.value?.firstElementChild;
  return inner instanceof HTMLElement ? inner : null;
});
const { theme, choice, sync } = useOverlayScope(anchor);

/*
 * 关闭时 triggerRef 可能已被清空（组件实例在面板卸载过程中先失效），
 * 所以打开时把当时的触发元素记下来，关闭回焦用这份快照。
 */
let lastTrigger: HTMLElement | null = null;
watch(anchor, (element) => {
  if (element) lastTrigger = element;
}, { immediate: true, flush: "post" });

/* Tab 主动离开时，焦点已交给页面控件，关闭阶段不要再拉回触发按钮 */
let releasedFocus = false;

/*
 * 关闭回焦。
 *
 * Reka 的 FocusScope 在卸载时会把自己记录的“打开前焦点”还回去；真实浏览器里
 * 那个元素就是触发按钮，但脚本打开（测试、程序化调用）时它可能是 body。
 * 这里接住 closeAutoFocus 并阻止默认，由我们自己决定落点，行为才稳定。
 *
 * Tab 主动离开时焦点已经在页面控件上，不再拉回触发按钮。
 */
watch(open, (next) => {
  if (!next) return;
  /* 每次打开都复位让位标记，避免上一条用例的 Tab 离开影响到这一次关闭 */
  releasedFocus = false;
  sync();
});

function onCloseAutoFocus(event: Event) {
  event.preventDefault();
  if (releasedFocus) {
    releasedFocus = false;
    return;
  }
  (anchor.value ?? lastTrigger)?.focus({ preventScroll: true });
}

/*
 * 触发处的主题就是 <html> 上的全站主题时不抄：面板挂在 body 下本来就继承它，
 * 抄成固定值反而会在浮层开着时切换全站主题后停在旧色上。
 * inverse 是相对的，到了 body 下会反错，仍要抄。
 */
const scopeTheme = computed(() => {
  const themed = anchor.value?.closest<HTMLElement>("[data-theme]") ?? null;
  if (!themed) return undefined;
  if (
    themed === themed.ownerDocument.documentElement &&
    themed.getAttribute("data-theme") !== "inverse"
  ) {
    return undefined;
  }
  return theme.value;
});
const scopeChoice = computed(() => {
  const chosen = anchor.value?.closest<HTMLElement>("[data-choice]") ?? null;
  if (!chosen || chosen === chosen.ownerDocument.documentElement) return undefined;
  return choice.value;
});

/* 面板里能按 Tab 到达的元素；和 Reka 一样排掉禁用、隐藏和 inert */
const TABBABLE = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  "iframe",
  "object",
  "embed",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function isVisible(element: HTMLElement, upTo: ParentNode): boolean {
  if (getComputedStyle(element).visibility === "hidden") return false;
  let node: HTMLElement | null = element;
  while (node) {
    if (getComputedStyle(node).display === "none") return false;
    if (node === upTo) break;
    node = node.parentElement;
  }
  return true;
}

function tabStops(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.closest("[inert]") &&
      isVisible(element, root),
  );
}

/*
 * 参考是非模态：焦点移入但不锁住，Tab 走到边界就离开面板并关闭。
 * Reka 的 FocusScope 无条件把 Tab 圈在面板里，这里在捕获阶段先接住边界的那一次，
 * 把焦点接到触发按钮前后的页面控件；先移动焦点再关闭，卸载时才不会被拉回触发钮。
 */
function releaseTab(event: KeyboardEvent) {
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
  const panel = contentRef.value;
  const active = document.activeElement;
  if (!panel || !(active instanceof HTMLElement)) return;

  const stops = tabStops(panel);
  /* 面板本身有焦点（里面没有可聚焦项）时直接离开；否则只在首末项接管 */
  if (active !== panel) {
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (!edge || active !== edge) return;
  }

  event.preventDefault();
  event.stopPropagation();
  /*
   * 按文档顺序取落点：往前是触发按钮之后的第一个页面控件（面板被 Teleport
   * 到 body 末尾，因此不能靠面板邻居推断）；往回按参考收回触发按钮。
   */
  const trigger = anchor.value;
  let target: HTMLElement | undefined;
  if (event.shiftKey) {
    target = trigger ?? undefined;
  } else if (trigger) {
    target = [...document.querySelectorAll<HTMLElement>(TABBABLE)].find(
      (element) =>
        element !== trigger &&
        element.tabIndex >= 0 &&
        !panel.contains(element) &&
        !element.closest("[inert]") &&
        !element.hasAttribute("data-reka-focus-guard") &&
        Boolean(trigger.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING),
    );
  }
  /* 焦点已经由这里交出去，关闭阶段不要再拉回触发按钮 */
  releasedFocus = true;
  (target ?? trigger)?.focus({ preventScroll: true });
  setOpen(false);
}

/* 打开时把焦点送进面板；没有可聚焦项时落在面板本身，和参考一致 */
function onOpenAutoFocus(event: Event) {
  const panel = contentRef.value;
  if (!panel) return;
  event.preventDefault();
  (tabStops(panel)[0] ?? panel).focus({ preventScroll: true });
}

/* 关闭时的回焦交给 Reka：非模态实现会按“焦点是否已离开面板”决定要不要拉回触发按钮 */
</script>

<template>
  <PopoverRoot :open="open" @update:open="setOpen">
    <!--
      原生入口：Trigger 的 click 只能合并到 <slot> 出口（真实按钮运行时
      后填，收不到），用一层不参与布局的壳接点击，再调 onOpenToggle。
    -->
    <span
      v-if="isCustomElement"
      ref="triggerShellRef"
      class="ef-popover__trigger"
      @click="toggleFromTrigger"
    >
      <slot name="trigger" />
    </span>
    <PopoverTrigger v-else ref="triggerRef" as-child>
      <slot name="trigger" />
    </PopoverTrigger>

    <PopoverPortal>
      <!-- 参考的 Positioner 默认绝对定位：长内容能撑高页面，底部靠页面滚动看到 -->
      <PopoverContent
        :ref="content"
        v-bind="{ ...$attrs, ...describedBy }"
        class="ef-popover"
        :side="side"
        :align="align"
        :side-offset="4"
        :collision-padding="5"
        position-strategy="absolute"
        :data-theme="scopeTheme"
        :data-choice="scopeChoice"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
        @keydown.capture="releaseTab"
        @ef-close="onPanelCloseRequest"
      >
        <!--
          容器常驻：原生自定义元素升级时插槽可能晚到，用 v-if="$slots.x" 包住布局会整段不渲染。
          只有内容节点按标题 / 说明的有无出现，空容器由下面的 :empty 收掉。
        -->
        <div class="ef-popover__head">
          <h2 v-if="hasTitle" :id="titleId" class="ef-popover__title">
            <slot name="title">{{ title }}</slot>
          </h2>
          <p v-if="hasDescription" :id="descriptionId" class="ef-popover__description">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
        <slot />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style scoped lang="scss">
/* 原生入口的触发壳：不参与布局，只把点击接住 */
.ef-popover__trigger {
  display: contents;
}

/*
 * 面板根是 Teleport 出来的，拿不到本组件的 scoped 标记，所有外壳规则走 :global。
 * 每个选择器都整条写进 :global()：Vue 只给 :global 的顶层声明去掉作用域标记，
 * 嵌套在里面的 & 规则仍会被加上 data-v，Teleport 之后就不命中。
 *
 * 只有和 src/styles/_overlay-roots.scss 撞车的属性（高度上限、滚动、进出场动画）
 * 写成两个类，压过共享壳；其余保持单个类，消费方后加载的普通 class 才能覆盖。
 */
:global(.ef-popover) {
  --ef-popover-shift-x: 0px;
  --ef-popover-shift-y: 0px;

  min-width: 10rem;
  opacity: 1;
  translate: 0 0;
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);
}

/* 参考面板没有高度上限：长内容把页面撑高，由页面滚动，不出现面板内部滚动 */
:global(.ef-popover.ef-popover) {
  max-height: none;
  overflow: visible;
  overscroll-behavior: auto;
}

:global(.ef-popover[data-side="top"]) {
  --ef-popover-shift-y: 4px;
}

:global(.ef-popover[data-side="bottom"]) {
  --ef-popover-shift-y: -4px;
}

:global(.ef-popover[data-side="left"]) {
  --ef-popover-shift-x: 4px;
}

:global(.ef-popover[data-side="right"]) {
  --ef-popover-shift-x: -4px;
}

/*
 * 用过渡而不是关键帧：开关到一半反向时从当前值折回，不跳回起点。
 * Reka 的 Presence 只按 animationend 卸载，所以开关各挂一段看不见的动画，
 * 时长和对应的过渡一致，卸载时机仍由 Presence 掌握。
 */
:global(.ef-popover.ef-popover[data-state="open"]) {
  animation: ef-popover-hold-in var(--ef-duration-base) linear;
}

:global(.ef-popover.ef-popover[data-state="closed"]) {
  opacity: 0;
  animation: ef-popover-hold-out var(--ef-duration-fast) linear both;
}

/* 强调条只在进场时长出来，退场跟着面板一起淡出，不单独缩没 */
:global(.ef-popover.ef-popover::before) {
  scale: 1 1;
  animation: none;
  transition: scale var(--ef-duration-base) var(--ef-ease-exit);
}

:global(.ef-popover[data-state="closed"]::before) {
  scale: 1 1;
  animation: none;
}

/* 元素挂上时的起点：淡入 + 从触发处那一侧挪 4px；强调条同时从 0 伸出来 */
@starting-style {
  :global(.ef-popover) {
    opacity: 0;
    translate: var(--ef-popover-shift-x) var(--ef-popover-shift-y);
  }

  :global(.ef-popover.ef-popover::before) {
    scale: 0 1;
  }
}

.ef-popover__head {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

/*
 * 标题 / 说明容器一直渲染，空位用 :empty 收掉：原生自定义元素升级时插槽
 * 可能还没解析完，用 v-if="$slots.x" 判断会在那一刻整段不渲染。
 */
.ef-popover__head:empty {
  display: none;
}

.ef-popover__title {
  color: var(--ef-ink);
  font-size: var(--ef-text-base);
  font-weight: 700;
  line-height: 1.6;
}

.ef-popover__description {
  color: var(--ef-ink-secondary);
}

/* 只让 Presence 收到事件，不改任何可见属性 */
@keyframes ef-popover-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-popover-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}

/* 高对比模式不要那条只有装饰作用的实色条 */
@media (forced-colors: active) {
  :global(.ef-popover.ef-popover::before) {
    display: none;
  }
}

/* 减少动态效果时直接开关，也避免 Presence 等 200ms 才卸载 */
@media (prefers-reduced-motion: reduce) {
  :global(.ef-popover),
  :global(.ef-popover.ef-popover[data-state="open"]),
  :global(.ef-popover.ef-popover[data-state="closed"]),
  :global(.ef-popover.ef-popover::before),
  :global(.ef-popover.ef-popover[data-state="open"]::before),
  :global(.ef-popover.ef-popover[data-state="closed"]::before) {
    animation: none;
    transition: none;
  }
}
</style>
