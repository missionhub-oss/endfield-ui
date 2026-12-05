<script setup lang="ts">
/*
 * SideRailGroup 演示：展开时的 // 小标题、收起时的短线，以及首组不画线。
 */
import { ref } from "vue";
import SideRail from "./SideRail.vue";
import SideRailGroup from "./SideRailGroup.vue";
import SideRailItem from "./SideRailItem.vue";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { StatusInfo } from "../../icons/StatusInfo";

const collapsed = ref(false);
</script>

<template>
  <div class="demo">
    <section>
      <h3>分组：展开与收起</h3>
      <div class="rail-frame" :class="{ 'rail-frame--narrow': collapsed }">
        <SideRail aria-label="分组演示" :collapsed="collapsed">
          <!-- 首组：收起时前面不画线 -->
          <SideRailGroup label="作业">
            <SideRailItem href="#dispatch">
              <template #icon><CalendarIcon /></template>
              调度
            </SideRailItem>
            <SideRailItem href="#archive">
              <template #icon><Lock /></template>
              档案
            </SideRailItem>
          </SideRailGroup>

          <!-- 第二组：收起时和上一组之间留 8px，并画一条 24 × 1px 短线 -->
          <SideRailGroup label="系统">
            <SideRailItem href="#overview">
              <template #icon><Crosshair /></template>
              总览
            </SideRailItem>
            <SideRailItem href="#settings">
              <template #icon><StatusInfo /></template>
              设置
            </SideRailItem>
          </SideRailGroup>
        </SideRail>
      </div>
      <button type="button" class="toggle" @click="collapsed = !collapsed">
        {{ collapsed ? "展开侧轨" : "收起侧轨" }}
      </button>
      <p class="hint">
        收起时小标题换成一条短线，第一组不画；子列表仍然有名称，读屏听到的是
        “作业”“系统”两个有名字的列表。
      </p>
    </section>

    <section>
      <h3>只有一组</h3>
      <div class="rail-frame rail-frame--short">
        <SideRail aria-label="单组演示" collapsed>
          <SideRailGroup label="采样">
            <SideRailItem href="#overview">
              <template #icon><Crosshair /></template>
              总览
            </SideRailItem>
          </SideRailGroup>
        </SideRail>
      </div>
      <p class="hint">唯一的一组就是首组，收起时没有那条短线。</p>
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
  height: 12rem;
  overflow: hidden;
  border: 1px solid var(--ef-line);
  transition: width var(--ef-duration-base) var(--ef-ease-standard);
}
.rail-frame--narrow { width: 4rem; }
.rail-frame--short { height: 7rem; }
.toggle {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
}
.hint { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
