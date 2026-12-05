<script lang="ts">
import type { Component, HTMLAttributes } from "vue";

export type AlertTone = "info" | "success" | "warning" | "danger";

/*
 * 组件自己的 props。
 * 原生 HTML 的布尔属性只能表达“有/无”，写 open="false" 时拿到的是字符串，
 * 所以布尔项同时接受字符串形式，再由脚本归一化。
 */
type AlertOwnProps = {
  /** 色调：info 方框、success 圆、warning 三角、danger 菱形。 */
  tone?: AlertTone;
  /** 加粗的一行标题，可省。 */
  title?: string;
  /** 关闭图标的可访问名称。 */
  closeLabel?: string;
  /** 置为 false 时先收起、淡出，再卸载。默认 true；原生写 open="false" 也认。 */
  open?: boolean | "" | "true" | "false";
  /** 显式显示关闭钮；监听 @close 也会显示。原生写 closable="false" 关掉。 */
  closable?: boolean | "" | "true" | "false";
  /** 替换默认图标；传 null 去掉。自定义图标按它自己的尺寸显示。 */
  icon?: Component | null;
};

/*
 * 根节点是普通 div：id、role、aria-*、data-*、style、事件都在属性面内。
 * 下面 extends 里的忽略标记只影响运行时：这些原生属性不注册成 props，
 * 继续作为 attrs 落到根节点。
 * 公开别名 AlertProps 由 src/types/props.ts 从 $props 生成，不在这里导出。
 */
interface AlertProps
  extends AlertOwnProps,
    /* @vue-ignore */ HTMLAttributes {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 页面内的一条常驻消息。需要用户处理的重要信息用它，不用会消失的轻提示。
 *
 * 用法：
 *   <Alert tone="warning">补给余量不足三天，请尽快申请。</Alert>
 *   <Alert tone="danger" title="有 2 项没有填对">
 *     <template #action><Button :show-end-icon="false">查看</Button></template>
 *     代号不能为空。
 *   </Alert>
 *   <Alert @close="open = false">新的勘探路线建议已开放征集。</Alert>
 *
 * tone 只点在左缘色条和图标上，底色保持中性。传了 @close（或显式 closable）就出现关闭钮；
 * 关闭只是事件，显示与否由使用方决定：把 :open 交给提示条就会先收起再卸载。
 * 模板 ref 拿到的是组件实例，根 DOM 在它的 .root 上（参考的 ref 直接是 div）。
 *
 * 原生入口的布尔参数也能写属性：open="false"、closable="false" 都按关闭处理。
 * 自定义元素会一直留在 DOM 里，收起时组件给宿主补一个负的行间距，后续内容才补得严丝合缝。
 */
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  watch,
} from "vue";
import { Close } from "../../icons/Close";
import { StatusDanger } from "../../icons/StatusDanger";
import { StatusInfo } from "../../icons/StatusInfo";
import { StatusSuccess } from "../../icons/StatusSuccess";
import { StatusWarning } from "../../icons/StatusWarning";

defineOptions({ inheritAttrs: false });

/*
 * closable 的默认值必须是 false：Boolean/String 混合类型在“完全没传”时会被
 * 运行时归一成 false，有默认值才分得出“没传”和“传了 false”。
 * open 必须有默认值 true：没传时若归一成 false，提示条默认就不显示了。
 * tone / closeLabel 的缺省值放到 computed 里，避免自定义元素把默认值反射成宿主属性。
 */
const props = withDefaults(defineProps<AlertProps>(), {
  open: true,
  closable: false,
});

const emit = defineEmits<{
  /** 点了关闭钮；是否真的收起由使用方决定。 */
  close: [];
  /** 收完、已经卸载之后。 */
  exited: [];
}>();

const attrs = useAttrs();

/*
 * isCE / ce 是 Vue 自定义元素的内部标记，类型没公开。
 * 原生入口里 ce 就是 <ef-alert> 宿主，收起时要给它补行间距。
 */
const instance = getCurrentInstance() as unknown as {
  isCE?: boolean;
  ce?: HTMLElement;
  vnode: { props?: Record<string, unknown> | null };
} | null;
const isCustomElement = Boolean(instance?.isCE);
const host = isCustomElement ? (instance?.ce ?? null) : null;

/* 默认值在渲染时补，不写进 prop 默认值：自定义元素会把默认值反射成宿主属性 */
const tone = computed(() => props.tone ?? "info");
const closeName = computed(() => props.closeLabel ?? "关闭");

