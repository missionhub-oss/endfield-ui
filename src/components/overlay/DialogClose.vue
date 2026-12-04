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
import { DialogClose as RekaDialogClose } from "reka-ui";

/*
 * 参考的 children 是必填的单个 ReactElement；Vue 插槽没有节点数类型，
 * 这里至少把插槽标成必填，并在 demo/test 里固定“一个按钮”的用法。
 */
defineSlots<{
  default: () => unknown;
}>();
</script>

<template>
  <RekaDialogClose as-child>
    <slot />
  </RekaDialogClose>
</template>
