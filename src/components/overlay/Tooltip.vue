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
 * 默认插槽 = 触发元素（一个能接收 ref 与事件的元素）。内容也可以写成 #content。
 * 提示内容会作为补充说明关联给读屏；和触发元素的 aria-label 一致时不重复关联。
 * 触屏上没有悬停；必要的信息不要只放在这里。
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
 * Vue 没有 cloneElement；这一层也负责在提示与 aria-label 一字不差时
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

      const child = children[index];
      if (!child) return children;
      const label = child.props?.["aria-label"];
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

      const cloned = cloneVNode(
        child,
        mergeProps(attrs, child.props ?? {}, { "aria-describedby": describedBy }),
      );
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
 */
const SlotOnly = defineComponent({
  name: "EfTooltipSlot",
  setup(_, { slots }) {
    return () => slots.default?.();
  },
});
const inProvider = !!injectTooltipProviderContext(null);
const shell = inProvider ? SlotOnly : RekaTooltipProvider;
const shellProps = inProvider ? {} : { delayDuration: 300, skipDelayDuration: 400 };

/* 提示是一块和页面相反的颜色：把触发处的主题取反后带到 body 下 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor, true);
watch(renderedOpen, (next) => {
  if (next) sync(); // 每次打开前重新取主题，页面切换后不会残留旧值
});

/*
 * 小三角要对准触发元素的中心，而不是面板中线：align=start/end 或贴边
 * 碰撞位移后，面板中心和触发元素中心并不在同一条线上。基元不给三角
 * 中间件，这里用两边的实际矩形算一个偏移，写进 CSS 变量。
 */
const contentEl = ref<HTMLElement | null>(null);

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
      <TooltipTrigger ref="triggerRef" as-child>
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
          as-child
          v-bind="$attrs"
          :side="side"
          :align="align"
          :side-offset="arrow ? 8 : 2"
          :collision-padding="5"
          :arrow-padding="5"
        >
          <div
            ref="contentEl"
            class="ef-tooltip"
            :data-theme="theme"
            :data-choice="choice"
          >
            <span v-if="arrow" class="ef-tooltip__arrow" aria-hidden="true" />
            <slot name="content">{{ content }}</slot>
          </div>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </component>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-tooltip {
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

  /* 进场从触发元素那一侧挪过来 4px；退场通常只淡出，组内交接见下方标记 */
  --ef-tooltip-shift-x: 0px;
  --ef-tooltip-shift-y: 0px;

  &[data-side="top"] {
    --ef-tooltip-shift-y: 4px;
  }

  &[data-side="bottom"] {
    --ef-tooltip-shift-y: -4px;
  }

  &[data-side="left"] {
    --ef-tooltip-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-tooltip-shift-x: -4px;
  }

  &[data-state="delayed-open"] {
    animation:
      ef-tooltip-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-tooltip-shift-in var(--ef-duration-fast) var(--ef-ease-standard);
  }

  /* 键盘聚焦、移到相邻提示时基元要它立刻出现，整个不过渡 */
  &[data-state="instant-open"] {
    animation: none;
  }

  &[data-state="closed"] {
    animation: ef-tooltip-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }

  /* 组内相邻交接：旧提示立刻让位，不播 200ms 退场 */
  &[data-state="closed"][data-ef-tooltip-instant] {
    animation: none;
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
}

/*
 * 小三角：0.5rem 方块转 45°，只露出贴边的一半。
 * 沿边方向的坐标由脚本按触发元素中心写进 --ef-tooltip-arrow-offset。
 */
.ef-tooltip__arrow {
  position: absolute;
  width: 0.5rem;
  height: 0.5rem;
  background: var(--ef-surface-raised);
  transform: rotate(45deg);
  pointer-events: none;

  @media (forced-colors: active) {
    display: none;
  }
}

.ef-tooltip[data-side="top"] .ef-tooltip__arrow {
  bottom: -0.25rem;
}

.ef-tooltip[data-side="bottom"] .ef-tooltip__arrow {
  top: -0.25rem;
}

.ef-tooltip[data-side="left"] .ef-tooltip__arrow {
  right: -0.25rem;
}

.ef-tooltip[data-side="right"] .ef-tooltip__arrow {
  left: -0.25rem;
}

/* 上下面板的三角横向移动；左右面板的三角纵向移动 */
.ef-tooltip[data-side="top"] .ef-tooltip__arrow,
.ef-tooltip[data-side="bottom"] .ef-tooltip__arrow {
  left: calc(var(--ef-tooltip-arrow-offset, 50%) - 0.25rem);
}

.ef-tooltip[data-side="left"] .ef-tooltip__arrow,
.ef-tooltip[data-side="right"] .ef-tooltip__arrow {
  top: calc(var(--ef-tooltip-arrow-offset, 50%) - 0.25rem);
}

@keyframes ef-tooltip-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-tooltip-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-tooltip-shift-in {
  from {
    translate: var(--ef-tooltip-shift-x) var(--ef-tooltip-shift-y);
  }
}
</style>
