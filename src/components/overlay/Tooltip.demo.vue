<script setup lang="ts">
/*
 * Tooltip 演示：四个方向、工具栏共享延迟、补充说明、长文与无三角。
 * 演示页会自动发现这个文件。
 */
import Tooltip from "./Tooltip.vue";
import TooltipProvider from "./TooltipProvider.vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import Kbd from "../display/Kbd.vue";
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
      <h3>四个方向</h3>
      <div class="row row--wide">
        <Tooltip
          v-for="side in sides"
          :key="side"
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
        <div class="row">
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
      <h3>补充说明</h3>
      <div class="row">
        <Tooltip content="锁定后不会被批量销毁">
          <IconButton aria-label="锁定"><Lock /></IconButton>
        </Tooltip>
        <Tooltip side="bottom">
          <template #content>
            锁定后不会被批量销毁 <Kbd size="sm">L</Kbd>
          </template>
          <Button variant="text">带键位提示的说明</Button>
        </Tooltip>
      </div>
    </section>

    <section>
      <h3>长文与无三角</h3>
      <div class="row">
        <Tooltip
          side="bottom"
          content="提示只放一句话。再长就该换成提示条，或者直接写在页面上——触屏上没有悬停，看不到它。"
        >
          <Button variant="text">一段很长的说明</Button>
        </Tooltip>
        <Tooltip :arrow="false" content="紧贴触发元素">
          <Button variant="light" size="sm">无三角</Button>
        </Tooltip>
        <Tooltip disabled content="不会出现">
          <Button variant="light" size="sm" disabled>禁用</Button>
        </Tooltip>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.row--wide { gap: 8rem 12rem; padding: 4rem 2rem; justify-content: center; }
</style>
