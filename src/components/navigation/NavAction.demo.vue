<script setup lang="ts">
/*
 * NavAction 演示：三种摆法、按钮 / 链接 / 禁用、自定义图标。
 */
import { defineComponent, h } from "vue";
import NavAction from "./NavAction.vue";
import { ArrowRight } from "../../icons/ArrowRight";

/* 演示路由链接：只画一个 <a>，不引入真实路由依赖 */
const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>三种摆法</h3>
      <div class="row align-end">
        <figure>
          <NavAction>前往控制台</NavAction>
          <figcaption>inline：顶栏</figcaption>
        </figure>
        <figure class="wide">
          <NavAction layout="block">前往控制台</NavAction>
          <figcaption>block：展开的侧轨、全屏菜单底部</figcaption>
        </figure>
        <figure>
          <NavAction layout="stacked">控制台</NavAction>
          <figcaption>stacked：收起的侧轨</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>按钮、链接与禁用</h3>
      <div class="row">
        <NavAction @click="() => {}">按钮</NavAction>
        <NavAction href="#console">链接</NavAction>
        <NavAction :as="RouterLink" to="/console">路由链接</NavAction>
        <NavAction disabled>未开放</NavAction>
      </div>
    </section>

    <section>
      <h3>自定义图标</h3>
      <div class="row">
        <NavAction>
          <template #icon><ArrowRight /></template>
          前往控制台
        </NavAction>
      </div>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
.align-end { align-items: flex-end; }
figure { display: grid; gap: 0.5rem; margin: 0; }
figure.wide { width: 14rem; }
figcaption { font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
</style>
