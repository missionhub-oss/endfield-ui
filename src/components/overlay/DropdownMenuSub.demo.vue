<script setup lang="ts">
/*
 * DropdownMenuSub 演示：普通子菜单、图标、禁用触发行、默认打开与 strong 子面板。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import { Upload } from "../../icons/Upload";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";

const mounted = ref(false);
const run = ref(0);

/* default-open 只在挂载时生效；每次点按钮重新挂一次 */
function openPreview() {
  run.value += 1;
  mounted.value = true;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>普通子菜单与图标</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light">文件</Button>
        </template>
        <DropdownMenuSub label="导出为">
          <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
          <DropdownMenuItem>纯文本</DropdownMenuItem>
          <DropdownMenuItem disabled>打印版</DropdownMenuItem>
        </DropdownMenuSub>
        <DropdownMenuSub label="上传" :icon-start="Upload">
          <DropdownMenuItem>从本地选择</DropdownMenuItem>
          <DropdownMenuItem>从链接导入</DropdownMenuItem>
        </DropdownMenuSub>
      </DropdownMenu>
      <p class="note">Esc 只收起子菜单这一级，主菜单留着；方向键在子项之间循环，禁用项也走得到。</p>
    </section>

    <section>
      <h3>禁用触发行</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light" size="sm">禁用子菜单</Button>
        </template>
        <DropdownMenuItem>复制一份</DropdownMenuItem>
        <DropdownMenuSub label="导出为" disabled>
          <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
        </DropdownMenuSub>
      </DropdownMenu>
      <p class="note">触发行保留 data-disabled / aria-disabled；键盘停上去仍有 5% 底。</p>
    </section>

    <section>
      <h3>默认打开：strong 子面板</h3>
      <Button variant="light" size="sm" @click="openPreview">打开</Button>
      <DropdownMenu v-if="mounted" :key="run" default-open variant="strong">
        <template #trigger>
          <Button variant="light">视图</Button>
        </template>
        <DropdownMenuSub label="导出为">
          <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
          <DropdownMenuItem>纯文本</DropdownMenuItem>
        </DropdownMenuSub>
      </DropdownMenu>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; max-width: 24rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
