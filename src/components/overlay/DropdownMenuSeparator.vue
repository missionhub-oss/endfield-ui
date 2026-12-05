<script lang="ts">
/*
 * 菜单里的分隔线。危险项前放一条，和普通操作隔开。
 *
 * 用法：
 *   <DropdownMenuSeparator />
 *   <DropdownMenuSeparator data-testid="above-danger" />
 *   <DropdownMenuSeparator>或</DropdownMenuSeparator>
 *
 * 方向固定为 horizontal：Reka 只输出 role/aria-orientation，参考的 Base UI
 * Separator 还会输出 data-orientation，模板里补上同一约定。
 * 参考的 Separator 允许所有原生 div 属性（style 除外），也会把 children 渲染进根节点；
 * 这里的类型面照抄同一份，属性继续经 $attrs 落到根节点，默认插槽放进线里。
 */
import type { HTMLAttributes } from "vue";

/*
 * 和 SelectSeparator / PanelBody 同一写法：原生属性只进类型、不进运行时 props。
 * 没有自有运行时字段，所以 @vue-ignore 丢掉运行时声明不会丢任何取值；
 * 属性继续作为 attrs 落到根节点。
 */
interface DropdownMenuSeparatorProps
  extends /* @vue-ignore */ Omit<HTMLAttributes, "style"> {
  /** 主题和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
import { DropdownMenuSeparator as RekaDropdownMenuSeparator } from "reka-ui";

defineOptions({ inheritAttrs: false });

/* 只借类型；运行时没有要注册的 prop */
defineProps<DropdownMenuSeparatorProps>();
</script>

<template>
  <RekaDropdownMenuSeparator
    v-bind="$attrs"
    class="ef-menu-separator"
    data-orientation="horizontal"
  >
    <slot />
  </RekaDropdownMenuSeparator>
</template>

<style scoped lang="scss">
/*
 * 默认值用 :global(:where(...)) 落地，特异性为 0：使用方传一个 .my-2 / .bg-danger
 * 就能改间距和颜色，和参考 cn() 合并单个 class 的效果一致。
 */
:global(:where(.ef-menu-separator)) {
  height: 1px;
  margin-block: 0.25rem;
  background: var(--ef-line);
}

@media (forced-colors: active) {
  :global(:where(.ef-menu-separator)) {
    background: CanvasText;
  }
}
</style>
