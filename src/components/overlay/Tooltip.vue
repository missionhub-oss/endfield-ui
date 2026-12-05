<script lang="ts">
/*
 * 文字提示：悬停或键盘聚焦时出现的一句说明。
 *
 * 用法：
 *   <Tooltip content="添加到编队">
 *     <IconButton aria-label="添加"><Plus /></IconButton>
 *   </Tooltip>
 *
 *   <Tooltip side="bottom" :arrow="false" content="紧贴触发元素">
 *     <Button variant="text">说明</Button>
 *   </Tooltip>
 *
 * 默认插槽 = 触发元素（只能是一个能接收 ref 与事件的元素）。内容也可以写成 #content。
 * 提示内容会作为补充说明关联给读屏；和触发元素的可访问名（aria-label / ariaLabel）
 * 一致时不重复关联。触屏上没有悬停；必要的信息不要只放在这里。
 */
export type TooltipSide = "top" | "bottom" | "left" | "right";
export type TooltipAlign = "start" | "center" | "end";

export type TooltipProps = {
  /** 提示的内容：一句话，不放交互元素 */
  content?: string | number;
  /** 出现在触发元素的哪一侧，放不下时自动翻到对面。默认 top */
  side?: TooltipSide;
  /** 和触发元素哪一边对齐。默认 center */
  align?: TooltipAlign;
  /** 悬停多久后出现，毫秒。默认 300；在 TooltipProvider 里跟随它 */
  delay?: number;
  /** 指向触发元素的小三角，默认有。关掉后提示贴着触发元素 */
  arrow?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  /** 不再出现 */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  cloneVNode,
  computed,
  defineComponent,
  getCurrentInstance,
  inject,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useSlots,
  watch,
  type ComponentPublicInstance,
  type VNode,
} from "vue";
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider as RekaTooltipProvider,
  TooltipRoot,
  TooltipTrigger,
  injectTooltipProviderContext,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useIsCustomElement } from "../../composables/useIsCustomElement";
