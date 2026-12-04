<script setup lang="ts">
/*
 * Toolbar 演示：默认、两档尺寸、描边、开关钮、禁用状态、竖排、链接、窄容器换行。
 * 图标全部来自库里的基础图标，文案全部虚构。
 */
import { computed, ref } from "vue";
import { ArrowRight } from "../../icons/ArrowRight";
import { Check } from "../../icons/Check";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { Menu } from "../../icons/Menu";
import { Minus } from "../../icons/Minus";
import { Plus } from "../../icons/Plus";
import { Upload } from "../../icons/Upload";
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
      <Toolbar aria-label="表格工具">
        <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
          <ToolbarToggle value="md">
            <template #icon><Menu /></template>
            标准
          </ToolbarToggle>
          <ToolbarToggle value="sm">
            <template #icon><Menu /></template>
            紧凑
          </ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarToggle aria-label="每五行加重一条线">
          <template #icon><Crosshair /></template>
        </ToolbarToggle>
        <ToolbarButton aria-label="全部展开">
          <template #icon><ArrowRight /></template>
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="last = '打印'">
          <template #icon><Upload /></template>
          打印
        </ToolbarButton>
      </Toolbar>
    </section>

    <section>
      <h3>两档尺寸</h3>
      <div class="stack">
        <Toolbar aria-label="单据工具（sm）" size="sm">
          <ToolbarButton aria-label="复制链接">
            <template #icon><ArrowRight /></template>
          </ToolbarButton>
          <ToolbarButton aria-label="打印单据">
            <template #icon><Upload /></template>
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarToggle default-pressed>
            <template #icon><Crosshair /></template>
            加重线
          </ToolbarToggle>
          <ToolbarButton>
            <template #icon><Check /></template>
            导出
          </ToolbarButton>
        </Toolbar>

        <Toolbar aria-label="单据工具（md）">
          <ToolbarButton aria-label="复制链接">
            <template #icon><ArrowRight /></template>
          </ToolbarButton>
          <ToolbarButton aria-label="打印单据">
            <template #icon><Upload /></template>
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarToggle default-pressed>
            <template #icon><Crosshair /></template>
            加重线
          </ToolbarToggle>
          <ToolbarButton>
            <template #icon><Check /></template>
            导出
          </ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section>
      <h3>描边（放在凹陷底色的区域里）</h3>
      <div class="sunken">
        <Toolbar aria-label="表格工具" variant="outline">
          <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
            <ToolbarToggle value="md">标准</ToolbarToggle>
            <ToolbarToggle value="sm">紧凑</ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton aria-label="导出">
            <template #icon><Upload /></template>
          </ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section>
      <h3>开关钮：单个、一组只按一个、一组按几个</h3>
      <Toolbar aria-label="显示">
        <!-- 默认同时只按下一个；再点一次弹起来，可以一个都不按 -->
        <ToolbarToggleGroup v-model="density" aria-label="行高">
          <ToolbarToggle value="md">标准</ToolbarToggle>
          <ToolbarToggle value="sm">紧凑</ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <!-- multiple：可以同时按下几个 -->
        <ToolbarToggleGroup v-model="layers" aria-label="图层" multiple>
          <ToolbarToggle value="route" aria-label="路线">
            <template #icon><ArrowRight /></template>
          </ToolbarToggle>
          <ToolbarToggle value="beacon" aria-label="信标">
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
          <ToolbarToggle value="contour" aria-label="等高线">
            <template #icon><Menu /></template>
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
      <p class="status">{{ status }}</p>
    </section>

    <section>
      <h3>状态：禁用一个、禁用一组、整条禁用</h3>
      <div class="stack">
        <Toolbar aria-label="禁用一个">
          <ToolbarButton>
            <template #icon><Upload /></template>
            打印
          </ToolbarButton>
          <ToolbarButton disabled>
            <template #icon><Check /></template>
            导出
          </ToolbarButton>
          <ToolbarToggle aria-label="加重线" default-pressed>
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
        </Toolbar>

        <Toolbar aria-label="禁用一组">
          <ToolbarGroup aria-label="单据" disabled>
            <ToolbarButton>
              <template #icon><Upload /></template>
              打印
            </ToolbarButton>
            <ToolbarButton>
              <template #icon><Check /></template>
              导出
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarToggle aria-label="加重线">
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
        </Toolbar>

        <Toolbar aria-label="整条禁用" disabled>
          <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
            <ToolbarToggle value="md">标准</ToolbarToggle>
            <ToolbarToggle value="sm">紧凑</ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton>
            <template #icon><Upload /></template>
            打印
          </ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section>
      <h3>竖排</h3>
      <Toolbar aria-label="地图工具" orientation="vertical">
        <ToolbarButton aria-label="放大">
          <template #icon><Plus /></template>
        </ToolbarButton>
        <ToolbarButton aria-label="缩小">
          <template #icon><Minus /></template>
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarToggleGroup aria-label="图层" multiple :default-value="['route']">
          <ToolbarToggle value="route" aria-label="路线">
            <template #icon><ArrowRight /></template>
          </ToolbarToggle>
          <ToolbarToggle value="beacon" aria-label="信标">
            <template #icon><Crosshair /></template>
          </ToolbarToggle>
          <ToolbarToggle value="contour" aria-label="等高线">
            <template #icon><Menu /></template>
          </ToolbarToggle>
        </ToolbarToggleGroup>
      </Toolbar>
    </section>

    <section>
      <h3>链接形态</h3>
      <Toolbar aria-label="单据工具">
        <ToolbarButton>
          <template #icon><Upload /></template>
          打印
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton href="#toolbar-archive" @click="last = '去档案'">
          去档案
        </ToolbarButton>
        <ToolbarButton href="#toolbar-help" aria-label="帮助">
          <template #icon><ArrowRight /></template>
        </ToolbarButton>
        <ToolbarButton href="#toolbar-closed" disabled>
          旧版入口
        </ToolbarButton>
      </Toolbar>
    </section>

    <section>
      <h3>窄容器里换行</h3>
      <div class="narrow">
        <Toolbar aria-label="表格工具">
          <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
            <ToolbarToggle value="md">标准</ToolbarToggle>
            <ToolbarToggle value="sm">紧凑</ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton>
            <template #icon><Upload /></template>
            打印
          </ToolbarButton>
          <ToolbarButton>
            <template #icon><Check /></template>
            导出
          </ToolbarButton>
          <ToolbarButton>
            <template #icon><Lock /></template>
            复制链接
          </ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <p class="status">{{ `// 最近动作：${last}` }}</p>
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
