<script setup lang="ts">
/*
 * SideRailItem 演示：链接 / 路由链接 / 按钮三种形态、当前与禁用、
 * 行尾补充、图标 prop，以及收起时向右浮出的栏目名。
 */
import { defineComponent, h, ref } from "vue";
import SideRail from "./SideRail.vue";
import SideRailItem from "./SideRailItem.vue";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";

const collapsed = ref(false);
const clicked = ref("还没有点击");

/*
 * 演示用的路由链接：真实项目里换成 vue-router 的 RouterLink。
 * 地址由 to 自己算，SideRailItem 不能把 href 盖成 undefined。
 */
const RouteLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: `#${props.to}` }, slots.default?.());
  },
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>链接、按钮与当前项</h3>
      <div class="rail-frame" :class="{ 'rail-frame--narrow': collapsed }">
        <SideRail aria-label="侧轨栏目" :collapsed="collapsed">
          <SideRailItem href="#overview" current>
            <template #icon><Crosshair /></template>
            总览
          </SideRailItem>
          <SideRailItem href="#dispatch">
            <template #icon><CalendarIcon /></template>
            调度
            <template #end>12</template>
          </SideRailItem>
          <!-- 禁用：去掉地址，保留链接角色和 aria-disabled -->
          <SideRailItem href="#depot" disabled>
            <template #icon><Upload /></template>
            仓库
          </SideRailItem>
          <!-- 当前 + 禁用：短竖条仍标位置，文字退回禁用色 -->
          <SideRailItem href="#archive" current disabled>
            <template #icon><Lock /></template>
            档案
          </SideRailItem>
          <!-- 没有 href、没有 as：渲染成按钮 -->
          <SideRailItem :icon="StatusInfo" @click="clicked = '设置被点了'">
            设置
          </SideRailItem>
        </SideRail>
      </div>
      <button type="button" class="toggle" @click="collapsed = !collapsed">
        {{ collapsed ? "展开侧轨" : "收起侧轨" }}
      </button>
      <p class="hint">
        {{ clicked }}。收起后悬停或 Tab 到某一项，栏目名从右侧浮出来；浮层只给眼睛看，
        读屏读到的仍是行内的名称，不会读两遍。
      </p>
    </section>

    <section>
      <h3>交给路由库</h3>
      <div class="rail-frame rail-frame--short">
        <SideRail aria-label="路由链接栏目">
          <SideRailItem :as="RouteLink" to="/archive/people" current>
            <template #icon><Lock /></template>
            人员
          </SideRailItem>
          <SideRailItem :as="RouteLink" to="/archive/stations">
            <template #icon><StatusInfo /></template>
            站点
          </SideRailItem>
        </SideRail>
      </div>
      <p class="hint">
        只写 to、不写 href：地址由路由组件自己算，指针和右键菜单里都是真实地址。
      </p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; justify-items: start; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.rail-frame {
  width: 14rem;
  height: 22rem;
  overflow: hidden;
  border: 1px solid var(--ef-line);
  transition: width var(--ef-duration-base) var(--ef-ease-standard);
}
.rail-frame--narrow { width: 4rem; }
.rail-frame--short { height: 8rem; }
.toggle {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
}
.hint { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
