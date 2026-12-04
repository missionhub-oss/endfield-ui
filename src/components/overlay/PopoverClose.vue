<script lang="ts">
/*
 * 包住气泡卡片里“点了就关”的按钮。
 *
 * 用法：
 *   <PopoverClose>
 *     <Button size="sm">完成</Button>
 *   </PopoverClose>
 *
 * 只包一个可交互元素：关闭请求会合并到它身上，不生成额外的包裹节点。
 * 纯文本或多根节点只有第一个能拿到关闭处理器，别这样写。
 */
</script>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  isVNode,
  nextTick,
  onMounted,
  useSlots,
  type VNode,
} from "vue";
import { PopoverClose as RekaPopoverClose } from "reka-ui";

/*
 * 参考的 children 是必填的单个 ReactElement；Vue 插槽没有节点数类型，
 * 这里至少把插槽标成必填，并在开发期检查是不是一个可交互元素。
 */
defineSlots<{
  default: () => unknown;
}>();

const slots = useSlots();

/* v-if / v-for 会包一层 Fragment，展开后仍然按里面的元素数判断。 */
function flatten(nodes: readonly VNode[]): VNode[] {
  return nodes.flatMap((node) => {
    if (!isVNode(node)) return [];
    if (node.type === Fragment && Array.isArray(node.children)) {
      return flatten(node.children.filter(isVNode));
    }
    return [node];
  });
}

if (import.meta.env.DEV) {
  onMounted(() => {
    /* 放到渲染之后调用，避免 Vue 对“插槽在渲染函数外调用”的开发警告 */
    nextTick(() => {
      const nodes = flatten(slots.default?.() ?? []).filter(
        (node) => node.type !== Comment,
      );
      const only = nodes.length === 1 ? nodes[0] : undefined;
      /* 纯文本、空插槽、多根节点都拿不到完整的关闭处理器 */
      if (only && typeof only.type !== "symbol") return;
      console.warn(
        "[endfield-ui] PopoverClose 只接受一个可交互子元素，例如 <PopoverClose><Button>完成</Button></PopoverClose>。",
      );
    });
  });
}
</script>

<template>
  <RekaPopoverClose as-child>
    <slot />
  </RekaPopoverClose>
</template>
