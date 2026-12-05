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
  onUpdated,
  useSlots,
  type VNode,
} from "vue";
import { PopoverClose as RekaPopoverClose } from "reka-ui";

/*
 * 参考的 children 是必填的单个 ReactElement；Vue 插槽没有节点数类型，
 * 这里把插槽标成必填，并在运行期检查是不是一个可交互元素。
 * 生产环境同样检查一次：写错时至少给出一条明确的告警，而不是静默只让第一个节点生效。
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

/* 只报一次，别在每次重渲染时刷屏 */
let warned = false;

function checkSingleChild() {
  if (warned) return;
  const nodes = flatten(slots.default?.() ?? []).filter(
    (node) => node.type !== Comment,
  );
  const only = nodes.length === 1 ? nodes[0] : undefined;
  /* 纯文本、空插槽、多根节点都拿不到完整的关闭处理器 */
  if (only && typeof only.type !== "symbol") return;
  warned = true;
  console.warn(
    "[endfield-ui] PopoverClose 只接受一个可交互子元素，例如 <PopoverClose><Button>完成</Button></PopoverClose>。",
  );
}

onMounted(() => {
  /* 放到渲染之后调用，避免 Vue 对“插槽在渲染函数外调用”的开发警告 */
  nextTick(checkSingleChild);
});

/*
 * 原生自定义元素的插槽可能晚于首次渲染到达；内容变了再查一次，
 * 但结果已经报过就不再重复。
 */
onUpdated(checkSingleChild);
</script>

<template>
  <RekaPopoverClose as-child>
    <slot />
  </RekaPopoverClose>
</template>
