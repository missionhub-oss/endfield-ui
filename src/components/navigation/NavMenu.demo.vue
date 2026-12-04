<script setup lang="ts">
/*
 * NavMenu 演示：全屏菜单、当前项、工具带、底部主行动块、镂空巨字。
 * 点菜单钮打开；栏目逐条从左入场，焦点先落在第一项。
 */
import { ref } from "vue";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { Menu } from "../../icons/Menu";
import { Upload } from "../../icons/Upload";
import IconButton from "../action/IconButton.vue";
import NavAction from "./NavAction.vue";
import NavMenu from "./NavMenu.vue";
import NavMenuItem from "./NavMenuItem.vue";

const open = ref(false);
const current = ref("overview");

function go(key: string) {
  current.value = key;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>全屏菜单</h3>
      <p class="note">
        点菜单钮打开。当前项整条变黄；点一个栏目会关菜单，点“切换语言”不关。
      </p>

      <NavMenu v-model:open="open" title="菜单" ghost="Seventh">
        <template #trigger>
          <IconButton aria-label="打开菜单">
            <Menu />
            <span class="sr-only">打开菜单</span>
          </IconButton>
        </template>

        <template #brand>
          <span class="brand">
            <span class="brand-mark" aria-hidden="true" />
            第七勘探队
          </span>
        </template>

        <template #tools>
          <IconButton aria-label="切换主题">
            <Crosshair />
            <span class="sr-only">切换主题</span>
          </IconButton>
          <IconButton aria-label="分享">
            <Upload />
            <span class="sr-only">分享</span>
          </IconButton>
        </template>

        <NavMenuItem
          :current="current === 'overview'"
          href="#overview"
          @click="go('overview')"
        >
          <template #icon><Crosshair /></template>
          总览
        </NavMenuItem>
        <NavMenuItem
          :current="current === 'dispatch'"
          href="#dispatch"
          @click="go('dispatch')"
        >
          <template #icon><Upload /></template>
          调度
        </NavMenuItem>
        <NavMenuItem
          :current="current === 'archive'"
          href="#archive"
          @click="go('archive')"
        >
          <template #icon><Lock /></template>
          档案
        </NavMenuItem>
        <NavMenuItem :close-on-click="false" @click="() => {}">
          切换语言
        </NavMenuItem>
        <NavMenuItem href="#settings" disabled>设置</NavMenuItem>

        <template #footer>
          <NavAction href="#console">前往控制台</NavAction>
          <NavAction href="#help">帮助与支持</NavAction>
        </template>
      </NavMenu>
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
.note { margin: 0; max-width: 40rem; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.brand { display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 700; }
.brand-mark { width: 0.875rem; height: 0.875rem; background: var(--ef-signal); rotate: 45deg; }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