import {
  TOOLTIP_DELAY_KEY,
  elementOf,
  useOverlayScope,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TooltipProps>(), {
  side: "top",
  align: "center",
  arrow: true,
  disabled: false,
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

/*
 * 禁用和 open 同时成立时，渲染始终收起；内部状态也一并关掉，
 * 否则重新启用时提示会自己弹出来。
 */
const renderedOpen = computed(() => !props.disabled && open.value);

function closeIfDisabled() {
  if (props.disabled && open.value) setOpen(false);
}

watch([() => props.disabled, open], closeIfDisabled);
onMounted(closeIfDisabled);

/* 常驻描述的 id：和提示内容一起挂在 body 下，供 aria-describedby 指向 */
const descriptionId = useId();
const slots = useSlots();
const hasContentSlot = computed(() => !!slots.content);
const mounted = ref(false);
onMounted(() => {
  mounted.value = true; // 服务端没有 body，挂载后才补隐藏描述
});

/* 插槽里的 v-for / 多根节点会先包成 Fragment，展平后再找真正的触发元素 */
function flattenTriggerNodes(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment && Array.isArray(node.children)
      ? flattenTriggerNodes(node.children as VNode[])
      : [node],
  );
}

/*
 * 触发元素外面包一层，把 aria-describedby 合到真正的子元素上。
 * Vue 没有 cloneElement；这一层也负责在提示与可访问名一字不差时
 * 显式写 null，压掉基元打开后补上的隐藏描述 id。
 */
const TooltipTriggerChild = defineComponent({
  name: "EfTooltipTriggerChild",
  inheritAttrs: false,
  props: {
    descriptionId: { type: String, required: true },
    contentText: { type: [String, Number], default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots: triggerSlots }) {
    return () => {
      const children = flattenTriggerNodes(triggerSlots.default?.() ?? []);
      const index = children.findIndex((child) => child.type !== Comment);
      if (index === -1) return children;

      /*
       * 参考在类型层只接受一个 ReactElement；Vue 插槽能塞多个根节点，
       * 这里只把第一个接进提示链路，其余节点会静默失效，所以开发时提示一次。
       */
      if (import.meta.env.DEV) {
        const extra = children.filter(
          (child, childIndex) => childIndex > index && child.type !== Comment,
        );
        if (extra.length > 0) {
          console.warn(
            "[Tooltip] 默认插槽只能放一个触发元素；其余节点不会获得提示和 aria-describedby。",
          );
        }
      }

      const child = children[index];
      if (!child) return children;
      /*
       * 可访问名有两种写法：原生 aria-label，以及本库 ToolbarButton 的
       * ariaLabel prop（它最终会渲染成 aria-label）。两种都要认，否则
       * Tooltip 包 ToolbarButton 时同一句话会被读屏播两遍。
       */
      const label = child.props?.["aria-label"] ?? child.props?.ariaLabel;
      const repeatsLabel =
        typeof props.contentText === "string" &&
        typeof label === "string" &&
        props.contentText.trim() === label.trim();
      const existing = child.props?.["aria-describedby"];

      /*
       * 禁用时保持触发元素原样；同名时不重复关联，但保留它自己的说明。
       * 用 null 而不是 undefined：Vue 会因此移除属性，挡住基元的 id。
       */
      let describedBy: unknown = existing;
      if (!props.disabled) {
        describedBy = repeatsLabel
          ? (existing ?? null)
          : typeof existing === "string"
            ? `${existing} ${props.descriptionId}`
            : props.descriptionId;
      }

      /*
       * cloneVNode 自己还会把 child.props 再合并一次；先把副本的 props 清空，
       * 只合并这一份，否则同名事件（例如 onClick）会被挂两遍、触发两次。
       * ref 留在原 vnode 上，不从 props 里再合并，避免覆盖子元素自己的引用。
       */
      const merged = mergeProps(
        attrs,
        child.props ?? {},
        { "aria-describedby": describedBy },
      );
      delete merged.ref;
      const cloned = cloneVNode({ ...child, props: {} }, merged);
      if (children.length === 1) return cloned;
      const next = children.slice();
      next[index] = cloned;
      return next;
    };
  },
});

/* 没在 Provider 里时自己等 300ms；在 Provider 里不传 delay 就跟随它 */
const providerDelay = inject(TOOLTIP_DELAY_KEY, null);
const delayDuration = computed(() => props.delay ?? providerDelay?.value ?? 300);

/*
 * Reka 的 TooltipRoot 必须有 Provider。已经在我们自己的 TooltipProvider 里时
 * 直接透传（保住相邻提示的 skipDelay）；单独用时就地补一个默认 Provider。
 * skipDelay 设为 0：参考的单条提示不分组，每次悬停都重新等 delay，
 * 只有显式放进 TooltipProvider 才共享相邻免延迟。
 */
const SlotOnly = defineComponent({
  name: "EfTooltipSlot",
  setup(_, { slots }) {
    return () => slots.default?.();
  },
});
const inProvider = !!injectTooltipProviderContext(null);
const shell = inProvider ? SlotOnly : RekaTooltipProvider;
const shellProps = inProvider ? {} : { delayDuration: 300, skipDelayDuration: 0 };

/*
 * 原生入口的触发壳：as-child 只会把悬停/焦点监听合并到 <slot> 出口上，
 * 真正的按钮是运行时后填的，事件收不到。改为在宿主元素上委托监听
 * （宿主是 light DOM 元素，子元素事件冒泡必经），aria-describedby 仍由
 * TooltipTriggerChild 合并到真实子元素上。
 */
const isCustomElement = useIsCustomElement();

/* 宿主委托：pointermove / pointerout / focusin / focusout / click 都冒泡 */
let hoverTimer: ReturnType<typeof setTimeout> | undefined;

/* Reka 的 delayDuration 语义：指针进入后等 delay 再开；provider 的相邻免延迟由
 * TooltipProvider 的组桥继续生效（它们改的是 DOM 上的 data-* 标记）。 */
function clearHoverTimer() {
  if (hoverTimer !== undefined) {
    clearTimeout(hoverTimer);
    hoverTimer = undefined;
  }
}

function onHostPointerMove(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  if (props.disabled || renderedOpen.value) return;
  clearHoverTimer();
  hoverTimer = setTimeout(() => {
    hoverTimer = undefined;
    setOpen(true);
  }, delayDuration.value);
}

function onHostPointerOut(event: PointerEvent) {
  clearHoverTimer();
  /* 相关目标还在宿主里时不算离开（在子元素之间移动） */
  if (
    event.relatedTarget instanceof Node &&
    shellHost()?.contains(event.relatedTarget)
  ) {
    return;
  }
  setOpen(false);
}

function onHostFocusIn(event: FocusEvent) {
  if (props.disabled) return;
  if (!(event.target instanceof Element)) return;
  if (!event.target.matches?.(":focus-visible")) return;
  setOpen(true);
}

function onHostFocusOut(event: FocusEvent) {
  if (
    event.relatedTarget instanceof Node &&
    shellHost()?.contains(event.relatedTarget)
  ) {
    return;
  }
  setOpen(false);
}

function onHostClick() {
  setOpen(false);
}

/* CE 宿主元素；onBeforeUnmount 时摘监听 */
function shellHost(): HTMLElement | null {
  const host = (getCurrentInstance() as unknown as { ce?: Element | null })
    ?.ce;
  return host instanceof HTMLElement ? host : null;
}

const hostListeners: Array<[string, EventListener]> = [];

onMounted(() => {
  if (!isCustomElement) return;
  const host = shellHost();
  if (!host) return;
  for (const [name, handler] of [
    ["pointermove", onHostPointerMove],
    ["pointerout", onHostPointerOut],
    ["focusin", onHostFocusIn],
    ["focusout", onHostFocusOut],
    ["click", onHostClick],
  ] as const) {
    const listener = handler as EventListener;
    host.addEventListener(name, listener);
    hostListeners.push([name, listener]);
  }
});

onBeforeUnmount(() => {
  clearHoverTimer();
  const host = shellHost();
  for (const [name, handler] of hostListeners) {
    host?.removeEventListener(name, handler);
  }
  hostListeners.length = 0;
});

/*
 * 提示是一块和页面相反的颜色：把触发处的主题取反后带到 body 下
 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor, true);

/*
 * Esc 和点击触发元素时参考会立即收起，不走 200ms 淡出；悬停移开、受控关闭
 * 仍然淡出。Reka 不暴露 instantType，这里在关闭动作发生的同一拍记一个标记，
 * 面板上的 [data-instant] 据此跳过过渡。属性名与参考的 data-instant 对齐。
 *
 * 关闭动作可能晚一拍（点击在 pointerdown 之后的 click 才真正关），所以标记
 * 保留约 300ms；过了窗口还没关，说明 Esc 被上层浮层吃掉，标记作废，
 * 后续悬停移开的正常关闭不会被误跳过淡出。
 */
const INSTANT_WINDOW = 300;

const closingInstant = ref(false);
let instantTimer: ReturnType<typeof setTimeout> | undefined;

watch(renderedOpen, (next) => {
  if (!next) return;
  closingInstant.value = false;
  sync(); // 每次打开前重新取主题，页面切换后不会残留旧值
});

function armInstant() {
  closingInstant.value = true;
  if (instantTimer !== undefined) clearTimeout(instantTimer);
  instantTimer = setTimeout(() => {
    instantTimer = undefined;
    if (renderedOpen.value) closingInstant.value = false;
  }, INSTANT_WINDOW);
}

function onDocumentPointerDown(event: Event) {
  if (!renderedOpen.value) return; // 关着的时候点触发元素不产生关闭动作
  const trigger = anchor.value;
  if (trigger && event.target instanceof Node && trigger.contains(event.target)) {
    armInstant();
  }
}

function onDocumentKeydown(event: KeyboardEvent) {
  /* 只有开着的提示才可能被 Esc 收起；别的提示不该留下标记 */
  if (event.key !== "Escape" || !renderedOpen.value) return;
  armInstant();
}

/* --- 原生入口的触发壳事件：把悬停/焦点/点击折算成开合 ------------------- */

watch(
  renderedOpen,
  (isOpen) => {
    if (typeof document === "undefined") return;
    if (isOpen) {
      document.addEventListener("pointerdown", onDocumentPointerDown, true);
      document.addEventListener("keydown", onDocumentKeydown, true);
      return;
    }
    document.removeEventListener("pointerdown", onDocumentPointerDown, true);
    document.removeEventListener("keydown", onDocumentKeydown, true);
    /*
     * 不能在这一拍就撤标记：这次 watcher 先于 DOM 更新跑，面板还需要带着
     * [data-instant] 渲染出关闭态，Presence 才会立刻卸载、不播淡出。
     */
    void nextTick(() => {
      closingInstant.value = false;
    });
  },
  { immediate: true },
);

/*
 * 参考按最近的裁剪祖先做碰撞检测（clipping ancestors），Reka 默认只看视口。
 * 这里把触发元素上方真正会裁剪的祖先找出来传给基元；sticky 只有 partial /
 * always 两档，无法复刻参考的 sticky=false，属于基元限制。
 */
const clippingAncestors = computed<Element[]>(() => {
  if (typeof window === "undefined") return [];
  const ancestors: Element[] = [];
  let node = anchor.value?.parentElement ?? null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = getComputedStyle(node);
    const clips = /auto|scroll|overlay|hidden|clip/.test(
      `${style.overflow}${style.overflowX}${style.overflowY}`,
    );
    if (clips && style.display !== "inline" && style.display !== "contents") {
      ancestors.push(node);
    }
    node = node.parentElement;
  }
  return ancestors;
});

