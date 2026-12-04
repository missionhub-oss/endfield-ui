<script lang="ts">
import type { LiHTMLAttributes } from "vue";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type SideRailGroupOwnProps = {
  /** 这一组的小标题。收起时换成一条短线，名称仍然读得到。 */
  label: string;
};

/*
 * 公开类型：分组根节点就是一个 <li>，id、data-*、aria-*、事件等原生属性都能传。
 */
export type SideRailGroupProps = SideRailGroupOwnProps &
  LiHTMLAttributes;
</script>

<script setup lang="ts">
/*
 * 把几个栏目归成一组。栏目多的时候用。
 *
 * 用法：
 *   <SideRailGroup label="作业">
 *     <SideRailItem href="/dispatch">调度</SideRailItem>
 *     <SideRailItem href="/depot">仓库</SideRailItem>
 *   </SideRailGroup>
 *
 * 它只是分组，不能展开收起；能展开收起的是 SideRailSub。
 */
import { computed, inject } from "vue";
import { sideRailKey } from "./context";

defineProps<SideRailGroupOwnProps>();

const rail = inject(sideRailKey, null);
const collapsed = computed(() => rail?.collapsed.value ?? false);
</script>

<template>
  <li class="ef-side-rail-group">
    <!-- 收起时没有地方放小标题：换成一条短线；第一组前面不画 -->
    <div
      v-if="collapsed"
      class="ef-side-rail-group__rule"
      aria-hidden="true"
    />
    <div v-else class="ef-side-rail-group__label" aria-hidden="true">
      {{ `// ${label}` }}
    </div>

    <ul :aria-label="label">
      <slot />
    </ul>
  </li>
</template>

<style scoped lang="scss">
/* 组与组之间留一档；第一组贴着上面的导航项 */
.ef-side-rail-group:not(:first-child) {
  margin-top: 0.5rem;
}

.ef-side-rail-group__rule {
  width: 1.5rem;
  height: 1px;
  margin: 0 auto 0.5rem;
  background: var(--ef-line-strong);
}

.ef-side-rail-group:first-child .ef-side-rail-group__rule {
  display: none;
}

.ef-side-rail-group__label {
  padding: 0.5rem 1.25rem 0.25rem;
  overflow: hidden;
  color: var(--ef-ink-tertiary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  /* 参考的 text-xs 是 12px/1.25，比全局 1.5 紧一档；数字等宽对齐 tnum。 */
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (forced-colors: active) {
  .ef-side-rail-group__rule {
    background: CanvasText;
  }
}
</style>
