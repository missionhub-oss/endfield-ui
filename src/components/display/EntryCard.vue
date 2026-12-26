<script lang="ts">
/*
 * 条目卡的公开类型。
 *
 * 用法见下方 <script setup> 的文件头。
 */

/** 左侧边线的颜色，表示条目处在哪种状态。 */
export type EntryCardTone = "neutral" | "action" | "data" | "gain" | "danger";

export type EntryCardProps = {
  /** 标题；#title 优先。 */
  title?: string;
  /** 传了就整卡可点，标题是真的链接，能在新标签页打开。 */
  href?: string;
  target?: string;
  rel?: string;
  tone?: EntryCardTone;
  /** 标题的层级，默认 h3。 */
  level?: 2 | 3 | 4 | 5 | 6;
};
</script>

<script setup lang="ts">
/*
 * 条目卡：没有配图的列表条目，标签行 + 标题 + 一行说明，左侧边线表示状态。
 *
 * 用法：
 *   <EntryCard href="/tasks/7" title="复核第七勘探区的测绘数据" tone="action">
 *     <template #tags><Tag size="sm" variant="accent">待领取</Tag></template>
 *     <template #footer>北岭 · 10.08 更新</template>
 *   </EntryCard>
 *
 *   在当前页打开详情：普通单击会先发出 select，拦下默认跳转即可。
 *   <EntryCard href="/tasks/7" title="…" @select="(event) => { event.preventDefault(); open(7); }" />
 *
 * 整卡的点击范围来自标题链接。#footer 里的链接和按钮在它上层，可以单独点。
 * 有配图时用 MediaCard。
 */
withDefaults(defineProps<EntryCardProps>(), { tone: "neutral", level: 3 });

const emit = defineEmits<{
  /** 普通左键单击或键盘激活；带修饰键的点击留给浏览器开新标签页。 */
  select: [event: MouseEvent];
}>();

function onClick(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  emit("select", event);
}
</script>

<template>
  <article
    class="ef-entry-card"
    :class="{ 'ef-entry-card--link': href !== undefined }"
    :data-tone="tone"
  >
    <div class="ef-entry-card__tags"><slot name="tags" /></div>

    <component :is="`h${level}`" class="ef-entry-card__title">
      <a
        v-if="href !== undefined"
        class="ef-entry-card__link"
        :href="href"
        :target="target"
        :rel="rel"
        @click="onClick"
      ><slot name="title">{{ title }}</slot></a>
      <slot v-else name="title">{{ title }}</slot>
    </component>

    <div class="ef-entry-card__body"><slot /></div>
    <div class="ef-entry-card__footer"><slot name="footer" /></div>
  </article>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-entry-card {
  --_tone: var(--ef-line-strong);
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.625rem;
  border: 1px solid var(--ef-line);
  border-left: 3px solid var(--_tone);
  background: var(--ef-surface-raised);
  padding: 0.875rem 1rem;
  color: var(--ef-ink);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-entry-card[data-tone="action"] { --_tone: var(--ef-action); }
.ef-entry-card[data-tone="data"] { --_tone: var(--ef-data); }
.ef-entry-card[data-tone="gain"] { --_tone: var(--ef-gain); }
.ef-entry-card[data-tone="danger"] { --_tone: var(--ef-danger); }

/* 焦点环画在整张卡上，和点击范围一致；底部的链接自己有环 */
.ef-entry-card--link:has(.ef-entry-card__link:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

@media (hover: hover) {
  .ef-entry-card--link:hover {
    background: var(--ef-surface-muted);
  }
}

.ef-entry-card__tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.ef-entry-card__title {
  font-size: var(--ef-text-base);
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.ef-entry-card__link {
  color: inherit;
  text-decoration: none;
  outline: none;

  /* 点击范围铺满整张卡；article 是定位祖先 */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
  }
}

.ef-entry-card__body {
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
}

/* 一排卡片高度不同时，底部仍然对齐 */
.ef-entry-card__footer {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem 0.75rem;
  margin-top: auto;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);

  :deep(a),
  :deep(button) {
    position: relative;
    z-index: 1;
  }
}

.ef-entry-card__tags:empty,
.ef-entry-card__body:empty,
.ef-entry-card__footer:empty {
  display: none;
}

@media (forced-colors: active) {
  .ef-entry-card--link:has(.ef-entry-card__link:focus-visible) {
    outline-color: Highlight;
  }
}
</style>
