<script setup lang="ts">
/*
 * 长文排版容器：统一渲染 Markdown 构建产物 HTML 或富文本插槽内容。
 *
 * 用法：
 *   <Prose :html="article.html" lang="zh-CN" />
 *   <Prose lang="en"><h2>Title</h2><p>Body text.</p></Prose>
 *
 * 只管长文内部排版节奏（标题、段落、引用、提示块、图片题注、代码、表格）；
 * 颜色、字体、圆角全部读取 --ef-* 令牌，自动适配亮色、暗色与反色带。
 */
withDefaults(
  defineProps<{
    /** 经过消毒的长文 HTML；不传时渲染默认插槽。 */
    html?: string;
    /** 正文语言标记（如 zh-CN、en），供读屏与断词使用。 */
    lang?: string;
  }>(),
  { html: undefined, lang: undefined },
);
</script>

<template>
  <div v-if="html !== undefined" class="ef-prose" :lang="lang" v-html="html" />
  <div v-else class="ef-prose" :lang="lang"><slot /></div>
</template>

<style scoped lang="scss">
/* --- 正文节奏 -------------------------------------------------------- */
.ef-prose {
  color: var(--ef-ink);
  font-size: var(--ef-text-base);
  line-height: 1.95;
  overflow-wrap: anywhere;

  :deep(p) {
    margin: 0 0 1.5em;
  }

  /* H2 作为主要章节分隔：上方留边线与呼吸间距 */
  :deep(h2) {
    margin: 2.5em 0 0.75em;
    padding-block-start: 1.5rem;
    border-block-start: 1px solid var(--ef-line);
    font-size: var(--ef-text-2xl);
    font-weight: 700;
    line-height: 1.35;
    letter-spacing: -0.01em;
    scroll-margin-block-start: var(--ef-prose-scroll-margin, 6.5rem); /* 为吸顶顶栏预留锚点偏移 */
  }

  :deep(h2:first-child) {
    margin-block-start: 0;
    padding-block-start: 0;
    border-block-start: 0;
  }

  :deep(h3) {
    margin: 2em 0 0.6em;
    font-size: var(--ef-text-xl);
    font-weight: 700;
    line-height: 1.45;
    scroll-margin-block-start: var(--ef-prose-scroll-margin, 6.5rem);
  }

  :deep(h4) {
    margin: 1.75em 0 0.5em;
    font-size: var(--ef-text-lg);
    font-weight: 600;
    line-height: 1.5;
  }

  :deep(a) {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.25em;
  }

  :deep(a:hover) {
    color: var(--ef-action);
  }

  :deep(strong) {
    color: var(--ef-ink);
    font-weight: 700;
  }

  :deep(em) {
    color: var(--ef-ink);
  }

  :deep(ul) {
    list-style: disc;
  }

  :deep(ol) {
    list-style: decimal;
  }

  :deep(ul),
  :deep(ol) {
    margin: 0 0 1.5em;
    padding-inline-start: 1.5em;
  }

  :deep(li) {
    margin-block: 0.35em;
  }

  :deep(li::marker) {
    color: var(--ef-ink-tertiary);
  }

  :deep(blockquote) {
    margin: 2em 0;
    padding: 1.25rem 1.5rem;
    border-inline-start: 3px solid var(--ef-action);
    background: var(--ef-surface-sunken);
    color: var(--ef-ink-secondary);
    font-size: var(--ef-text-sm);
    line-height: 1.85;
  }

  :deep(blockquote p:last-child) {
    margin-block-end: 0;
  }

  /* --- 通用提示块（支持类名或 data-callout 属性） --------------------- */
  :deep(.ef-prose-callout),
  :deep([data-callout]) {
    margin: 2em 0;
    padding: 1rem 1.25rem;
    border-inline-start: 3px solid var(--ef-action);
    background: var(--ef-surface-raised);
    font-size: var(--ef-text-base);
  }

  :deep(.ef-prose-callout.is-warning),
  :deep(.ef-prose-callout.is-caution),
  :deep([data-callout="warning"]),
  :deep([data-callout="caution"]) {
    border-inline-start-color: var(--ef-warning);
  }

  :deep(.ef-prose-callout.is-important),
  :deep([data-callout="important"]) {
    border-inline-start-color: var(--ef-danger);
  }

  :deep(.ef-prose-callout__title),
  :deep([data-callout-title]) {
    margin: 0 0 0.35rem;
    color: var(--ef-accent-ink);
    font-family: var(--ef-font-tech);
    font-size: var(--ef-text-sm);
    font-weight: 700;
  }

  :deep(.ef-prose-callout.is-warning .ef-prose-callout__title),
  :deep(.ef-prose-callout.is-caution .ef-prose-callout__title),
  :deep([data-callout="warning"] [data-callout-title]),
  :deep([data-callout="caution"] [data-callout-title]) {
    color: var(--ef-warning);
  }

  :deep(.ef-prose-callout.is-important .ef-prose-callout__title),
  :deep([data-callout="important"] [data-callout-title]) {
    color: var(--ef-danger);
  }

  :deep(.ef-prose-callout > :last-child),
  :deep([data-callout] > :last-child) {
    margin-block-end: 0;
  }

  /* --- 图片与题注 ------------------------------------------------------ */
  :deep(figure) {
    margin: 2rem 0;
  }

  :deep(figure img) {
    display: block;
    width: 100%;
    height: auto;
    border-radius: var(--ef-radius-sm);
    background: var(--ef-surface-sunken);
  }

  :deep(figcaption) {
    margin-block-start: 0.75rem;
    color: var(--ef-ink-tertiary);
    font-size: var(--ef-text-xs);
    line-height: 1.6;
    text-align: center;
  }

  /* --- 代码块与表格 ---------------------------------------------------- */
  :deep(pre) {
    max-width: 100%;
    margin: 2em 0;
    padding: 1.25rem;
    border: 1px solid var(--ef-line);
    background: var(--ef-surface-sunken);
    font-family: var(--ef-font-mono);
    font-size: var(--ef-text-sm);
    line-height: 1.7;
    overflow-x: auto;
  }

  :deep(code) {
    font-family: var(--ef-font-mono);
    font-size: 0.9em;
    overflow-wrap: anywhere;
  }

  :deep(:not(pre) > code) {
    padding: 0.1em 0.35em;
    border-radius: var(--ef-radius-xs);
    background: var(--ef-surface-muted);
  }

  :deep(.ef-prose-table),
  :deep([data-table-scroll]) {
    max-width: 100%;
    margin: 2em 0;
    border: 1px solid var(--ef-line);
    overflow-x: auto;
  }

  :deep(table) {
    width: 100%;
    min-width: 36rem; /* 窄屏横向滚动，避免单字折行 */
    border-collapse: collapse;
    font-size: var(--ef-text-sm);
    line-height: 1.65;
  }

  :deep(th),
  :deep(td) {
    padding: 0.75rem 0.875rem;
    border-block-end: 1px solid var(--ef-line);
    border-inline-end: 1px solid var(--ef-line);
    vertical-align: top;
    overflow-wrap: normal;
    word-break: normal;
  }

  :deep(th) {
    background: var(--ef-surface-sunken);
    color: var(--ef-ink);
    font-weight: 600;
    text-align: start;
  }

  :deep(th:last-child),
  :deep(td:last-child) {
    border-inline-end: 0;
  }

  :deep(tbody tr:last-child td) {
    border-block-end: 0;
  }

  :deep(hr) {
    margin: 3rem 0;
    border: 0;
    border-block-start: 1px solid var(--ef-line);
  }

  :deep(img) {
    max-width: 100%;
  }
}
</style>
