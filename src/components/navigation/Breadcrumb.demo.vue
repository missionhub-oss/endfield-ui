<script setup lang="ts">
/*
 * Breadcrumb 演示：普通路径、折叠、纯文字项、当前项、路由链接与窄容器换行。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { defineComponent, h } from "vue";
import Breadcrumb from "./Breadcrumb.vue";
import BreadcrumbItem from "./BreadcrumbItem.vue";

/* 模拟路由库的链接组件：真实项目里换成 RouterLink 即可 */
const DemoLink = defineComponent({
  props: { to: { type: String, required: true } },
  inheritAttrs: false,
  setup(props, { attrs, slots }) {
    /* attrs 放后面：如果外层硬塞 href，会盖掉 to 算出来的地址（验证 as 优先） */
    return () =>
      h("a", { href: `#${props.to}`, ...attrs }, slots.default?.());
  },
});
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

    <section>
      <h3>路由链接组件</h3>
      <Breadcrumb>
        <BreadcrumbItem
          :as="DemoLink"
          to="archive"
          id="crumb-archive"
          data-crumb="archive"
        >
          档案
        </BreadcrumbItem>
        <BreadcrumbItem :as="DemoLink" to="station" data-crumb="station">
          站点
        </BreadcrumbItem>
        <BreadcrumbItem current>调度记录</BreadcrumbItem>
      </Breadcrumb>
      <p class="hint">
        `to` 交给自定义链接组件，`id`、`data-*`、ARIA 和事件留在外层 `li`；
        `href` 与 `as` 同时给时 `as` 优先。
      </p>
    </section>

    <section>
      <h3>窄容器里换行</h3>
      <div class="narrow">
        <Breadcrumb>
          <BreadcrumbItem href="#archive">档案</BreadcrumbItem>
          <BreadcrumbItem href="#region">第七勘探区</BreadcrumbItem>
          <BreadcrumbItem href="#station">管廊站点</BreadcrumbItem>
          <BreadcrumbItem current>测绘记录</BreadcrumbItem>
        </Breadcrumb>
      </div>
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
/* 和参考故事的 w-56（14rem，含内边距）一致，专看换行 */
.narrow {
  width: 14rem;
  padding: 0.75rem;
  border: 1px dashed var(--ef-line-strong);
}
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
