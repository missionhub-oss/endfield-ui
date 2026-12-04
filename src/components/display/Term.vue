<script lang="ts">
export type TermTone = "accent" | "info" | "success" | "warning" | "danger";
</script>

<script setup lang="ts">
/*
 * 正文里着色的机制词（技能、属性、数值）。
 *
 * 用法：
 *   <Term>120%</Term>
 *   <Term tone="danger">灼烧</Term>
 *   <Term tone="warning" icon><FuelIcon /></Term>
 *
 * 着色的同时加粗，不只靠颜色；一条细虚线下划线把它和普通正文分开。
 * 用在页面表面上；反转块上这些颜色不够亮，不要用在那里。
 */
withDefaults(defineProps<{ tone?: TermTone }>(), { tone: "accent" });
</script>

<template>
  <strong class="ef-term" :data-tone="tone">
    <span class="ef-term__icon" aria-hidden="true"><slot name="icon" /></span>
    <slot />
  </strong>
</template>

<style scoped lang="scss">
.ef-term {
  font-weight: 700;
  text-decoration-line: underline;
  text-decoration-style: dotted;
  text-decoration-thickness: 1px;
  text-decoration-color: color-mix(in srgb, currentColor 60%, transparent);
  text-underline-offset: 0.18em;
}

.ef-term[data-tone="accent"] { color: var(--ef-accent-ink); }
.ef-term[data-tone="info"] { color: var(--ef-info); }
.ef-term[data-tone="success"] { color: var(--ef-success); }
.ef-term[data-tone="warning"] { color: var(--ef-warning); }
.ef-term[data-tone="danger"] { color: var(--ef-danger); }

.ef-term__icon {
  display: inline-flex;
  margin-right: 0.2em;
  vertical-align: -0.125em;
}

/* 没有图标时不占宽度 */
.ef-term__icon:empty { display: none; }

.ef-term__icon {

  :deep(svg) {
    width: 1em;
    height: 1em;
  }
}

@media (forced-colors: active) {
  .ef-term[data-tone] { color: CanvasText; }
}
</style>
