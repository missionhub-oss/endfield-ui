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
 * 组状态由这里自己记：旧提示给新提示让位不算整组离开，只有最后一个提示
 * 关闭后才开始 timeout 计时；打开中的提示被卸载时立刻回到初始延迟。
 * 组内还有提示开着时，浮层带即时标记，交接关闭的旧提示不退场淡出。
 */
export type TooltipProviderProps = {
  /** 这一组提示统一的出现延迟，毫秒，默认 300 */
  delay?: number;
  /** 一个提示消失后多久之内，旁边的提示不用再等，毫秒，默认 400 */
  timeout?: number;
};
</script>

<script setup lang="ts">
import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  provide,
  toRef,
  useId,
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
 * 组内有提示开着时给浮层打上即时标记；交接关闭的旧提示带着它退场，
 * Tooltip 的 [data-state="closed"] 规则据此跳过 200ms 淡出。
 */
const INSTANT_ATTRIBUTE = "data-ef-tooltip-instant";
const groupId = useId();
const groupContent = {
  [GROUP_ATTRIBUTE]: groupId,
} as unknown as TooltipContentProps;

/*
 * Reka 的 skip-delay 在任何一条提示关闭时都开始重置计时，停留超过 timeout
 * 再移到下一条就会重新等延迟。这里只观察本组浮层的 data-state，不替换
 * Reka 的 onOpen/onClose：有提示打开就保持即时，最后一条正常关闭后才计时；
 * 打开中被卸载时没有 close 事件，由节点移除直接恢复延迟。
 */
const TooltipGroupBridge = defineComponent({
  name: "EfTooltipGroupBridge",
  props: {
    timeout: { type: Number, required: true },
    groupId: { type: String, required: true },
  },
  setup(bridgeProps, { slots }) {
    const group = injectTooltipProviderContext();
    let openCount = 0;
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

    function markInstant(instant: boolean) {
      for (const panel of groupPanels()) {
        if (instant) {
          if (!panel.hasAttribute(INSTANT_ATTRIBUTE)) {
            panel.setAttribute(INSTANT_ATTRIBUTE, "");
          }
        } else if (panel.hasAttribute(INSTANT_ATTRIBUTE)) {
          panel.removeAttribute(INSTANT_ATTRIBUTE);
        }
      }
    }

    function openPanels() {
      return groupPanels().filter(isOpen);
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

    function sync(removedOpen: boolean) {
      const next = openPanels().length;
      if (next > 0) {
        clearReset(); // 还有提示在，整组保持即时
        openCount = next;
        setDelayed(false);
        markInstant(true); // 含刚关闭的邻居：交接退场不再淡出
        return;
      }
      if (openCount === 0 && !removedOpen) return; // 退场节点移除，不是组状态变化
      openCount = 0;
      clearReset();
      markInstant(false); // 组里没有开着的了：正常退场重新允许淡出
      if (removedOpen) {
        setDelayed(true); // 打开中被卸载：没有 close 事件，立刻回到延迟
        return;
      }
      resetTimer = setTimeout(() => {
        resetTimer = undefined;
        // 计时期间又打开了：保持即时，交给观察器更新组状态
        if (openPanels().length === 0) setDelayed(true);
      }, bridgeProps.timeout);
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

    /* Reka 自己的计时器可能在邻居还开着时把组翻回延迟，看到就按住 */
    watch(
      () => group.isOpenDelayed.value,
      (delayed) => {
        if (delayed && openCount > 0) setDelayed(false);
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
