<script setup lang="ts">
/*
 * Panel 演示：band 标题带、line 细线标题、标题带里的控件、不描边。
 * 演示页会自动发现这个文件，不需要登记。
 *
 * 文案全部虚构；按钮与标签用普通 HTML，避免把其他组的组件拖进来。
 */
import Panel from "./Panel.vue";
import PanelBody from "./PanelBody.vue";
import PanelHeader from "./PanelHeader.vue";
import PanelRow from "./PanelRow.vue";
import PanelRows from "./PanelRows.vue";

const rows = [
  ["采样点", "128"],
  ["已完成", "96"],
  ["平均深度", "42.5 m"],
  ["最近更新", "2026.10.08"],
] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>band 标题带</h3>
      <Panel class="card">
        <PanelHeader>
          测绘进度
          <template #extra><span class="tech">04</span></template>
        </PanelHeader>
        <PanelRows>
          <PanelRow v-for="[label, value] in rows" :key="label" :label="label">
            {{ value }}
          </PanelRow>
        </PanelRows>
      </Panel>
    </section>

    <section>
      <h3>line 细线标题</h3>
      <Panel class="card">
        <PanelHeader variant="line">
          勘探说明
          <template #extra><span class="tag">草稿</span></template>
        </PanelHeader>
        <PanelBody class="copy">
          面板的底色只比页面差一档，靠 1px 的线分层。没有圆角，也没有阴影。
        </PanelBody>
        <PanelBody class="actions">
          <button type="button" class="plain-button">取消</button>
          <button type="button" class="plain-button plain-button--strong">
            保存
          </button>
        </PanelBody>
      </Panel>
    </section>

    <section>
      <h3>标题带里的控件</h3>
      <Panel class="wide">
        <PanelHeader>
          测绘进度
          <template #extra>
            <label class="check">
              <input type="checkbox" checked />
              只看未完成
            </label>
            <span class="tag">草稿</span>
            <button type="button" class="link-button">导出</button>
          </template>
        </PanelHeader>
        <PanelRows>
          <PanelRow v-for="[label, value] in rows" :key="label" :label="label">
            {{ value }}
          </PanelRow>
        </PanelRows>
      </Panel>
    </section>

    <section>
      <h3>不描边</h3>
      <Panel :bordered="false" class="card">
        <PanelBody class="copy">只靠底色差分层的面板。</PanelBody>
      </Panel>
    </section>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  gap: 2rem;
}
section {
  display: grid;
  gap: 0.75rem;
}
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.card {
  max-width: 24rem;
}
.wide {
  max-width: 30rem;
}
.copy {
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  border-top: 1px solid var(--ef-line);
}
.tech {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}
.tag {
  border: 1px solid var(--ef-line-strong);
  padding: 0.125rem 0.375rem;
  font-size: var(--ef-text-xs);
  line-height: 1;
}
.check {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--ef-text-xs);
  white-space: nowrap;
}
.link-button {
  border: 0;
  border-bottom: 1px solid currentColor;
  padding: 0.125rem 0;
  font: inherit;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink);
  background: transparent;
  cursor: pointer;
}
.plain-button {
  border: 1px solid var(--ef-line-strong);
  padding: 0.375rem 0.875rem;
  font: inherit;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
  background: var(--ef-surface);
  cursor: pointer;
}
.plain-button--strong {
  border-color: var(--ef-ink);
  color: var(--ef-ink-inverse);
  background: var(--ef-surface-inverse);
}
</style>
