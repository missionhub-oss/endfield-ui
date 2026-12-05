<script lang="ts">
/*
 * 包住行动区里“点了就关”的按钮。弹窗、抽屉和 AnimatedDialog 里都能用。
 *
 * 用法：
 *   <DialogClose>
 *     <Button variant="light">取消</Button>
 *   </DialogClose>
 *
 * 只包一个可点击元素：关闭请求会合并到它身上，不生成额外的包裹节点。
 * 保存、提交这类主行动不要包 DialogClose，先执行自己的逻辑再关。
 */
</script>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  computed,
  isVNode,
  nextTick,
  useAttrs,
  useSlots,
  type VNode,
} from "vue";
import { DialogClose as RekaDialogClose, injectDialogRootContext } from "reka-ui";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

/*
 * 参考的 children 是必填的单个 ReactElement；Vue 插槽没有节点数类型，
 * 这里至少把插槽标成必填，并在开发期检查是不是一个可点击元素。
 */
defineSlots<{
  default: () => unknown;
}>();

/* 两个分支各有真的根元素，attrs 手动落到对应的那一个上 */
defineOptions({ inheritAttrs: false });

/*
 * 原生自定义元素里，as-child 只会把关闭处理器合并到运行时后填的 <slot> 出口上，
 * 真正的按钮拿不到。Reka 的 DialogRoot 上下文已经通过 web-host 的 provide 链
 * 传到这一层，所以 CE 下直接读上下文，用一层不参与布局的壳接冒泡上来的点击。
 * 不在弹窗里时兜底拿到 null，不再挂载即抛错。
 */
const isCustomElement = useIsCustomElement();
const rootContext = isCustomElement ? injectDialogRootContext(null) : null;
const attrs = useAttrs();

/*
 * 原生元素上的 slot="footer" 是给宿主用的分组标记，已经被 CE 解析过。
 * 复制到内层 span 会让它又变成一次插槽出口标记，footer 布局跟着错位。
 */
const innerAttrs = computed(() => {
  const { slot: _slot, ...rest } = attrs;
  return rest;
});

function requestClose() {
  rootContext?.onOpenChange(false);
}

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

if (import.meta.env.DEV && !isCustomElement) {
  /* 放到渲染之后调用，避免 Vue 对“插槽在渲染函数外调用”的开发警告 */
  nextTick(() => {
    const nodes = flatten(slots.default?.() ?? []).filter(
      (node) => node.type !== Comment,
    );
    const only = nodes.length === 1 ? nodes[0] : undefined;
    if (only && typeof only.type !== "symbol") return;
    console.warn(
      "[endfield-ui] DialogClose 只接受一个可点击子元素，例如 <DialogClose><Button>取消</Button></DialogClose>。",
    );
  });
}
</script>

<template>
  <span
    v-if="isCustomElement"
    v-bind="innerAttrs"
    class="ef-dialog-close"
    @click="requestClose"
  >
    <slot />
  </span>
  <RekaDialogClose v-else v-bind="attrs" as-child>
    <slot />
  </RekaDialogClose>
</template>

<style scoped>
/* display: contents 不生成盒模型：子按钮仍直接参与 footer 的 flex 布局 */
.ef-dialog-close {
  display: contents;
}
</style>