/*
 * 小三角要对准触发元素的中心，而不是面板中线：align=start/end 或贴边
 * 碰撞位移后，面板中心和触发元素中心并不在同一条线上。基元不给三角
 * 中间件，这里用两边的实际矩形算一个偏移，写进 CSS 变量。
 */
const contentEl = ref<HTMLElement | null>(null);

/* 面板可能被基元包在 data-reka-popper-content-wrapper 里，取真正的面板节点 */
function setContent(value: Element | ComponentPublicInstance | null) {
  const el = elementOf(value);
  contentEl.value =
    el && el.hasAttribute("data-reka-popper-content-wrapper")
      ? (el.firstElementChild as HTMLElement | null)
      : el;
}

const ARROW_HALF_REM = 0.25; // 0.5rem 三角的一半，和 CSS 的负偏移同单位
const ARROW_PADDING = 5; // 与基元默认的 arrowPadding 一致，三角不贴面板边

let arrowObserver: MutationObserver | null = null;
let arrowResizeObserver: ResizeObserver | null = null;
let arrowDisposed = false;

/* rem 跟着根字号走；矩形测量是 px，换算后再参与 clamp */
function arrowHalf() {
  if (typeof window === "undefined") return ARROW_HALF_REM * 16;
  const rootSize = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return ARROW_HALF_REM * (Number.isFinite(rootSize) ? rootSize : 16);
}

