<script setup lang="ts">
/*
 * Tooltip 演示：四个方向、工具栏共享延迟、补充说明、无三角与禁用。
 * 演示页会自动发现这个文件。
 */
import Tooltip from "./Tooltip.vue";
import TooltipProvider from "./TooltipProvider.vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import Kbd from "../display/Kbd.vue";
import Toolbar from "../display/Toolbar.vue";
import ToolbarButton from "../display/ToolbarButton.vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { Lock } from "../../icons/Lock";
import { Minus } from "../../icons/Minus";
import { Plus } from "../../icons/Plus";

const sides = ["top", "right", "bottom", "left"] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>四个方向（常驻）</h3>
      <!-- 参考是两列 grid：横向 12rem、纵向 4rem -->
      <div class="grid grid--sides">
        <Tooltip
          v-for="side in sides"
          :key="side"
          open
          :side="side"
          :content="`出现在 ${side}`"
        >
          <Button variant="light" size="sm">{{ side }}</Button>
        </Tooltip>
      </div>
    </section>

    <section>
      <h3>工具栏：相邻的提示共用延迟</h3>
      <TooltipProvider>
        <!-- 参考工具栏 gap 是 0.25rem（4px），不换行 -->
        <div class="row row--toolbar">
          <Tooltip content="上一条">
            <IconButton aria-label="上一条"><ChevronLeft /></IconButton>
          </Tooltip>
          <Tooltip content="下一条">
            <IconButton aria-label="下一条"><ChevronRight /></IconButton>
          </Tooltip>
          <Tooltip content="缩小">
            <IconButton aria-label="缩小"><Minus /></IconButton>
          </Tooltip>
          <Tooltip content="放大">
            <IconButton aria-label="放大"><Plus /></IconButton>
          </Tooltip>
        </div>
      </TooltipProvider>
    </section>

    <section>
      <h3>补充说明（常驻）</h3>
      <!-- 参考 gap 是 2rem -->
      <div class="row row--notes">
        <Tooltip open>
          <template #content>
            锁定后不会被批量销毁 <Kbd size="sm">L</Kbd>
          </template>
          <IconButton aria-label="锁定"><Lock /></IconButton>
        </Tooltip>
        <Tooltip
          open
          side="bottom"
          content="提示只放一句话。再长就该换成提示条，或者直接写在页面上——触屏上没有悬停，看不到它。"
        >
          <Button variant="text">一段很长的说明</Button>
        </Tooltip>
      </div>
    </section>

    <section>
      <h3>无三角与禁用</h3>
      <div class="row">
        <Tooltip open :arrow="false" content="紧贴触发元素">
          <Button variant="light" size="sm">无三角</Button>
        </Tooltip>
        <Tooltip disabled content="不会出现">
          <Button variant="light" size="sm" disabled>禁用</Button>
        </Tooltip>
      </div>
    </section>

    <section>
      <h3>ToolbarButton：提示与 ariaLabel 一字不差时不重复关联</h3>
      <!-- 用 ToolbarButton 的 ariaLabel prop 演示：提示文本与可访问名一致，应去掉 aria-describedby -->
      <Toolbar ariaLabel="内容工具">
        <Tooltip content="添加一行">
          <ToolbarButton ariaLabel="添加一行">
            <template #icon><Plus /></template>
          </ToolbarButton>
        </Tooltip>
      </Toolbar>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
/* 工具栏保持一行，缝宽跟参考的 gap-1 */
.row--toolbar { flex-wrap: nowrap; gap: 0.25rem; }
.row--notes { gap: 2rem; }
/* 四方向：两列，横向 12rem、纵向 4rem，居中 */
.grid--sides {
  display: grid;
  grid-template-columns: repeat(2, max-content);
  align-items: center;
  justify-content: center;
  gap: 4rem 12rem;
}
</style>
