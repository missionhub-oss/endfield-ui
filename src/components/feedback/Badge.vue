<script lang="ts">
/*
 * Badge 的公开类型：自定义项之外，原生 span 属性（aria-label、id、data-*、
 * style、事件等）也在类型里；运行时它们经 $attrs 直接落到根节点。
 */
import type { HTMLAttributes } from "vue";

/** 组件自己的 props；原生属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type BadgeOwnProps = {
  /** 数量；为 0 且没开 showZero 时不显示。 */
  count?: number;
  /** 超过后显示为 max+，默认 99。 */
  max?: number;
  /** count 为 0 时是否仍然显示。 */
  showZero?: boolean;
  /** 不带数字的提醒：一个橙色菱形。 */
  dot?: boolean;
  /**
   * 给读屏的完整说明，如“12 条未读”。
   * 提供后数字/菱形本身对辅助技术隐藏，只播报这句说明。
   */
  label?: string;
  /**
   * 强制把角标压在右上角。Vue 里传了默认插槽会自动这样；
   * 原生 Web Components 里插槽检测不到时，用它显式打开。
   */
  wrapped?: boolean;
};

export type BadgeProps = BadgeOwnProps & Omit<HTMLAttributes, "children">;
</script>

<script setup lang="ts">
/*
 * 通知角标：提醒与数量归橙色，不用来表示危险。
 *
 * 用法：
 *   <Badge :count="12"><IconButton aria-label="通知"><Bell /></IconButton></Badge>
 *   <Badge dot />
 *   <Badge :count="3" label="3 条未读" />
 *
 * 没有默认插槽时，角标自己就是内容；有插槽时，角标压在它的右上角。
 */
import { computed, useSlots } from "vue";

const props = withDefaults(defineProps<BadgeOwnProps>(), {
  /*
   * 原生 <ef-badge max="9"> 传进来是字符串。Vue 的 Number 运行时类型在生产构建
   * 会被剥离成 {}，浏览器上退回字典序比较（"12" > "9" 为假），所以运行时统一
   * 用 toCount 归一，不能依赖声明里的 number 类型。
   */
  max: 99,
  showZero: false,
  dot: false,
});

/** 数字或数字字符串都归一成 number；空值与非法值当成没传。 */
function toCount(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

const slots = useSlots();
const wrapped = computed(() => props.wrapped || !!slots.default);
const countValue = computed(() => toCount(props.count));
const maxValue = computed(() => toCount(props.max) ?? 99);
const visible = computed(
  () =>
    props.dot ||
    (countValue.value !== undefined &&
      (countValue.value > 0 || props.showZero)),
);
const text = computed(() =>
  countValue.value !== undefined && countValue.value > maxValue.value
    ? `${maxValue.value}+`
    : countValue.value,
);
</script>

<template>
  <span :class="['ef-badge', { 'ef-badge--wrapped': wrapped }]">
    <slot />

    <span v-if="visible" :class="wrapped ? 'ef-badge__corner' : 'ef-badge__inline'">
      <span v-if="dot" class="ef-badge__dot" data-badge="dot" aria-hidden="true" />
      <span
        v-else
        class="ef-badge__count"
        data-badge="count"
        :aria-hidden="label ? 'true' : undefined"
      >
        {{ text }}
      </span>
      <span v-if="label" class="ef-badge__label">{{ label }}</span>
    </span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-badge {
  display: inline-flex;
  align-items: center;
}

/* 有被标记的元素时，角标压在它的右上角，向外偏移半个自身。
 * 参考的附挂根只写 `relative inline-flex`，交叉轴保持默认 stretch；
 * 这里复位掉独立模式的居中，多子项时高度与基线才和参考一致。 */
.ef-badge--wrapped {
  position: relative;
  display: inline-flex;
  align-items: stretch;
}

.ef-badge__corner {
  pointer-events: none;
  position: absolute;
  top: 0;
  right: 0;
  translate: 50% -50%;
}

.ef-badge__inline {
  display: inline-flex;
  align-items: center;
}

.ef-badge__dot {
  display: block;
  width: 0.5rem;
  height: 0.5rem;
  rotate: 45deg;
  background: var(--ef-notice);
}

.ef-badge__count {
  display: inline-flex;
  min-width: 1.125rem;
  height: 1.125rem;
  align-items: center;
  justify-content: center;
  padding-inline: 0.25rem;
  background: var(--ef-notice);
  color: var(--ef-neutral-900);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 700;
  line-height: 1;
  @include tabular;
}

.ef-badge__label { @include sr-only; }
</style>