function clampArrow(center: number, length: number) {
  const half = arrowHalf();
  const min = half + ARROW_PADDING;
  const max = length - half - ARROW_PADDING;
  return Math.min(Math.max(center, min), Math.max(min, max));
}

function placeArrow() {
  const tip = contentEl.value;
  const trigger = anchor.value;
  if (!props.arrow || !tip || !trigger) return;
  if (tip.getAttribute("data-state") === "closed") return;

  const side = tip.getAttribute("data-side");
  if (side !== "top" && side !== "bottom" && side !== "left" && side !== "right") {
    return;
  }
  const tipRect = tip.getBoundingClientRect();
  if (!tipRect.width || !tipRect.height) return; // 基元还没算完位置

  const triggerRect = trigger.getBoundingClientRect();
  const originX = tipRect.left + tip.clientLeft;
  const originY = tipRect.top + tip.clientTop;

  const offset =
    side === "top" || side === "bottom"
      ? clampArrow(
          triggerRect.left + triggerRect.width / 2 - originX,
          tip.clientWidth,
        )
      : clampArrow(
          triggerRect.top + triggerRect.height / 2 - originY,
          tip.clientHeight,
        );

  const next = `${offset}px`;
  if (tip.style.getPropertyValue("--ef-tooltip-arrow-offset") !== next) {
    tip.style.setProperty("--ef-tooltip-arrow-offset", next);
  }
}

function stopArrowSync() {
  arrowObserver?.disconnect();
  arrowObserver = null;
  arrowResizeObserver?.disconnect();
  arrowResizeObserver = null;
  if (typeof window === "undefined") return;
  window.removeEventListener("scroll", placeArrow, true);
  window.removeEventListener("resize", placeArrow);
}

