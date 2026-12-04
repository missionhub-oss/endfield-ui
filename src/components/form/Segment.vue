<script lang="ts">
import type { ComputedRef, InjectionKey } from "vue";

export type SegmentSize = "sm" | "md" | "lg";

/** SegmentedControl 通过 provide 交给 Segment 的状态。 */
export type SegmentedContext = {
  name: string;
  value: string | undefined;
  select: (value: string) => void;
  size: SegmentSize;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
};

/** 注入键：Segment 必须在这个组里。 */
export const SEGMENTED_KEY: InjectionKey<ComputedRef<SegmentedContext>> =
  Symbol("ef-segmented");

export type SegmentProps = {
  /** 这一段的表单值。 */
  value: string;
  /** 只有图标时要给可访问名称；模板里写 aria-label。 */
  ariaLabel?: string;
  disabled?: boolean;
};

export type SegmentSlots = {
  /** 文字标签；不传就只显示图标。 */
  default?: () => unknown;
  /** 文字左边的图标。 */
  icon?: () => unknown;
};
</script>

<script setup lang="ts">
/*
 * 分段选择里的一段。只放在 SegmentedControl 里。
 *
 * 用法：
 *   <SegmentedControl v-model="clock" aria-label="时间显示">
 *     <Segment value="24">24 小时</Segment>
 *     <Segment value="12" disabled>12 小时</Segment>
 *   </SegmentedControl>
 *
 *   <Segment value="grid" aria-label="网格">
 *     <template #icon><GridIcon /></template>
 *   </Segment>
 *
 * 选中的底平时由这一段自己画；轨道量到位置后交给轨道上的滑动块，
 * 自己让出底色（见 SegmentedControl 的 data-indicator）。
 */
import { computed, inject } from "vue";

const props = withDefaults(defineProps<SegmentProps>(), {
  disabled: undefined,
});
defineSlots<SegmentSlots>();

const injected = inject(SEGMENTED_KEY, null);
if (!injected) {
  throw new Error("<Segment> 必须放在 <SegmentedControl> 里");
}

const context = injected;
const selected = computed(() => context.value.value === props.value);
const disabled = computed(() => props.disabled ?? context.value.disabled);

/* 原生 change 只在换项时触发；组里再兜一层重复通知 */
function select() {
  context.value.select(props.value);
}
</script>

<template>
  <label
    class="ef-segment"
    :data-selected="selected ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
  >
    <input
      type="radio"
      class="ef-segment__input"
      :name="context.name"
      :value="value"
      :checked="selected"
      :disabled="disabled"
      :required="context.required"
      :aria-label="ariaLabel"
      :aria-invalid="context.invalid || undefined"
      @change="select"
    />

    <span class="ef-segment__icon">
      <slot name="icon" />
    </span>
    <span class="ef-segment__label"><slot /></span>
  </label>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一段：按最宽的文字定宽，整组再等分；尺寸变量由轨道按 size 给 */
.ef-segment {
  position: relative;
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  gap: var(--ef-segment-gap, 0.5rem);
  padding-inline: var(--ef-segment-pad, 1rem);
  font-weight: 500;
  white-space: nowrap;
  user-select: none;
  color: var(--ef-ink-secondary);
  cursor: pointer;
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

/* 真的 input 铺满这一段，透明但可点、可聚焦 */
.ef-segment__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  appearance: none;
  border: 0;
  background: transparent;
  cursor: inherit;
  outline: none;
}

/* 焦点环画在整段上，并提到相邻段之上，不被裁掉 */
.ef-segment:has(.ef-segment__input:focus-visible) {
  z-index: 1;
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.ef-segment__icon {
  display: inline-flex;
  width: var(--ef-segment-icon, 1rem);
  height: var(--ef-segment-icon, 1rem);
  flex-shrink: 0;
}
/* 空插槽不占位，gap 也就不会多出来 */
.ef-segment__icon:empty {
  display: none;
}
.ef-segment__icon :deep(svg) {
  width: 100%;
  height: 100%;
}

/* 文字过长时截断，整组不因为一段变宽而换行 */
.ef-segment__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}
/* 只有图标时不要一个空文字盒 */
.ef-segment__label:empty {
  display: none;
}

/* 未选中：悬停时只垫一层 5% 墨色 */
.ef-segment:not([data-selected]):not([data-disabled]):hover {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  color: var(--ef-ink);
}

/* 选中：填充反转；加粗会让整段变宽，所以只靠底色和字色 */
.ef-segment[data-selected] {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}

/* 禁用：整组禁用或单独禁用都写在这一段上 */
.ef-segment[data-disabled] {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}
.ef-segment[data-selected][data-disabled] {
  background: var(--ef-disabled);
  color: var(--ef-on-disabled);
}

@media (forced-colors: active) {
  .ef-segment[data-selected] {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
  .ef-segment[data-selected]:has(.ef-segment__input:focus-visible) {
    outline-color: Highlight;
  }
  .ef-segment[data-selected][data-disabled] {
    background: GrayText;
    color: Canvas;
  }
  .ef-segment[data-disabled] {
    color: GrayText;
  }
}
</style>
