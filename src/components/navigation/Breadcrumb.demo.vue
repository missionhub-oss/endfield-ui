<script setup lang="ts">
/*
 * Breadcrumb 演示：普通路径、折叠、纯文字项与当前项。
 * 演示页会自动发现这个文件，不需要登记。
 */
import Breadcrumb from "./Breadcrumb.vue";
import BreadcrumbItem from "./BreadcrumbItem.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本路径</h3>
      <Breadcrumb>
        <BreadcrumbItem href="#archive">档案</BreadcrumbItem>
        <BreadcrumbItem href="#station">站点</BreadcrumbItem>
        <BreadcrumbItem current>调度记录</BreadcrumbItem>
      </Breadcrumb>
    </section>

    <section>
      <h3>纯文字项</h3>
      <Breadcrumb>
        <BreadcrumbItem href="#archive">档案</BreadcrumbItem>
        <BreadcrumbItem>未归档</BreadcrumbItem>
        <BreadcrumbItem current>十月第二批</BreadcrumbItem>
      </Breadcrumb>
    </section>

    <section>
      <h3>超长路径折叠</h3>
      <Breadcrumb :max-items="3">
        <BreadcrumbItem href="#archive">档案</BreadcrumbItem>
        <BreadcrumbItem href="#region">第七勘探区</BreadcrumbItem>
        <BreadcrumbItem href="#station">北区仓储站</BreadcrumbItem>
        <BreadcrumbItem href="#layer">第三层货架</BreadcrumbItem>
        <BreadcrumbItem href="#log">调度记录</BreadcrumbItem>
        <BreadcrumbItem current>10 月 8 日</BreadcrumbItem>
      </Breadcrumb>
      <p class="hint">点击 `…` 展开全部，焦点会落在第一个刚露出来的链接上。</p>
    </section>

    <section data-theme="dark" class="dark">
      <h3>暗色底</h3>
      <Breadcrumb>
        <BreadcrumbItem href="#archive">档案</BreadcrumbItem>
        <BreadcrumbItem href="#station">站点</BreadcrumbItem>
        <BreadcrumbItem current>详情</BreadcrumbItem>
      </Breadcrumb>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.dark {
  padding: 1.5rem;
  background: var(--ef-surface-sunken);
}
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
