<script setup lang="ts">
/*
 * Prose 演示：HTML 注入模式与插槽模式，覆盖标题、引用、提示块、代码与表格。
 */
import Prose from "./Prose.vue";

const sampleHtml = [
  "<h2>勘探日志规范</h2>",
  "<p>正文段落采用 <code>var(--ef-ink)</code> 与 1.95 倍行高，适合中英文混排的技术文章和 <a href=\"#spec\">参考链接</a>。</p>",
  "<blockquote><p>引用块左侧以信号色竖条标注，底色读取下沉表面令牌。</p></blockquote>",
  "<div class=\"ef-prose-callout is-warning\"><p class=\"ef-prose-callout__title\">WARNING</p><p>高危操作前请先确认快照已经落盘。</p></div>",
  "<pre><code>npm run typecheck &amp;&amp; npm test</code></pre>",
  "<div class=\"ef-prose-table\"><table><thead><tr><th>参数</th><th>说明</th></tr></thead><tbody><tr><td><code>html</code></td><td>消毒后的正文 HTML</td></tr><tr><td><code>lang</code></td><td>正文语言标记</td></tr></tbody></table></div>",
].join("");
</script>

<template>
  <div class="demo">
    <div class="block">
      <h3>HTML 属性模式</h3>
      <div class="surface">
        <Prose :html="sampleHtml" lang="zh-CN" />
      </div>
    </div>

    <div class="block">
      <h3>默认插槽模式</h3>
      <div class="surface">
        <Prose lang="zh-CN">
          <h2>直接嵌套插槽内容</h2>
          <p>也可以在模板里直接写标准语义标签，同样复用整套排版节奏。</p>
          <ul>
            <li>无序列表条目一</li>
            <li>无序列表条目二</li>
          </ul>
        </Prose>
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
.block { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.surface {
  padding: 1.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
</style>
