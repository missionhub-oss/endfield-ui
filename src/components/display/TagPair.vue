<script setup lang="ts">
/*
 * 名值对：两半紧贴，中间没有缝也没有分隔线。多组之间由使用方留 8px。
 *
 * 用法：
 *   <TagPair name="阵营" value="罗德岛" />
 *   <TagPair name="编号" value="A-042" emphasis />
 */
import Tag, { type TagSize } from "./Tag.vue";

withDefaults(
  defineProps<{
    /** 属性名，如“阵营”。 */
    name: string;
    /** 属性值。 */
    value: string;
    /** 需要突出的那一项：“名”换成黄底。 */
    emphasis?: boolean;
    size?: TagSize;
  }>(),
  { emphasis: false, size: "md" },
);
</script>

<template>
  <span class="ef-tag-pair">
    <Tag :variant="emphasis ? 'accent' : 'inverse'" :size="size">{{ name }}</Tag>
    <Tag variant="muted" :size="size">{{ value }}</Tag>
  </span>
</template>

<style scoped lang="scss">
.ef-tag-pair {
  display: inline-flex;
  flex-shrink: 0;
}
</style>
