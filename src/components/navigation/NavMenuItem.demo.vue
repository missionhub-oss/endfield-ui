<script setup lang="ts">
/*
 * NavMenuItem 演示：单独看一个栏目长什么样。
 * 正常使用时它放在 NavMenu 的默认插槽里；这里用普通 <ul> 装起来。
 */
import { defineComponent, h } from "vue";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { Upload } from "../../icons/Upload";
import NavMenuItem from "./NavMenuItem.vue";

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
      <h3>栏目状态</h3>
      <ul class="menu">
        <NavMenuItem href="#overview" current>
          <template #icon><Crosshair /></template>
          总览
        </NavMenuItem>
        <NavMenuItem href="#dispatch" :icon="Upload">调度</NavMenuItem>
        <NavMenuItem href="#archive">
          <template #icon><Lock /></template>
          档案
        </NavMenuItem>
        <NavMenuItem href="#settings" disabled>设置</NavMenuItem>
        <NavMenuItem :close-on-click="false" @click="() => {}">切换语言（不关菜单）</NavMenuItem>
      </ul>
      <p class="note">当前项：黄底、加粗、左缘竖条；禁用项去掉地址。</p>
    </section>

    <section>
      <h3>路由链接组件</h3>
      <ul class="menu">
        <NavMenuItem :as="DemoLink" to="#overview-route" current>
          <template #icon><Crosshair /></template>
          总览
        </NavMenuItem>
      </ul>
      <p class="note">`to` 交给自定义链接组件，不会落在外层 `li` 上。</p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; max-width: 24rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.menu { display: flex; flex-direction: column; gap: 0.25rem; padding: 1rem; background: var(--ef-surface); }
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
