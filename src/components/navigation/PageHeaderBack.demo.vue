<script setup lang="ts">
/*
 * PageHeaderBack 演示：按钮、链接、自定义链接组件、禁用。
 */
import { defineComponent, h } from "vue";
import PageHeader from "./PageHeader.vue";
import PageHeaderBack from "./PageHeaderBack.vue";

/* 模拟路由库的链接组件：真实项目里换成 RouterLink 即可 */
const DemoLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>四种写法</h3>
      <div class="row">
        <PageHeaderBack @click="() => {}" />
        <PageHeaderBack href="#archive" aria-label="返回档案" />
        <PageHeaderBack :as="DemoLink" to="#archive" aria-label="返回档案" />
        <PageHeaderBack disabled />
      </div>
    </section>

    <section>
      <h3>放进页头</h3>
      <PageHeader title="十月第二批" description="北区仓储站发出，三号管廊转运。">
        <template #back>
          <PageHeaderBack href="#archive" aria-label="返回档案" />
        </template>
      </PageHeader>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
</style>
