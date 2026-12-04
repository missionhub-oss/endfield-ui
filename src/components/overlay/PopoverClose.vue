<script lang="ts">
/*
 * 包住气泡卡片里“点了就关”的按钮。
 *
 * 用法：
 *   <PopoverClose>
 *     <Button size="sm">完成</Button>
 *   </PopoverClose>
 */
</script>

<script setup lang="ts">
import { PopoverClose as RekaPopoverClose } from "reka-ui";
</script>

<template>
  <RekaPopoverClose as-child>
    <slot />
  </RekaPopoverClose>
</template>
