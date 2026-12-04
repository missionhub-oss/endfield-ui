<script setup lang="ts">
/*
 * Toolbar 演示：默认、两档尺寸、描边、开关钮、菜单与文字提示、禁用状态、竖排、链接、窄容器换行。
 * 图标全部来自库里的基础图标，文案全部虚构。
 */
import { computed, ref } from "vue";
import { ArrowCorner } from "../../icons/ArrowCorner";
import { ChevronDown } from "../../icons/ChevronDown";
import { Crosshair } from "../../icons/Crosshair";
import { Minus } from "../../icons/Minus";
import { Plus } from "../../icons/Plus";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";
import DropdownMenu from "../overlay/DropdownMenu.vue";
import DropdownMenuItem from "../overlay/DropdownMenuItem.vue";
import DropdownMenuSeparator from "../overlay/DropdownMenuSeparator.vue";
import Tooltip from "../overlay/Tooltip.vue";
import Toolbar from "./Toolbar.vue";
import ToolbarButton from "./ToolbarButton.vue";
import ToolbarGroup from "./ToolbarGroup.vue";
import ToolbarSeparator from "./ToolbarSeparator.vue";
import ToolbarToggle from "./ToolbarToggle.vue";
import ToolbarToggleGroup from "./ToolbarToggleGroup.vue";

const density = ref(["md"]);
const layers = ref(["route", "beacon"]);
const ruled = ref(false);
const last = ref("还没点");

