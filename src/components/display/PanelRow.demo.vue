<script setup lang="ts">
/*
 * PanelRow 演示：标签属性、#label 插槽、长数值、以及左右无内边距的行组。
 * 行必须放在 PanelRows 提供的 <dl> 里，所以最小组合是 Panel + PanelRows。
 * 演示页会自动发现这个文件，不需要登记。
 */
import Panel from "./Panel.vue";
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
      <h3>label 属性</h3>
      <Panel class="card">
        <PanelHeader variant="line">测绘记录</PanelHeader>
        <PanelRows>
          <PanelRow v-for="[label, value] in rows" :key="label" :label="label">
            {{ value }}
          </PanelRow>
        </PanelRows>
      </Panel>
    </section>

    <section>
      <h3>#label 插槽与长数值</h3>
      <Panel class="card">
        <PanelHeader variant="line">库存</PanelHeader>
        <PanelRows>
          <PanelRow>
            <template #label><span class="marked">采样点</span></template>
            128
          </PanelRow>
          <PanelRow label="累计采集量">1,204,880.75</PanelRow>
          <PanelRow label="最近更新">2026.10.08</PanelRow>
        </PanelRows>
      </Panel>
    </section>

    <section>
      <h3>行组清零左右内边距</h3>
      <Panel class="card">
        <PanelHeader variant="line">无缝对齐</PanelHeader>
        <!-- PanelRows 的默认内边距是 0 特异性，单个 class 就能清零 -->
        <PanelRows class="bleed">
          <PanelRow label="左缘对齐面板边框">42.5 m</PanelRow>
          <PanelRow label="最后一行不画线">96</PanelRow>
        </PanelRows>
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
/* 标签插槽里的自定义节点，验证 #label 优先于 label 属性 */
.marked {
  border-bottom: 1px dashed var(--ef-line);
}
.bleed {
  padding-inline: 0;
}
</style>