/*
 * open 缺省视为打开：传了 false 或原生写 open="false" 才算关。
 * 默认值必须保留 true：Boolean/String 混合类型在缺少默认值时会被归一成 false。
 * 自定义元素因此会在宿主上反射出 open=""，对使用方可见但不改变行为。
 */
const isOpen = computed(() => props.open !== false && props.open !== "false");
const isClosable = computed(
  () =>
    props.closable === true ||
    props.closable === "" ||
    props.closable === "true",
);

/* 监听器在 emits 里声明，仍然留在 vnode.props 上；用 ref 记下来，更新时重算 */
function closeListenerPresent(): boolean {
  const raw = instance?.vnode?.props;
  if (!raw) return false;
  return Boolean(
    raw.onClose || raw.onCloseOnce || raw["on-close"] || raw["on-close-once"],
  );
}
const hasCloseListener = ref(closeListenerPresent());
const showClose = computed(() => isClosable.value || hasCloseListener.value);

/* class 单独合；其余属性（id、data-*、role…）落到根上 */
const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

/* 四种色调用四种不同外形的图标：方框、圆、三角、菱形 */
const toneIcon: Record<AlertTone, Component> = {
  info: StatusInfo,
  success: StatusSuccess,
  warning: StatusWarning,
  danger: StatusDanger,
};

const graphic = computed<Component | null>(() =>
  props.icon === undefined ? toneIcon[tone.value] : props.icon,
);
/* 参考只给默认图标固定 20；自定义图标原样渲染，按它自己的尺寸来 */
const graphicSize = computed(() => (props.icon === undefined ? 20 : undefined));
const role = computed(() =>
  tone.value === "danger" || tone.value === "warning" ? "alert" : "status",
);

/* --- 原生插槽里没有内容时收掉容器 ------------------------------------ */

const iconBox = ref<HTMLElement | null>(null);
const titleBox = ref<HTMLElement | null>(null);
const contentBox = ref<HTMLElement | null>(null);
const actionBox = ref<HTMLElement | null>(null);

/*
 * Vue 入口用 :empty 就够；自定义元素把插槽编译成 <slot>，格式化 HTML 的换行
 * 会留下空白文本，:empty 永远不成立。这里逐个子节点看：空白文本、未注入的
 * <slot>、没有内容的空元素都不算内容。
 */
const REPLACED = new Set([
  "IMG", "PICTURE", "CANVAS", "VIDEO", "AUDIO", "IFRAME",
  "INPUT", "SELECT", "TEXTAREA", "HR", "BR",
]);

function holdsContent(node: Node): boolean {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      if ((child.textContent ?? "").trim() !== "") return true;
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const element = child as Element;
    const tag = element.tagName.toUpperCase();
    if (tag === "SLOT" || tag === "SCRIPT" || tag === "STYLE" || tag === "TEMPLATE") {
      continue;
    }
    if (element.namespaceURI === "http://www.w3.org/2000/svg") return true;
    if (REPLACED.has(tag)) return true;
    if (holdsContent(element)) return true;
  }
  return false;
}

const blank = ref({ icon: false, title: false, content: false, action: false });
let slotObserver: MutationObserver | null = null;

function measureSlots() {
  if (!isCustomElement) return;
  if (!titleBox.value && !contentBox.value) return; // 正在收起：容器已经不在了
  const next = {
    icon: !(iconBox.value && holdsContent(iconBox.value)),
    title: !(titleBox.value && holdsContent(titleBox.value)),
    content: !(contentBox.value && holdsContent(contentBox.value)),
    action: !(actionBox.value && holdsContent(actionBox.value)),
  };
  if (
    next.icon === blank.value.icon &&
    next.title === blank.value.title &&
    next.content === blank.value.content &&
    next.action === blank.value.action
  ) {
    return;
  }
  blank.value = next;
}

