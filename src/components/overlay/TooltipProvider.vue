<script lang="ts">
/*
 * 一组相邻提示的统一延迟。
 *
 * 用法：
 *   <TooltipProvider>
 *     <Tooltip content="上一条">…</Tooltip>
 *     <Tooltip content="下一条">…</Tooltip>
 *   </TooltipProvider>
 *
 * 第一个提示出现之后，移到旁边的提示不用再等延迟；这就是工具栏该有的手感。
 * 组状态由这里自己记：旧提示给新提示让位不算整组离开，只有当前提示关闭后
 * 才开始 timeout 计时；打开中的提示被卸载时立刻回到初始延迟。
 * 交接时只给正在让位的旧提示打即时标记，新提示和普通首条都不带。
 */
export type TooltipProviderProps = {
  /** 这一组提示统一的出现延迟，毫秒，默认 300 */
  delay?: number;
  /** 一个提示消失后多久之内，旁边的提示不用再等，毫秒，默认 400 */
  timeout?: number;
};

/*
 * 组 ID 的模块级计数器。写在普通 <script> 里只求值一次；放进 <script setup>
 * 会随每个实例重置，两个 Provider 又会拿到同一个 ID。
 */
let groupSequence = 0;
</script>

<script setup lang="ts">
import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  provide,
  toRef,
  watch,
} from "vue";
import {
  TooltipProvider as RekaTooltipProvider,
  injectTooltipProviderContext,
  type TooltipContentProps,
} from "reka-ui";
import { TOOLTIP_DELAY_KEY } from "./overlay-style";

const props = withDefaults(defineProps<TooltipProviderProps>(), {
  delay: 300,
  timeout: 400,
});

/* Tooltip 不自己传 delay 时读这里的值，和 Reka 的 Provider 保持同一份 */
provide(TOOLTIP_DELAY_KEY, toRef(props, "delay"));

/*
 * 组标记只给 DOM 看：Provider 本身不产生节点，靠浮层上的标记找回自己的提示。
 * 用 content 这个公开 prop 下发，不碰 Reka 的组上下文回调。
 */
const GROUP_ATTRIBUTE = "data-ef-tooltip-group";
/*
 * 与参考的 data-instant 同名：交接时正在让位的旧提示带着它退场，
 * Tooltip 的 [data-state="closed"][data-instant] 规则据此跳过 200ms 淡出。
 */
const INSTANT_ATTRIBUTE = "data-instant";

/*
 * 组 ID 不能用 useId：它是每个 Vue app 各自计数的，两个独立 createApp /
 * mount() 都会从 v-0 开始，document 级查询会把两组串在一起。模块级计数器
 * 在同一份运行时里全局唯一，跨 app 也不会撞。
 */
const groupId = `ef-tooltip-group-${++groupSequence}`;
const groupContent = {
  [GROUP_ATTRIBUTE]: groupId,
} as unknown as TooltipContentProps;

/*
 * 组状态桥：观察本组浮层的 data-state，维护“当前提示”而不是只数打开数量。
 * 参考的 FloatingDelayGroup 用 currentIdRef 指向最后打开的那一条：即使还有
 * 别的受控提示常驻打开，当前条关闭后 timeout 到期也会恢复初始延迟。
 */
