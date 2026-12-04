<script lang="ts">
/*
 * 包住行动区里“点了就关”的按钮。弹窗和抽屉里都能用。
 *
 * 用法：
 *   <DialogClose>
 *     <Button variant="light">取消</Button>
 *   </DialogClose>
 */
</script>

<script setup lang="ts">
import { DialogClose as RekaDialogClose } from "reka-ui";
</script>

<template>
  <RekaDialogClose as-child>
    <slot />
  </RekaDialogClose>
</template>
