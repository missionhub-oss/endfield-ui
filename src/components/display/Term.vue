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
 *   <Term tone="warning">
 *     <template #icon><FuelIcon /></template>
 *     燃料 30
 *   </Term>
 *
 * 着色的同时加粗，不只靠颜色。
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
}

/*
 * 色调分两层落地：
 * - :where() 的 0 特异性只写入 --ef-term-color，不参与 color 的竞争；
 * - color 声明落在 0,1,0 的 .ef-term 上，压得过 strong { color }（0,0,1），
 *   也与使用方单个 class 同分，后加载即覆盖，和参考的 text-* 工具类一致。
 * scoped 的 .ef-term 会带上 data-v 属性变成 0,2,0，所以这一条必须走 :global。
 */
:global(.ef-term) {
  color: var(--ef-term-color);
}

:global(:where(.ef-term[data-tone="accent"])) { --ef-term-color: var(--ef-accent-ink); }
:global(:where(.ef-term[data-tone="info"])) { --ef-term-color: var(--ef-info); }
:global(:where(.ef-term[data-tone="success"])) { --ef-term-color: var(--ef-success); }
:global(:where(.ef-term[data-tone="warning"])) { --ef-term-color: var(--ef-warning); }
:global(:where(.ef-term[data-tone="danger"])) { --ef-term-color: var(--ef-danger); }

.ef-term__icon {
  display: inline-flex;
  margin-right: 0.2em;
  vertical-align: -0.125em;

  :deep(svg) {
    width: 1em;
    height: 1em;
  }
}

/* 没有图标时不占宽度 */
.ef-term__icon:empty { display: none; }

@media (forced-colors: active) {
  .ef-term[data-tone] { color: CanvasText; }
}
</style>
