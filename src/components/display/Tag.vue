<script lang="ts">
export type TagVariant = "solid" | "outline" | "inverse" | "muted" | "accent" | "gain";
export type TagSize = "sm" | "md";
</script>

<script setup lang="ts">
/*
 * 直角标签：归档性的、不变的信息。
 *
 * 用法：
 *   <Tag>PV</Tag>
 *   <Tag variant="accent">NEW</Tag>
 *   <Tag variant="outline" numeric>2026.12.04</Tag>
 *   <Tag variant="solid" marked>需要留意</Tag>
 *
 * 变体：solid 深灰、outline 白底细边、inverse 墨底、muted 浅灰、
 *       accent 黄底、gain 荧光黄绿（增益）。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    variant?: TagVariant;
    size?: TagSize;
    /** 等宽数字，用于日期、编号。 */
    numeric?: boolean;
    /** 左上角加一个小红三角，标出一组里需要留意的那一个。 */
    marked?: boolean;
  }>(),
  { variant: "solid", size: "md", numeric: false, marked: false },
);

const classes = computed(() => [
  "ef-tag",
  `ef-tag--${props.variant}`,
  `ef-tag--${props.size}`,
  { "ef-tag--numeric": props.numeric, "ef-tag--marked": props.marked },
]);
</script>

<template>
  <span :class="classes" :data-variant="variant" :data-marked="marked ? '' : undefined">
    <slot />
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-tag {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}

.ef-tag--sm { height: 1.25rem; padding-inline: 0.375rem; font-size: var(--ef-text-xs); }
.ef-tag--md { height: 1.75rem; padding-inline: 0.625rem; font-size: var(--ef-text-sm); }

.ef-tag--solid {
  border-radius: var(--ef-radius-xs);
  background: var(--ef-control);
  color: var(--ef-on-control);
}
.ef-tag--outline {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  color: var(--ef-ink);
}
.ef-tag--inverse {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}
.ef-tag--muted {
  background: var(--ef-surface-sunken);
  color: var(--ef-ink);
}
.ef-tag--accent {
  background: var(--ef-action);
  color: var(--ef-on-action);
}
.ef-tag--gain {
  background: var(--ef-gain);
  color: var(--ef-neutral-900);
}

.ef-tag--numeric {
  font-family: var(--ef-font-tech);
  font-weight: 700;
  @include tabular;
}

/* 左上角的小红三角：用背景裁出来，不占位 */
.ef-tag--marked { position: relative; }

.ef-tag--marked::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 0.375rem;
  height: 0.375rem;
  background: var(--ef-alert);
  clip-path: polygon(0 0, 100% 0, 0 100%);
}
</style>
