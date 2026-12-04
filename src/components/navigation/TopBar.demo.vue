<script setup lang="ts">
/*
 * TopBar 演示：标志、标题、工具、主行动、菜单钮，吸顶与窄屏全屏菜单。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import TopBar from "./TopBar.vue";
import { Close } from "../../icons/Close";
import { Menu } from "../../icons/Menu";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";

const menuOpen = ref(false);
const sections = ["总览", "调度", "档案", "仓库", "设置"];
</script>

<template>
  <div class="demo">
    <section>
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
            <Button variant="action" size="sm">控制台</Button>
          </template>
          <template #menu>
            <IconButton aria-label="打开菜单" @click="menuOpen = true"><Menu /></IconButton>
          </template>
        </TopBar>
        <div class="content">
          <p>往下滚，顶栏留在原处。</p>
          <div v-for="width in [72, 56, 64, 40, 68, 52, 60, 44]" :key="width" class="line" :style="{ width: `${width}%` }" />
        </div>
      </div>
    </section>

    <section>
      <h3>只有标志与标题</h3>
      <TopBar>
        <template #brand><span class="brand__mark" aria-hidden="true">▛</span></template>
        <span class="page-title">档案</span>
      </TopBar>
    </section>

    <!-- 演示遮罩：全屏菜单是导航零件那一组的组件，这里用普通 HTML 表示位置 -->
    <Teleport to="body">
      <div v-if="menuOpen" class="mock-menu" role="dialog" aria-modal="true" aria-label="菜单">
        <div class="mock-menu__bar">
          <span class="brand__mark" aria-hidden="true">▛</span>
          <IconButton aria-label="关闭菜单" @click="menuOpen = false"><Close /></IconButton>
        </div>
        <nav class="mock-menu__nav" aria-label="主导航">
          <a
            v-for="(section, position) in sections"
            :key="section"
            class="mock-menu__item"
            :class="{ 'is-current': position === 1 }"
            href="#menu"
            :aria-current="position === 1 ? 'page' : undefined"
            @click="menuOpen = false"
          >
            {{ section }}
          </a>
        </nav>
        <div class="mock-menu__footer">
          <Button variant="action" block @click="menuOpen = false">前往控制台</Button>
        </div>
      </div>
    </Teleport>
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
.brand__mark { color: var(--ef-accent-ink); font-size: var(--ef-text-xl); line-height: 1; }
.page-title { font-weight: 700; }
.content { display: grid; gap: 0.75rem; padding: 1.5rem; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.line { height: 1rem; background: var(--ef-surface-muted); }
.mock-menu {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
  background: var(--ef-surface);
  color: var(--ef-ink);
}
.mock-menu__bar { display: flex; align-items: center; justify-content: space-between; }
.mock-menu__nav { display: grid; gap: 0.25rem; }
.mock-menu__item {
  display: flex;
  align-items: center;
  height: 3.5rem;
  padding-inline: 1rem;
  background: var(--ef-surface-sunken);
  color: var(--ef-ink);
  font-weight: 500;
  text-decoration: none;
}
.mock-menu__item.is-current { background: var(--ef-action); color: var(--ef-on-action); font-weight: 700; }
.mock-menu__footer { margin-top: auto; }
</style>
