<script setup lang="ts">
/*
 * ToolbarGroup 演示：默认成组、整组禁用、竖排组、用 class 改间距、窄容器换行。
 * 组本身不画线；要分开看就在组和组之间放 ToolbarSeparator。文案全部虚构。
 */
import { Minus } from "../../icons/Minus";
import { Plus } from "../../icons/Plus";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";
import Toolbar from "./Toolbar.vue";
import ToolbarButton from "./ToolbarButton.vue";
import ToolbarGroup from "./ToolbarGroup.vue";
import ToolbarSeparator from "./ToolbarSeparator.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认：两组之间放分隔线</h3>
      <Toolbar ariaLabel="表格工具">
        <ToolbarGroup aria-label="单据">
          <ToolbarButton>打印</ToolbarButton>
          <ToolbarButton>
            <template #icon><Upload /></template>
            导出
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="链接">
          <ToolbarButton href="#group-archive">去档案</ToolbarButton>
          <ToolbarButton href="#group-help" ariaLabel="帮助">
            <template #icon><StatusInfo /></template>
          </ToolbarButton>
        </ToolbarGroup>
      </Toolbar>
    </section>

    <section>
      <h3>整组禁用：链接仍可用</h3>
      <Toolbar ariaLabel="禁用一组">
        <ToolbarGroup aria-label="单据" disabled>
          <ToolbarButton>打印</ToolbarButton>
          <ToolbarButton>
            <template #icon><Upload /></template>
            导出
          </ToolbarButton>
          <ToolbarButton href="#group-archive-open">去档案</ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarButton>复制链接</ToolbarButton>
      </Toolbar>
    </section>

    <section>
      <h3>竖排</h3>
      <Toolbar ariaLabel="地图工具" orientation="vertical">
        <ToolbarGroup aria-label="缩放">
          <ToolbarButton ariaLabel="放大">
            <template #icon><Plus /></template>
          </ToolbarButton>
          <ToolbarButton ariaLabel="缩小">
            <template #icon><Minus /></template>
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="图层">
          <ToolbarButton>路线</ToolbarButton>
          <ToolbarButton>信标</ToolbarButton>
        </ToolbarGroup>
      </Toolbar>
    </section>

    <section>
      <h3>用 class 改间距</h3>
      <!-- 默认 gap 在 @layer components 里，使用方 class 写在层外就能盖过 -->
      <Toolbar ariaLabel="大间距">
        <ToolbarGroup aria-label="单据" class="wide-gap">
          <ToolbarButton>打印</ToolbarButton>
          <ToolbarButton>导出</ToolbarButton>
        </ToolbarGroup>
      </Toolbar>
    </section>

    <section>
      <h3>窄容器里组内换行</h3>
      <div class="narrow">
        <Toolbar ariaLabel="表格工具">
          <ToolbarGroup aria-label="单据">
            <ToolbarButton>打印</ToolbarButton>
            <ToolbarButton>导出</ToolbarButton>
            <ToolbarButton>复制链接</ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
      </div>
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
  justify-items: start;
  gap: 0.75rem;
}
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.narrow {
  width: 11rem;
  padding: 0.75rem;
  border: 1px dashed var(--ef-line-strong);
}
/* 演示"层外 class 能盖过默认 gap"；同时说明默认 gap 是 2px */
.wide-gap {
  gap: 1rem;
}
</style>