const TooltipGroupBridge = defineComponent({
  name: "EfTooltipGroupBridge",
  props: {
    timeout: { type: Number, required: true },
    groupId: { type: String, required: true },
  },
  setup(bridgeProps, { slots }) {
    const group = injectTooltipProviderContext();
    /* 最后打开的那一条；交接、超时、卸载都围绕它判断 */
    let currentPanel: Element | null = null;
    /* 上一轮仍然打开的面板：用来区分“新打开”和“本来就在” */
    let previousOpen = new Set<Element>();
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    let observer: MutationObserver | undefined;

    function setDelayed(delayed: boolean) {
      if (group.isOpenDelayed.value !== delayed) {
        group.isOpenDelayed.value = delayed;
      }
    }

    function clearReset() {
      if (resetTimer !== undefined) {
        clearTimeout(resetTimer);
        resetTimer = undefined;
      }
    }

    function isGroupPanel(node: Element) {
      return node.getAttribute(GROUP_ATTRIBUTE) === bridgeProps.groupId;
    }

    function isOpen(panel: Element) {
      return panel.getAttribute("data-state") !== "closed";
    }

    function panelsIn(node: Element) {
      const panels = Array.from(node.querySelectorAll(`[${GROUP_ATTRIBUTE}]`));
      if (isGroupPanel(node)) panels.push(node);
      return panels.filter(isGroupPanel);
    }

    function groupPanels() {
      return Array.from(document.querySelectorAll(`[${GROUP_ATTRIBUTE}]`)).filter(
        isGroupPanel,
      );
    }

    function openPanels() {
      return groupPanels().filter(isOpen);
    }

    function setInstant(panel: Element, instant: boolean) {
      if (instant) {
        if (!panel.hasAttribute(INSTANT_ATTRIBUTE)) {
          panel.setAttribute(INSTANT_ATTRIBUTE, "");
        }
      } else if (panel.hasAttribute(INSTANT_ATTRIBUTE)) {
        panel.removeAttribute(INSTANT_ATTRIBUTE);
      }
    }

    /* 超时或整组离开时把遗留标记清掉，避免下一次关闭误跳过淡出 */
    function clearInstant() {
      for (const panel of groupPanels()) setInstant(panel, false);
    }

    /* 节点被移走时属性停在最后一帧：非 closed 就是“正打开时被卸载” */
    function removedOpenPanel(record: MutationRecord) {
      if (record.type !== "childList") return false;
      return Array.from(record.removedNodes).some(
        (node) => node instanceof Element && panelsIn(node).some(isOpen),
      );
    }

    function touchesGroup(record: MutationRecord) {
      if (record.type === "attributes") {
        return record.target instanceof Element && isGroupPanel(record.target);
      }
      const nodes = [...record.addedNodes, ...record.removedNodes];
      return nodes.some(
        (node) => node instanceof Element && panelsIn(node).length > 0,
      );
    }

    function startReset() {
      if (resetTimer !== undefined) return; // 已经有一轮计时，不重复起
      resetTimer = setTimeout(() => {
        resetTimer = undefined;
        /*
         * 参考在 timeout 到期时无条件 unset：哪怕还有别的受控提示开着，
         * 也恢复初始延迟。这里照做，只保留当前条仍打开的例外。
         */
        if (currentPanel && isOpen(currentPanel) && currentPanel.isConnected) {
          setDelayed(false);
          return;
        }
        currentPanel = null;
        clearInstant();
        setDelayed(true);
      }, bridgeProps.timeout);
    }

    function sync(removedOpen: boolean) {
      /*
       * 打开中的提示被卸载：没有 close 事件，参考会立刻回到初始延迟，
       * 不能等 timeout，也不能让旧节点继续占着 currentPanel。
       */
      if (removedOpen) {
        currentPanel = null;
        previousOpen = new Set();
        clearReset();
        clearInstant();
        setDelayed(true);
        return;
      }

      const open = openPanels();
      /* 这一轮里新出现的：上一轮还不存在，才算是“打开”事件 */
      const openedNow = open.filter((panel) => !previousOpen.has(panel));
      previousOpen = new Set(open);

      if (openedNow.length > 0) {
        const next = openedNow[openedNow.length - 1]!;
        /*
         * 交接：只给已经关闭、正在让位的旧提示打即时标记。它可能已经被
         * Reka 关掉、正处在退场节点里，所以按引用直接标。仍开着的受控提示
         * 不能带这个标记，新提示和首次普通打开也不带。
         */
        if (currentPanel && currentPanel !== next && !isOpen(currentPanel)) {
          setInstant(currentPanel, true);
        }
        setInstant(next, false);
        currentPanel = next;
        clearReset();
        setDelayed(false);
        return;
      }

      /*
       * 当前提示还开着：整组保持即时。已经变成 closed 的当前条要在这里
       * 让位，后面的 400ms 计时才有起点；节点在退场期间仍留在 DOM 里。
       */
      if (currentPanel && isOpen(currentPanel)) {
        clearReset();
        setDelayed(false);
        return;
      }
      currentPanel = null;

      /* 当前提示已经关闭（可能还有别的常驻受控提示）：只起一轮 timeout */
      if (open.length === 0) return;
      startReset();
    }

    function onMutations(records: MutationRecord[]) {
      let relevant = false;
      let removedOpen = false;
      for (const record of records) {
        if (!touchesGroup(record)) continue;
        relevant = true;
        if (removedOpenPanel(record)) removedOpen = true;
      }
      if (relevant) sync(removedOpen);
    }

    /*
     * Reka 自己的 skip-delay 会在任一提示关闭时起计时；只有当前提示仍开着时
     * 才按住它。当前提示已经关闭、别的常驻提示还开着时，要让 400ms 后的
     * 重置生效，不能永久停在即时。
     */
    watch(
      () => group.isOpenDelayed.value,
      (delayed) => {
        if (!delayed) return;
        if (currentPanel && isOpen(currentPanel) && currentPanel.isConnected) {
          setDelayed(false);
        }
      },
      { flush: "sync" },
    );

    onMounted(() => {
      if (typeof MutationObserver === "undefined") return;
      observer = new MutationObserver(onMutations);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-state"],
      });
      sync(false); // 挂载前就 open/defaultOpen 的提示在这里入组
    });

    onBeforeUnmount(() => {
      observer?.disconnect();
      clearReset();
    });

    return () => slots.default?.();
  },
});
</script>

<template>
  <RekaTooltipProvider
    :delay-duration="delay"
    :skip-delay-duration="timeout"
    :content="groupContent"
  >
    <!-- 只接管组状态，不产生 DOM -->
    <TooltipGroupBridge :timeout="timeout" :group-id="groupId">
      <slot />
    </TooltipGroupBridge>
  </RekaTooltipProvider>
</template>
