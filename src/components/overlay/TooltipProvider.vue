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
 */
export type TooltipProviderProps = {
  /** 这一组提示统一的出现延迟，毫秒，默认 300 */
  delay?: number;
  /** 一个提示消失后多久之内，旁边的提示不用再等，毫秒，默认 400 */
  timeout?: number;
};
</script>

<script setup lang="ts">
import { provide, toRef } from "vue";
import { TooltipProvider as RekaTooltipProvider } from "reka-ui";
import { TOOLTIP_DELAY_KEY } from "./overlay-style";

const props = withDefaults(defineProps<TooltipProviderProps>(), {
  delay: 300,
  timeout: 400,
});

/* Tooltip 不自己传 delay 时读这里的值，和 Reka 的 Provider 保持同一份 */
provide(TOOLTIP_DELAY_KEY, toRef(props, "delay"));
</script>

<template>
  <RekaTooltipProvider :delay-duration="delay" :skip-delay-duration="timeout">
    <slot />
  </RekaTooltipProvider>
</template>
