<script lang="ts">
import type { HTMLAttributes } from "vue";
import type { TagSize } from "./Tag.vue";

/*
 * 公开类型：根 span 的原生属性（aria-*、id、data-*、事件等）也在类型里；
 * @vue-ignore 只影响运行时，这些属性不注册成 props，继续经 $attrs 落到根节点。
 */
export interface TagPairProps extends /* @vue-ignore */ HTMLAttributes {
  /** 原生 data-* 属性透传到根节点。 */
  [key: `data-${string}`]: unknown;
  /** 属性名，如“阵营”。#name 插槽优先。 */
  name?: string;
  /** 属性值。#value 插槽优先。 */
  value?: string;
  /** 需要突出的那一项：“名”换成黄底。 */
  emphasis?: boolean;
  /** 两半共用的尺寸。 */
  size?: TagSize;
}

export type TagPairSlots = {
  /** “名”的内容，可放 16px 图标或局部强调；优先于 name prop。 */
  name?: () => unknown;
  /** “值”的内容，可放 16px 图标或局部强调；优先于 value prop。 */
  value?: () => unknown;
};
</script>

<script setup lang="ts">
/*
 * 名值对：两半紧贴，中间没有缝也没有分隔线。多组之间由使用方留 8px。
 *
 * 用法：
 *   <TagPair name="阵营" value="罗德岛" />
 *   <TagPair name="编号" value="A-042" emphasis />
 *   <TagPair>
 *     <template #name><Lock :size="16" />所属</template>
 *     <template #value><strong>第七勘探队</strong></template>
 *   </TagPair>
 *
 * name / value 可以是图标、局部强调等任意内容；同名插槽优先于纯文本 prop。
 */
import Tag from "./Tag.vue";

withDefaults(defineProps<TagPairProps>(), { emphasis: false, size: "md" });
defineSlots<TagPairSlots>();
</script>

<template>
  <span class="ef-tag-pair">
    <Tag :variant="emphasis ? 'accent' : 'inverse'" :size="size">
      <slot name="name">{{ name }}</slot>
    </Tag>
    <Tag variant="muted" :size="size">
      <slot name="value">{{ value }}</slot>
    </Tag>
  </span>
</template>

<style scoped lang="scss">
.ef-tag-pair {
  display: inline-flex;
  flex-shrink: 0;
}
</style>
