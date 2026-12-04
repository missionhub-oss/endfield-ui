<script setup lang="ts">
/*
 * SideRail 演示：展开、收起、分组、二级展开、当前项与窄屏换顶栏。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import SideRail from "./SideRail.vue";
import SideRailGroup from "./SideRailGroup.vue";
import SideRailItem from "./SideRailItem.vue";
import SideRailSub from "./SideRailSub.vue";
import SideRailSubItem from "./SideRailSubItem.vue";
import TopBar from "./TopBar.vue";
import { ArrowRight } from "../../icons/ArrowRight";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { Menu } from "../../icons/Menu";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";

const current = ref("people");
</script>

<template>
  <div class="demo">
    <section>
      <h3>展开与收起</h3>
      <div class="rails">
        <div class="rail-frame">
          <SideRail
            aria-label="主导航（展开）"
            style="height: 100%; position: relative"
          >
            <template #brand>
              <a class="brand" href="#home">
                <span class="brand__mark" aria-hidden="true">▛</span>
                <span class="brand__text">第七勘探队</span>
              </a>
            </template>

            <SideRailItem href="#overview">
              <template #icon><Crosshair /></template>
              总览
            </SideRailItem>
            <SideRailItem href="#dispatch" current>
              <template #icon><CalendarIcon /></template>
              调度
            </SideRailItem>
            <SideRailItem href="#depot">
              <template #icon><Upload /></template>
              仓库
              <template #end>12</template>
            </SideRailItem>

            <SideRailGroup label="作业">
              <SideRailItem href="#archive">
                <template #icon><Lock /></template>
                档案
              </SideRailItem>
              <SideRailSub label="资料" default-open>
                <template #icon><StatusInfo /></template>
                <SideRailSubItem href="#people">人员</SideRailSubItem>
                <SideRailSubItem href="#stations" end="26">站点</SideRailSubItem>
                <SideRailSubItem href="#routes" disabled>线路</SideRailSubItem>
              </SideRailSub>
            </SideRailGroup>

            <template #tools>
              <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
              <IconButton aria-label="上传档案"><Upload /></IconButton>
            </template>

            <template #action>
              <Button variant="action" block>前往控制台</Button>
            </template>

            <template #footer>
              <span>v0.1 · 第七勘探队</span>
            </template>
          </SideRail>
        </div>

        <div class="rail-frame rail-frame--narrow">
          <SideRail
            aria-label="主导航（收起）"
            collapsed
            style="height: 100%; position: relative"
          >
            <template #brand>
              <a class="brand brand--compact" href="#home" aria-label="第七勘探队">
                <span class="brand__mark" aria-hidden="true">▛</span>
              </a>
            </template>

            <SideRailItem href="#overview">
              <template #icon><Crosshair /></template>
              总览
            </SideRailItem>
            <SideRailItem href="#dispatch" current>
              <template #icon><CalendarIcon /></template>
              调度
            </SideRailItem>
            <SideRailItem href="#depot">
              <template #icon><Upload /></template>
              仓库
            </SideRailItem>

            <SideRailGroup label="作业">
              <SideRailItem href="#archive">
                <template #icon><Lock /></template>
                档案
              </SideRailItem>
              <SideRailSub label="资料">
                <template #icon><StatusInfo /></template>
                <SideRailSubItem :current="current === 'people'" href="#people">人员</SideRailSubItem>
                <SideRailSubItem :current="current === 'stations'" href="#stations" end="26">站点</SideRailSubItem>
                <SideRailSubItem href="#routes" disabled>线路</SideRailSubItem>
              </SideRailSub>
            </SideRailGroup>

            <template #tools>
              <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
              <IconButton aria-label="上传档案"><Upload /></IconButton>
            </template>

            <template #action>
              <IconButton variant="inverse" aria-label="前往控制台"><ArrowRight /></IconButton>
            </template>

            <template #footer>
              <span>0.1</span>
            </template>
          </SideRail>
        </div>
      </div>
      <p class="hint">收起时悬停或键盘聚焦到一项，栏目名从侧轨右侧浮出来；二级变成弹出的菜单。</p>
    </section>

    <section>
      <h3>窄屏：换成顶栏</h3>
      <div class="narrow-page">
        <TopBar>
          <template #brand>
            <span class="brand" aria-hidden="true">▛</span>
          </template>
          <span class="page-title">调度</span>
          <template #tools>
            <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
          </template>
          <template #menu>
            <IconButton aria-label="打开菜单"><Menu /></IconButton>
          </template>
        </TopBar>
        <div class="narrow-content">
          <p>窄屏不把侧轨压小，而是换成顶栏 + 全屏菜单。</p>
          <div class="line" style="width: 72%" />
          <div class="line" style="width: 56%" />
          <div class="line" style="width: 64%" />
        </div>
      </div>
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
.rails { display: flex; align-items: stretch; gap: 1rem; }
.rail-frame {
  position: relative;
  width: 14rem;
  height: 36rem;
  overflow: hidden;
  border: 1px solid var(--ef-line);
}
.rail-frame--narrow { width: 4rem; }
.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-ink);
  font-weight: 700;
  text-decoration: none;
}
.brand--compact { gap: 0; }
.brand__mark { color: var(--ef-accent-ink); font-size: var(--ef-text-xl); line-height: 1; }
.brand__text { white-space: nowrap; }
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.narrow-page {
  width: 24rem;
  max-width: 100%;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}
.page-title { font-weight: 700; }
.narrow-content { display: grid; gap: 0.75rem; padding: 1.5rem; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.line { height: 0.5rem; background: var(--ef-surface-muted); }
</style>
