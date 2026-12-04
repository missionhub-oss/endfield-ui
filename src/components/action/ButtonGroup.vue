<script setup lang="ts">
/*
 * 并排的一组按钮。
 *
 * 用法：
 *   <ButtonGroup>
 *     <Button variant="light">取消</Button>
 *     <Button variant="action">确认</Button>
 *   </ButtonGroup>
 *
 * 主要行动写在最后（最右或最下），一组里最多一个 action。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 横排时靠哪边，默认 end：主要行动放最右。 */
    align?: "start" | "end" | "between";
    /** 竖排时按钮等宽，主要行动放最下。 */
    orientation?: "horizontal" | "vertical";
    /** 按钮之间 8px 或 12px。 */
    gap?: "sm" | "md";
  }>(),
  { align: "end", orientation: "horizontal", gap: "md" },
);

const classes = computed(() => [
  "ef-button-group",
  `ef-button-group--${props.orientation}`,
  `ef-button-group--align-${props.align}`,
  `ef-button-group--gap-${props.gap}`,
]);
</script>

<template>
  <div role="group" :class="classes" :data-orientation="orientation">
    <slot />
  </div>
</template>

<style scoped lang="scss">
.ef-button-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.ef-button-group--gap-sm { gap: 0.5rem; }
.ef-button-group--gap-md { gap: 0.75rem; }
.ef-button-group--align-start { justify-content: flex-start; }
.ef-button-group--align-end { justify-content: flex-end; }
.ef-button-group--align-between { justify-content: space-between; }

.ef-button-group--vertical {
  flex-direction: column;
  align-items: stretch;
}
</style>