/* 插槽内容可能在挂载后晚一步注入，也可能被使用方整体替换：观察四个出口 */
function watchSlots() {
  if (!isCustomElement) return;
  measureSlots();
  if (typeof MutationObserver === "undefined") return;

  slotObserver?.disconnect();
  slotObserver = new MutationObserver(() => measureSlots());
  for (const box of [iconBox, titleBox, contentBox, actionBox]) {
    if (box.value) {
      slotObserver.observe(box.value, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  }
}

/* --- 收起：量一次自己的高度，再收到“它不在了”的样子 ---------------- */

const mounted = ref(isOpen.value);
const leaving = ref(false);
const root = ref<HTMLElement | null>(null);
let cancelWait: (() => void) | undefined;
let undoLeave: (() => void) | undefined;
let undoHost: (() => void) | undefined;

const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity; // 循环动画等不到头，不等

/** 等这些元素上正在跑的、有尽头的过渡与动画走完；没有就当场调。 */
function afterMotion(nodes: (Element | null)[], done: () => void): () => void {
  let live = true;
  const finish = () => {
    if (live) done();
  };
  const running = nodes.flatMap((node) =>
    typeof node?.getAnimations === "function"
      ? node.getAnimations().filter(ends)
      : [],
  );
  if (running.length === 0) {
    finish();
  } else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(
      finish,
    );
  }
  return () => {
    live = false;
  };
}

/** 父容器纵向排时，元素之间那条行间距：收起后要把这一条也让出来。 */
function stackedGap(node: HTMLElement | null): number {
  const parent = node?.parentElement;
  if (!parent) return 0;
  const layout = getComputedStyle(parent);
  const stacked =
    layout.display.includes("grid") ||
    (layout.display.includes("flex") && layout.flexDirection.startsWith("column"));
  if (!stacked) return 0;
  /* rowGap 是长属性；老引擎只给 gap（单值或“行 列”）时取第一个值，方向语义一致 */
  const raw = layout.rowGap || layout.gap;
  return Number.parseFloat(raw) || 0;
}

/**
 * 高度、上下内边距、边线、外边距一起过渡到“它不在了”的样子。
 * 父容器是纵向排的时候，它一走还少一个行间距：
 * Vue 入口把负边距补在根节点上；自定义元素里父级的子项是宿主，
 * 负边距要补在宿主上，否则空壳会永久留一条行距。
 * 返回的函数把摆上去的样式撤掉。
 */
function collapseOut(node: HTMLElement): () => void {
  const before = node.style.cssText;
  const gap = isCustomElement ? 0 : stackedGap(node);

  node.style.height = `${node.getBoundingClientRect().height}px`;
  node.getBoundingClientRect(); // 先把起点落下去，下面这几样才是“变过去”的
  node.style.height = "0px";
  node.style.minHeight = "0px";
  node.style.paddingBlock = "0px";
  node.style.borderBlockWidth = "0px";
  node.style.marginTop = "0px";
  node.style.marginBottom = `${-gap}px`;
  node.style.opacity = "0";

  return () => {
    node.style.cssText = before;
  };
}

/**
 * 自定义元素的宿主不会随根节点卸载：给宿主补上负的行间距，后续内容
 * 才和“元素被移除”时一样齐。动画只在收起时加，初次就是关的直接落位。
 */
function compensateHost(animate: boolean): (() => void) | undefined {
  if (!host) return undefined;
  const gap = stackedGap(host);
  if (gap === 0) return undefined;

  const previous = {
    marginTop: host.style.marginTop,
    marginBottom: host.style.marginBottom,
    transition: host.style.transition,
  };
  host.style.marginTop = "0px";
  host.style.marginBottom = `${-gap}px`;
  host.style.transition = animate
    ? "margin var(--ef-duration-fast) var(--ef-ease-standard)"
    : "";

  return () => {
    host.style.marginTop = previous.marginTop;
    host.style.marginBottom = previous.marginBottom;
    host.style.transition = previous.transition;
  };
}

function resetLeave() {
  cancelWait?.();
  cancelWait = undefined;
  undoLeave?.();
  undoLeave = undefined;
  /* 重新出现时把宿主行距也还回去 */
  undoHost?.();
  undoHost = undefined;
  leaving.value = false;
}

watch(
  isOpen,
  async (open) => {
    if (open) {
      resetLeave();
      mounted.value = true;
      return;
    }
    if (!mounted.value) {
      /* 一开始就是关的：宿主还占着位置，直接把行距让出来 */
      undoHost?.();
      undoHost = compensateHost(false);
      return;
    }

    leaving.value = true;
    await nextTick();
    if (!leaving.value) return; // 等这一拍的时候又打开了

    const node = root.value;
    if (!node) {
      mounted.value = false;
      leaving.value = false;
      emit("exited");
      return;
    }

    undoLeave = collapseOut(node);
    undoHost = compensateHost(true);
    cancelWait = afterMotion([node, host], () => {
      cancelWait = undefined;
      /* 根节点马上移除，只撤它自己的样式；宿主的负边距留到重新打开 */
      undoLeave?.();
      undoLeave = undefined;
      leaving.value = false;
      mounted.value = false;
      emit("exited");
    });
  },
  { immediate: true },
);

onBeforeUpdate(() => {
  hasCloseListener.value = closeListenerPresent();
});

onMounted(() => {
  /* 一开始就是关的：挂载前还读不到父级行距，接上 DOM 后补一次 */
  if (!mounted.value) {
    undoHost?.();
    undoHost = compensateHost(false);
  }
  void nextTick(watchSlots);
});

onUpdated(() => {
  hasCloseListener.value = closeListenerPresent();
  void nextTick(watchSlots);
});

onBeforeUnmount(() => {
  cancelWait?.();
  undoLeave?.();
  undoHost?.();
  slotObserver?.disconnect();
});

/* Vue 的模板 ref 拿到的是组件实例，把根节点单独露出来 */
defineExpose({ root });
</script>

<template>
  <div
    v-if="mounted"
    ref="root"
    :role="role"
    v-bind="rootAttrs"
    :data-tone="tone"
    :inert="leaving || undefined"
    :class="[
      'ef-alert',
      `ef-alert--${tone}`,
      { 'is-leaving': leaving },
      $attrs.class,
    ]"
  >
    <span
      ref="iconBox"
      aria-hidden="true"
      class="ef-alert__icon"
      :class="{ 'is-blank': blank.icon }"
    >
      <slot name="icon">
        <component :is="graphic" v-if="graphic" :size="graphicSize" />
      </slot>
    </span>

    <div class="ef-alert__body">
      <p
        ref="titleBox"
        class="ef-alert__title"
        :class="{ 'is-blank': blank.title }"
      >
        <slot name="title"><template v-if="title !== undefined">{{ title }}</template></slot>
      </p>
      <div
        ref="contentBox"
        class="ef-alert__content"
        :class="{ 'is-blank': blank.content }"
      >
        <slot />
      </div>
    </div>

    <div
      ref="actionBox"
      class="ef-alert__action"
      :class="{ 'is-blank': blank.action }"
    >
      <slot name="action" />
    </div>

    <button
      v-if="showClose"
      type="button"
      :aria-label="closeName"
      class="ef-alert__close"
      @click="emit('close')"
    >
      <Close :size="16" />
    </button>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-alert {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border-left: 4px solid var(--ef-line);
  background: var(--ef-surface-raised);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink);
}

