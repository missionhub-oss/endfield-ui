<script setup lang="ts">
/*
 * TopBar 演示：标志、标题、工具、主行动、菜单钮，吸顶与窄屏全屏菜单。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { computed, ref } from "vue";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { Menu } from "../../icons/Menu";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";
import IconButton from "../action/IconButton.vue";
import NavAction from "./NavAction.vue";
import NavMenu from "./NavMenu.vue";
import NavMenuItem from "./NavMenuItem.vue";
import TopBar from "./TopBar.vue";

const sections = [
  { key: "overview", label: "总览", icon: Crosshair },
  { key: "dispatch", label: "调度", icon: CalendarIcon },
  { key: "archive", label: "档案", icon: Lock },
  { key: "depot", label: "仓库", icon: Upload },
  { key: "settings", label: "设置", icon: StatusInfo },
];

/* 当前栏目由页面记；点菜单里的栏目只改这里，菜单自己关 */
const current = ref("dispatch");
const currentLabel = computed(
  () => sections.find((section) => section.key === current.value)?.label ?? "",
);
</script>

<template>
  <div class="demo">
    <div class="block">
      <h3>基本顶栏</h3>
      <div class="frame">
        <TopBar>
          <template #brand>
            <a class="brand" href="#home">
              <span class="brand__mark" aria-hidden="true">▛</span>
              <span>第七勘探队</span>
            </a>
          </template>
          <span class="page-title">调度台</span>
          <template #tools>
            <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
            <IconButton aria-label="上传档案"><Upload /></IconButton>
          </template>
          <template #action>
            <NavAction href="#console">控制台</NavAction>
          </template>
          <template #menu>
            <NavMenu title="菜单" ghost="Seventh">
              <template #trigger>
                <IconButton aria-label="打开菜单"><Menu /></IconButton>
              </template>

              <template #brand>
                <span class="brand__mark" aria-hidden="true">▛</span>
              </template>

              <template #tools>
                <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
                <IconButton aria-label="上传档案"><Upload /></IconButton>
              </template>

              <NavMenuItem
                v-for="section in sections"
                :key="section.key"
                :href="`#${section.key}`"
                :current="current === section.key"
                @click="current = section.key"
              >
                <template #icon>
                  <component :is="section.icon" />
                </template>
                {{ section.label }}
              </NavMenuItem>

              <template #footer>
                <NavAction href="#console">前往控制台</NavAction>
              </template>
            </NavMenu>
          </template>
        </TopBar>
        <div class="content">
          <p>往下滚，顶栏留在原处。</p>
          <div
            v-for="width in [72, 56, 64, 40, 68, 52, 60, 44, 70, 48]"
            :key="width"
            class="line"
            :style="{ width: `${width}%` }"
          />
        </div>
      </div>
      <p class="status" role="status">当前栏目：{{ currentLabel }}</p>
    </div>

    <div class="block">
      <h3>只有标志与标题</h3>
      <TopBar>
        <template #brand>
          <span class="brand__mark" aria-hidden="true">▛</span>
        </template>
        <span class="page-title">档案</span>
      </TopBar>
    </div>

    <div class="block">
      <h3>毛玻璃无阴影顶栏</h3>
      <TopBar surface="frosted">
        <template #brand>
          <span class="brand__mark" aria-hidden="true">▛</span>
        </template>
        <span class="page-title">总览</span>
      </TopBar>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
.block { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.frame {
  height: 18rem;
  overflow-y: auto;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-ink);
  font-weight: 700;
  text-decoration: none;
}
.brand:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}
.brand__mark { color: var(--ef-accent-ink); font-size: var(--ef-text-xl); line-height: 1; }
.page-title { font-weight: 700; }
.content { display: grid; gap: 0.75rem; padding: 1.5rem; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.line { height: 1rem; background: var(--ef-surface-muted); }
.status { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