function startArrowSync() {
  stopArrowSync();
  const tip = contentEl.value;
  if (!props.arrow || !tip || typeof window === "undefined") return;

  placeArrow();

  /* 基元翻转方向或重新定位时都会改 style / data-side，跟着重算 */
  if (typeof MutationObserver !== "undefined") {
    arrowObserver = new MutationObserver(placeArrow);
    arrowObserver.observe(tip, {
      attributes: true,
      attributeFilter: ["style", "data-side"],
    });
    const positioner = tip.parentElement;
    if (positioner) {
      arrowObserver.observe(positioner, {
        attributes: true,
        attributeFilter: ["style"],
      });
    }
  }
  if (typeof ResizeObserver !== "undefined") {
    arrowResizeObserver = new ResizeObserver(placeArrow);
    arrowResizeObserver.observe(tip);
    if (anchor.value) arrowResizeObserver.observe(anchor.value);
  }
  window.addEventListener("scroll", placeArrow, true);
  window.addEventListener("resize", placeArrow);
}

watch(
  [renderedOpen, contentEl, () => props.arrow],
  async ([isOpen, tip]) => {
    if (!isOpen || !tip) {
      stopArrowSync();
      return;
    }
    await nextTick(); // 等浮层挂载、基元算完第一轮位置
    if (arrowDisposed || !renderedOpen.value || !contentEl.value) return;
    startArrowSync();
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
  arrowDisposed = true;
  stopArrowSync();
  if (instantTimer !== undefined) clearTimeout(instantTimer);
  if (typeof document === "undefined") return;
  document.removeEventListener("pointerdown", onDocumentPointerDown, true);
  document.removeEventListener("keydown", onDocumentKeydown, true);
});
</script>

<template>
  <component :is="shell" v-bind="shellProps">
    <TooltipRoot
      :open="renderedOpen"
      :delay-duration="delayDuration"
      :disabled="disabled"
      @update:open="setOpen"
    >
      <!--
        原生入口：TooltipTrigger 的监听只能合并到 <slot> 出口（真实按钮
        是运行时后填的，收不到事件）。这里让 Trigger 只渲染一个注释占位
        （不参与布局、不生成盒子），事件由宿主层委托接住。
      -->
      <TooltipTrigger v-if="isCustomElement" as-child>
        <TooltipTriggerChild
          :description-id="descriptionId"
          :content-text="hasContentSlot ? undefined : content"
          :disabled="disabled"
        >
          <slot />
        </TooltipTriggerChild>
      </TooltipTrigger>
      <TooltipTrigger v-else ref="triggerRef" as-child>
        <TooltipTriggerChild
          :description-id="descriptionId"
          :content-text="hasContentSlot ? undefined : content"
          :disabled="disabled"
        >
          <slot />
        </TooltipTriggerChild>
      </TooltipTrigger>

      <!-- 常驻的隐藏描述：提示还没打开时，读屏也能从触发元素拿到这句话 -->
      <Teleport v-if="mounted" to="body">
        <span v-if="!disabled" :id="descriptionId" hidden>
          <slot name="content">{{ content }}</slot>
        </span>
      </Teleport>

      <TooltipPortal>
        <TooltipContent
          :ref="setContent"
          v-bind="$attrs"
          class="ef-tooltip"
          tabindex="-1"
          :side="side"
          :align="align"
          :side-offset="arrow ? 8 : 2"
          :collision-padding="5"
          :collision-boundary="clippingAncestors"
          :arrow-padding="5"
          :data-theme="theme"
          :data-choice="choice"
          :data-instant="closingInstant ? '' : undefined"
        >
          <span v-if="arrow" class="ef-tooltip__arrow" aria-hidden="true" />
          <slot name="content">{{ content }}</slot>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </component>
</template>

<style scoped lang="scss">
/*
 * 面板根是 TooltipContent 自己渲染的元素，拿不到本组件的 scoped 标记；
 * 所有面板规则走 :global，类名写两遍压过 _overlay-roots.scss 的同名规则。
 * 动画/过渡与参考一致：进场 200ms 位移 + 淡入，退场只淡出；用过渡而不是
 * 关键帧，开关反向时能从当前值折回，不跳回起点。
 */