const status = computed(
  () =>
    `// 行高 ${density.value.join("、") || "没选"}　图层 ${
      layers.value.join("、") || "没选"
    }　加重线 ${ruled.value ? "开" : "关"}`,
);
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <Toolbar ariaLabel="表格工具">
        <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
          <ToolbarToggle value="md">标准</ToolbarToggle>
          <ToolbarToggle value="sm">紧凑</ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarToggle aria-label="每五行加重一条线">
          <template #icon><Crosshair /></template>
        </ToolbarToggle>
        <ToolbarButton ariaLabel="全部展开">
          <template #icon><ChevronDown /></template>
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="last = '打印'">打印</ToolbarButton>
      </Toolbar>
    </section>

    <section>
      <h3>两档尺寸</h3>
      <div class="stack">
        <Toolbar ariaLabel="单据工具（sm）" size="sm">
          <ToolbarButton>复制链接</ToolbarButton>
          <ToolbarButton>打印单据</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarToggle default-pressed>
            <template #icon><Crosshair /></template>
            加重线
          </ToolbarToggle>
          <ToolbarButton>
            <template #icon><Upload /></template>
            导出
          </ToolbarButton>
        </Toolbar>

        <Toolbar ariaLabel="单据工具（md）">
          <ToolbarButton>复制链接</ToolbarButton>
          <ToolbarButton>打印单据</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarToggle default-pressed>
            <template #icon><Crosshair /></template>
            加重线
          </ToolbarToggle>
          <ToolbarButton>
            <template #icon><Upload /></template>
            导出
          </ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section>
      <h3>描边（放在凹陷底色的区域里）</h3>
      <div class="sunken">
        <Toolbar ariaLabel="表格工具" variant="outline">
          <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
            <ToolbarToggle value="md">标准</ToolbarToggle>
            <ToolbarToggle value="sm">紧凑</ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton ariaLabel="导出">
            <template #icon><Upload /></template>
          </ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section>
      <h3>开关钮：单个、一组只按一个、一组按几个</h3>
      <Toolbar ariaLabel="显示">
        <!-- 默认同时只按下一个；再点一次弹起来，可以一个都不按 -->
        <ToolbarToggleGroup v-model="density" aria-label="行高">
          <ToolbarToggle value="md">标准</ToolbarToggle>
          <ToolbarToggle value="sm">紧凑</ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <!-- multiple：可以同时按下几个 -->
        <ToolbarToggleGroup v-model="layers" aria-label="图层" multiple>
          <ToolbarToggle value="route" aria-label="路线">
            <template #icon><ArrowCorner /></template>
          </ToolbarToggle>
          <ToolbarToggle value="beacon" aria-label="信标">
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
          <ToolbarToggle value="contour" aria-label="等高线">
            <template #icon><Minus /></template>
          </ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <!-- 单独的一个开关钮 -->
        <ToolbarToggle
          :pressed="ruled"
          @update:pressed="ruled = $event"
        >
          <template #icon><Crosshair /></template>
          加重线
        </ToolbarToggle>
      </Toolbar>
      <p class="status" role="status">{{ status }}</p>
    </section>

    <section>
      <h3>和菜单、文字提示一起用</h3>
      <Toolbar ariaLabel="单据工具">
        <Tooltip content="添加一行">
          <ToolbarButton ariaLabel="添加一行" @click="last = '添加一行'">
            <template #icon><Plus /></template>
          </ToolbarButton>
        </Tooltip>
        <ToolbarButton @click="last = '打印'">打印</ToolbarButton>
        <ToolbarSeparator />
        <!-- 菜单的触发钮也是工具栏里的一项：方向键走得到，开着的时候保持按下的样子 -->
        <DropdownMenu>
          <template #trigger>
            <ToolbarButton>
              <template #icon><Upload /></template>
              导出
            </ToolbarButton>
          </template>
          <DropdownMenuItem @click="last = '导出为表格'">
            导出为表格
          </DropdownMenuItem>
          <DropdownMenuItem @click="last = '导出为文本'">
            导出为文本
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem @click="last = '只导出选中的'">
            只导出选中的
          </DropdownMenuItem>
        </DropdownMenu>
      </Toolbar>
    </section>

    <section>
      <h3>状态：禁用一个、禁用一组、整条禁用</h3>
      <div class="stack">
        <Toolbar ariaLabel="禁用一个">
          <ToolbarButton>打印</ToolbarButton>
          <ToolbarButton disabled>
            <template #icon><Upload /></template>
            导出
          </ToolbarButton>
          <ToolbarToggle aria-label="加重线" default-pressed>
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
        </Toolbar>

        <Toolbar ariaLabel="禁用一组">
          <ToolbarGroup aria-label="单据" disabled>
            <ToolbarButton>打印</ToolbarButton>
            <ToolbarButton>
              <template #icon><Upload /></template>
              导出
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarToggle aria-label="加重线">
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
        </Toolbar>

        <Toolbar ariaLabel="整条禁用" disabled>
          <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
            <ToolbarToggle value="md">标准</ToolbarToggle>
            <ToolbarToggle value="sm">紧凑</ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton>打印</ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section>
      <h3>竖排</h3>
      <Toolbar ariaLabel="地图工具" orientation="vertical">
        <ToolbarButton ariaLabel="放大">
          <template #icon><Plus /></template>
        </ToolbarButton>
        <ToolbarButton ariaLabel="缩小">
          <template #icon><Minus /></template>
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarToggleGroup aria-label="图层" multiple :default-value="['route']">
          <ToolbarToggle value="route" aria-label="路线">
            <template #icon><ArrowCorner /></template>
          </ToolbarToggle>
          <ToolbarToggle value="beacon" aria-label="信标">
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
          <ToolbarToggle value="contour" aria-label="等高线">
            <template #icon><Minus /></template>
          </ToolbarToggle>
        </ToolbarToggleGroup>
      </Toolbar>
    </section>

    <section>
      <h3>链接形态</h3>
      <Toolbar ariaLabel="单据工具">
        <ToolbarButton>打印</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton href="#toolbar-archive" @click="last = '去档案'">
          去档案
        </ToolbarButton>
        <ToolbarButton href="#toolbar-help" ariaLabel="帮助">
          <template #icon><StatusInfo /></template>
        </ToolbarButton>
        <ToolbarButton href="#toolbar-closed" disabled>
          旧版入口
        </ToolbarButton>
      </Toolbar>
    </section>

    <section>
      <h3>窄容器里换行</h3>
      <div class="narrow">
        <Toolbar ariaLabel="表格工具">
          <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
            <ToolbarToggle value="md">标准</ToolbarToggle>
            <ToolbarToggle value="sm">紧凑</ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton>打印</ToolbarButton>
          <ToolbarButton>
            <template #icon><Upload /></template>
            导出
          </ToolbarButton>
          <ToolbarButton>复制链接</ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <p class="status" role="status">{{ `// 最近动作：${last}` }}</p>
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
.stack {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}
.sunken {
  display: flex;
  align-items: flex-end;
  gap: 1rem;
  padding: 1rem;
  background: var(--ef-surface-sunken);
}
.narrow {
  width: 14rem;
  padding: 0.75rem;
  border: 1px dashed var(--ef-line-strong);
}
.status {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
