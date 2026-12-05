<script lang="ts">
/*
 * 公开类型：组件自己的 props + 原生 <span> 的属性面。
 *
 * 运行时只用 TagPairOwnProps 注册 props；原生属性留在类型里，继续经
 * $attrs 落到唯一的根 span，不会变成需要显式声明的 prop。
 */
import type { HTMLAttributes } from "vue";
import type { TagSize } from "./Tag.vue";

/** 名值对两半的纯文本内容；数字会按原样显示。 */
export type TagPairValue = string | number;

/** 组件自己的 props；运行时只声明这些。 */
export interface TagPairOwnProps {
  /** 属性名，如“阵营”。#name 插槽优先。 */
  name?: TagPairValue;
  /** 属性值。#value 插槽优先。 */
  value?: TagPairValue;
  /** 需要突出的那一项：“名”换成黄底。 */
  emphasis?: boolean;
  /** 两半共用的尺寸。 */
  size?: TagSize;
}

/*
 * defineProps 的类型：自有字段放在 TagPairOwnProps 里，原生 span 属性用
 * Vue 的忽略注释只留在类型面。不能把自有字段直接写进 extends 导入类型的
 * 接口体——@vue/compiler-sfc 会整段丢掉运行时 props。
 */
interface TagPairRuntimeProps
  extends TagPairOwnProps,
    /* @vue-ignore */ HTMLAttributes {
  /** 原生 data-* 属性透传到根节点。 */
  [key: `data-${string}`]: unknown;
}

/** 公开类型：自有 props + 原生 span 属性面，供 TSX / h() 使用。 */
export type TagPairProps = TagPairRuntimeProps;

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
import { nextTick, onMounted, useSlots } from "vue";
import { useIsCustomElement } from "../../composables/useIsCustomElement";
import Tag from "./Tag.vue";

const props = withDefaults(defineProps<TagPairOwnProps>(), {
  emphasis: false,
  size: "md",
});
defineSlots<TagPairSlots>();

const slots = useSlots();
const isCustomElement = useIsCustomElement();

/*
 * 参考里 name / value 是必填 ReactNode；Vue 模板用同名插槽承载富内容，
 * 所以 prop 省略是合法的，只在两半都空时给出开发期提示，避免渲染成
 * 两个看不出问题的空色块。等一个 tick，让晚到的插槽先渲染。
 * 原生入口的 slot="name" 不经组件 $slots，统一由 prop 提供，跳过判断。
 */
if (import.meta.env.DEV && !isCustomElement) {
  onMounted(() => {
    nextTick(() => {
      const missing = (["name", "value"] as const).filter((key) => {
        if (slots[key]) return false;
        const value = key === "name" ? props.name : props.value;
        return value === undefined || value === null || value === "";
      });
      if (missing.length > 0) {
        console.warn(
          `[TagPair] 缺少 ${missing.map((key) => `"${key}"`).join("、")}：既没有对应 prop，也没有同名插槽，这一半会是空的。`,
        );
      }
    });
  });
}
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
/*
 * 根布局放进 :where，内建规则是 0 特异性：使用方用单个 .block / .shrink
 * 就能改 display / flex-shrink，和参考把 className 合并到最后一致。
 */
:where(.ef-tag-pair) {
  display: inline-flex;
  flex-shrink: 0;
}

/*
 * 原生入口的宿主 <ef-tag-pair> 默认是 inline，内层是 inline-flex；宿主
 * 会多出 24px 行盒，作为 flex item 时也会先收缩。根因在 web.ts 的统一
 * 宿主策略，这里先守住本组件。:where 保持 0 特异性，使用方 class 仍能覆盖。
 */
:global(:where(ef-tag-pair)) {
  display: inline-flex;
  flex-shrink: 0;
}
</style>
