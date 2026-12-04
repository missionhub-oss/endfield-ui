<script lang="ts">
/*
 * Kbd 的公开类型。
 */
export type KbdSize = "sm" | "md";
</script>

<script setup lang="ts">
/*
 * 键位提示：一颗小键帽，贴在对应的控件旁。
 *
 * 用法：
 *   <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
 *   <Kbd size="md">Enter</Kbd>
 *
 * 只用于真的支持键盘快捷键的地方；触屏界面和普通网页不要伪造键帽。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<{ size?: KbdSize }>(), {
  size: "sm",
});

const classes = computed(() => ["ef-kbd", `ef-kbd--${props.size}`]);
</script>

<template>
  <kbd :class="classes"><slot /></kbd>
</template>

<style scoped lang="scss">
/*
 * 默认样式放在 :where 里（零特异性）：使用方要用 class 改高度、字号或底色时，
 * 自己的类总能盖过来，不用提高选择器权重。
 */
:where(.ef-kbd) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font-family: var(--ef-font-tech);
  font-weight: 500;
  font-feature-settings: "tnum" 1;
  line-height: 1;
  white-space: nowrap;
}

:where(.ef-kbd--sm) { height: 1.25rem; min-width: 1.25rem; padding-inline: 0.25rem; font-size: var(--ef-text-xs); }
:where(.ef-kbd--md) { height: 1.5rem; min-width: 1.5rem; padding-inline: 0.375rem; font-size: var(--ef-text-sm); }
</style>