/* 色调只点在左缘色条和图标上 */
.ef-alert--info { border-left-color: var(--ef-info); }
.ef-alert--success { border-left-color: var(--ef-success); }
.ef-alert--warning { border-left-color: var(--ef-warning); }
.ef-alert--danger { border-left-color: var(--ef-danger); }

.ef-alert__icon {
  flex-shrink: 0;
}

/* 没有图标（icon=null 且没有插槽）时整个占位一起让开 */
.ef-alert__icon:empty { display: none; }

/* 原生插槽测出来是空的：空白文本、空元素都不算内容 */
.ef-alert__icon.is-blank,
.ef-alert__title.is-blank,
.ef-alert__content.is-blank,
.ef-alert__action.is-blank { display: none; }

.ef-alert--info .ef-alert__icon { color: var(--ef-info); }
.ef-alert--success .ef-alert__icon { color: var(--ef-success); }
.ef-alert--warning .ef-alert__icon { color: var(--ef-warning); }
.ef-alert--danger .ef-alert__icon { color: var(--ef-danger); }

.ef-alert__body {
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}

.ef-alert__title { font-weight: 500; }
/* 标题、内容、行动都可能没有：空的时候让开，行距不留下 */
.ef-alert__title:empty,
.ef-alert__content:empty,
.ef-alert__action:empty { display: none; }
.ef-alert__title:not(:empty):not(.is-blank) + .ef-alert__content {
  margin-top: 0.125rem;
  color: var(--ef-ink-secondary);
}

.ef-alert__action { flex-shrink: 0; }

/* 关闭钮：上下各负 6px、右侧负 4px，图标和第一行文字对齐 */
.ef-alert__close {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  margin-block: -0.375rem;
  margin-right: -0.25rem;
  color: var(--ef-ink-secondary);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}

/* 参考的 hover 只落在支持悬停的设备上：触屏点一下不该留下底色 */
@media (hover: hover) {
  .ef-alert__close:hover {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
    color: var(--ef-ink);
  }
}

.ef-alert__close:active {
  background: color-mix(in srgb, var(--ef-ink) 10%, transparent);
}

/* 正在收起：点不到、裁掉滑出来的那一截，高度和边距自己走 */
.ef-alert.is-leaving {
  pointer-events: none;
  overflow: hidden;
  transition:
    height var(--ef-duration-fast) var(--ef-ease-standard),
    padding var(--ef-duration-fast) var(--ef-ease-standard),
    margin var(--ef-duration-fast) var(--ef-ease-standard),
    border-width var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
</style>
