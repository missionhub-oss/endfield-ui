<script setup lang="ts">
/*
 * 工具栏的分隔：一条短线，方向和工具栏垂直。
 *
 * 用法：
 *   <ToolbarButton>打印</ToolbarButton>
 *   <ToolbarSeparator />
 *   <ToolbarButton>导出</ToolbarButton>
 *
 * 横排时是竖线，竖排时是横线；所在的那一条或那一组禁用时跟着变灰。
 */
import { computed } from "vue";
import { ToolbarSeparator as RekaToolbarSeparator } from "reka-ui";
import { useToolbarContext } from "./Toolbar.vue";

const toolbar = useToolbarContext();

/* Reka 的 Separator 收到的是工具栏方向；视觉上的线要和工具栏垂直 */
const lineOrientation = computed(() =>
  toolbar.orientation.value === "horizontal" ? "vertical" : "horizontal",
);
</script>

<template>
  <!-- as-child：让 role 和禁用状态由 Reka 输出，方向和线宽由这里覆盖 -->
  <RekaToolbarSeparator as-child>
    <div
      :class="[
        'ef-toolbar-separator',
        `ef-toolbar-separator--${lineOrientation}`,
      ]"
      :data-orientation="lineOrientation"
      :aria-orientation="lineOrientation"
    />
  </RekaToolbarSeparator>
</template>

<style scoped lang="scss">
.ef-toolbar-separator {
  flex-shrink: 0;
  align-self: center;
  background: var(--ef-line-strong);
}

.ef-toolbar-separator--vertical {
  width: 1px;
  height: 1rem;
  margin-inline: 0.25rem;
}

.ef-toolbar-separator--horizontal {
  width: 1rem;
  height: 1px;
  margin-block: 0.25rem;
}

/*
 * 高对比模式下这条线是底色画的，会不见：用控件的字色；
 * 所在的那一条（或那一组）禁用时跟着灰。
 */
@media (forced-colors: active) {
  .ef-toolbar-separator {
    background: ButtonText;
  }

  [data-disabled] > .ef-toolbar-separator,
  [data-disabled] .ef-toolbar-separator {
    background: GrayText;
  }
}
</style>
