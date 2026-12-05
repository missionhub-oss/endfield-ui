<script lang="ts">
/*
 * ItemHoverCard 的公开类型。
 *
 * 它是 ItemHoverCardLayer 的单物品版本：外面多一个触发 span，
 * 里面的孩子可以是按钮、卡片、任意内容。
 */
import type { HTMLAttributes } from "vue";
import type { ItemHoverCardLayerProps } from "./ItemHoverCardLayer.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";

/** React 版沿用 className；Vue 里 class 和 className 都合到触发 span。 */
export type ItemHoverCardTriggerProps = Omit<HTMLAttributes, "children"> & {
  className?: string;
};

export interface ItemHoverCardProps
  extends Omit<ItemHoverCardLayerProps, "resolveItem" | "root" | "rootRef"> {
  /** 当前触发元素对应的物品数据。 */
  item: ItemTooltipItem;
  /** 透传到触发 span 的原生属性；class / style 与组件自己的合并。 */
  triggerProps?: ItemHoverCardTriggerProps;
}

export type { ItemTooltipItem };
</script>

<script setup lang="ts">
/*
 * 单个物品的悬停预览。
 *
 * 用法：
 *   <ItemHoverCard :item="item">
 *     <button type="button">协议棱柱组</button>
 *   </ItemHoverCard>
 *
 * 孩子不一定是 ItemCard：任何能聚焦的内容都行。组件在外层套一个
 * data-item-tooltip-id 的 span，再复用 ItemHoverCardLayer 的代理逻辑，
 * 所以悬停、聚焦、Esc、↓ 进入面板的行为与网格版完全一致。
 */
import { computed, ref, useId, type StyleValue } from "vue";
import ItemHoverCardLayer from "./ItemHoverCardLayer.vue";
import type { ItemTooltipCardProps } from "./ItemTooltipCard.vue";

const props = withDefaults(
  defineProps<{
    item: ItemTooltipItem;
    disabled?: boolean;
    disableOnMobile?: boolean;
    openDelay?: number;
    closeDelay?: number;
    gap?: number;
    width?: number | string;
    className?: string;
    style?: StyleValue;
    cardProps?: Omit<ItemTooltipCardProps, "item">;
    triggerProps?: ItemHoverCardTriggerProps;
  }>(),
  {
    disabled: false,
    disableOnMobile: true,
    openDelay: 180,
    closeDelay: 160,
    gap: 8,
    width: 320,
  },
);

const emit = defineEmits<{
  openChange: [open: boolean, itemId: string | null];
}>();

const trigger = ref<HTMLElement | null>(null);
const itemId = useId();

/* triggerProps 落到触发 span；class/style 合并，工具 id 始终用组件自己的 */
const triggerAttrs = computed(() => {
  const {
    class: triggerClass,
    className,
    style,
    ...rest
  } = props.triggerProps ?? {};

  return {
    ...rest,
    class: ["ef-item-hover-trigger", triggerClass, className],
    style,
    "data-item-tooltip-id": itemId,
  };
});

function forwardOpenChange(open: boolean, id: string | null) {
  emit("openChange", open, id);
}
</script>

<template>
  <span ref="trigger" v-bind="triggerAttrs">
    <slot />

    <!-- 触发 span 挂上以后再建监听层，root 才是真实元素 -->
    <ItemHoverCardLayer
      v-if="trigger"
      :root="trigger"
      :resolve-item="() => item"
      :disabled="disabled"
      :disable-on-mobile="disableOnMobile"
      :open-delay="openDelay"
      :close-delay="closeDelay"
      :gap="gap"
      :width="width"
      :class-name="className"
      :style="style"
      :card-props="cardProps"
      @open-change="forwardOpenChange"
    />
  </span>
</template>

<style scoped lang="scss">
/*
 * 触发元素按行内块排，卡片、按钮的宽度都保留。
 * 基础布局放进 :where，特异性 0：triggerProps.class / className 里一条普通类
 * （例如 .block / .w-1/2）就能覆盖，和参考把基础类放进 @layer components 一致。
 */
:where(.ef-item-hover-trigger) {
  display: inline-block;
  max-width: 100%;
  vertical-align: top;
}
</style>
