<script lang="ts">
/*
 * SelectSeparator 的公开属性面：参考实现允许所有原生 div 属性（style 除外）。
 * @vue-ignore 只影响运行时：这些属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { HTMLAttributes } from "vue";

interface SelectSeparatorProps
  extends /* @vue-ignore */ Omit<HTMLAttributes, "style"> {
  /** 主题和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 下拉面板里两组选项之间的分隔线。
 *
 * 用法：
 *   <SelectGroup label="已勘探">…</SelectGroup>
 *   <SelectSeparator />
 *   <SelectGroup label="未开放">…</SelectGroup>
 *
 * 分隔线不参与选项键盘顺序；额外属性、class、默认插槽都落到这条线上。
 */
defineProps<SelectSeparatorProps>();
</script>

<template>
  <div
    class="ef-select__separator"
    role="presentation"
    data-orientation="horizontal"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
.ef-select__separator {
  height: 1px;
  margin-block: 0.25rem;
  background: var(--ef-line);
}
</style>