:global(.ef-tooltip.ef-tooltip) {
  /* 透明的边线：高对比模式下背景被系统覆盖，边线会自己显形 */
  position: relative;
  z-index: var(--ef-z-overlay);
  max-width: 16rem;
  border: 1px solid transparent;
  background: var(--ef-surface-raised);
  padding: 0.375rem 0.625rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  overflow-wrap: anywhere;

  /* 进场从触发元素那一侧挪过来 4px；退场不再位移 */
  --ef-tooltip-shift-x: 0px;
  --ef-tooltip-shift-y: 0px;

  opacity: 1;
  translate: 0 0;
  /* 共享样表里还留着旧的 ef-overlay-* 关键帧，这里用过渡 + @starting-style 取代它 */
  animation: none;
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-fast) var(--ef-ease-standard);
}

:global(.ef-tooltip.ef-tooltip[data-side="top"]) {
  --ef-tooltip-shift-y: 4px;
}

:global(.ef-tooltip.ef-tooltip[data-side="bottom"]) {
  --ef-tooltip-shift-y: -4px;
}

:global(.ef-tooltip.ef-tooltip[data-side="left"]) {
  --ef-tooltip-shift-x: 4px;
}

:global(.ef-tooltip.ef-tooltip[data-side="right"]) {
  --ef-tooltip-shift-x: -4px;
}

/* 键盘聚焦、移到相邻提示时基元要它立刻出现，整个不过渡 */
:global(.ef-tooltip.ef-tooltip[data-state="instant-open"]) {
  animation: none;
  transition: none;
}

/*
 * 正常关闭：可见的透明度走过渡，另挂一段不可见动画让 Reka 的 Presence
 * 等到 200ms 再卸载节点。Esc / 点击 / 组内交接带 [data-instant]，直接消失。
 */
:global(.ef-tooltip.ef-tooltip[data-state="closed"]) {
  opacity: 0;
  animation: ef-tooltip-presence var(--ef-duration-fast) linear both;
}

:global(.ef-tooltip.ef-tooltip[data-instant]) {
  opacity: 0;
  transition: none;
  animation: none;
}

@starting-style {
  :global(.ef-tooltip.ef-tooltip) {
    opacity: 0;
    translate: var(--ef-tooltip-shift-x) var(--ef-tooltip-shift-y);
  }
}

@media (forced-colors: active) {
  :global(.ef-tooltip.ef-tooltip) {
    border-color: CanvasText;
  }

  :global(.ef-tooltip__arrow) {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  :global(.ef-tooltip.ef-tooltip) {
    transition: none;
  }

  :global(.ef-tooltip.ef-tooltip[data-state="closed"]) {
    animation: none;
  }

  /* 不再有过渡后，Reka 的 Presence 需要立刻卸载节点 */
  :global(.ef-tooltip.ef-tooltip[data-state="closed"][data-instant]) {
    animation: none;
  }
}

/*
 * Reka 在面板里额外渲染一个 role="tooltip" 的隐藏副本，参考没有这个节点。
 * 触发元素的 aria-describedby 已经指向常驻描述，这份副本只会让读屏多读一遍，
 * 所以从可访问树里移除。
 */
:global(.ef-tooltip.ef-tooltip > [role="tooltip"]) {
  display: none;
}

/* 三角本体的尺寸与材质；装饰层不接鼠标 */
:global(.ef-tooltip__arrow) {
  position: absolute;
  width: 0.5rem;
  height: 0.5rem;
  background: var(--ef-surface-raised);
  transform: rotate(45deg);
  pointer-events: none;
}

:global(.ef-tooltip.ef-tooltip[data-side="top"] .ef-tooltip__arrow) {
  bottom: -0.25rem;
  left: calc(var(--ef-tooltip-arrow-offset, 50%) - 0.25rem);
}

:global(.ef-tooltip.ef-tooltip[data-side="bottom"] .ef-tooltip__arrow) {
  top: -0.25rem;
  left: calc(var(--ef-tooltip-arrow-offset, 50%) - 0.25rem);
}

:global(.ef-tooltip.ef-tooltip[data-side="left"] .ef-tooltip__arrow) {
  right: -0.25rem;
  top: calc(var(--ef-tooltip-arrow-offset, 50%) - 0.25rem);
}

:global(.ef-tooltip.ef-tooltip[data-side="right"] .ef-tooltip__arrow) {
  left: -0.25rem;
  top: calc(var(--ef-tooltip-arrow-offset, 50%) - 0.25rem);
}

/* 只在 Presence 退场时用到，不改变任何可见属性 */
@keyframes ef-tooltip-presence {
  from,
  to {
    outline-color: transparent;
  }
}
</style>
