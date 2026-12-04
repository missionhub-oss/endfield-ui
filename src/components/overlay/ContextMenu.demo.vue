<script setup lang="ts">
/*
 * ContextMenu 演示：普通面板、固定深色面板，以及带复选/子菜单/危险项的完整菜单。
 */
import { ref } from "vue";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuGroup from "./DropdownMenuGroup.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";
import Kbd from "../display/Kbd.vue";
import { Lock } from "../../icons/Lock";
import { Plus } from "../../icons/Plus";

const pinned = ref(false);
const last = ref("还没有操作");

function run(message: string) {
  last.value = message;
}

function onPinned(value: boolean) {
  pinned.value = value;
  run(value ? "已置顶" : "已取消置顶");
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>在这块区域上点右键</h3>
      <ContextMenu>
        <template #trigger>
          <div
            class="area"
            data-test="area"
            tabindex="0"
            aria-haspopup="menu"
            aria-label="物资详情，按 Shift+F10 打开菜单"
          >
            在这块区域上点右键
            <span class="area__hint">菜单只是捷径，页面上的操作另有入口</span>
          </div>
        </template>
        <DropdownMenuGroup label="条目">
          <DropdownMenuItem @click="run('复制了一份')">
            <template #icon-start><Plus /></template>
            复制一份
          </DropdownMenuItem>
          <DropdownMenuItem @click="run('已锁定')">
            <template #icon-start><Lock /></template>
            锁定
            <template #end><Kbd size="sm">L</Kbd></template>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>移动到…</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          :model-value="pinned"
          @update:model-value="onPinned"
        >
          置顶
        </DropdownMenuCheckboxItem>
        <DropdownMenuSub label="改派到">
          <DropdownMenuItem @click="run('改派到北区')">北区</DropdownMenuItem>
          <DropdownMenuItem @click="run('改派到南岸')">南岸</DropdownMenuItem>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger" @click="run('已撤回')">撤回</DropdownMenuItem>
      </ContextMenu>
    </section>

    <section>
      <h3>固定深色的面板</h3>
      <ContextMenu variant="strong">
        <template #trigger>
          <div class="area area--dark">在这块区域上点右键</div>
        </template>
        <DropdownMenuItem>复制链接</DropdownMenuItem>
        <DropdownMenuCheckboxItem default-checked>显示缩略图</DropdownMenuCheckboxItem>
        <DropdownMenuSub label="导出为">
          <DropdownMenuItem>CSV</DropdownMenuItem>
          <DropdownMenuItem>纯文本</DropdownMenuItem>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger">删除</DropdownMenuItem>
      </ContextMenu>
    </section>

    <p class="status" role="status">{{ last }}</p>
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
.area {
  display: flex;
  max-width: 28rem;
  height: 10rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px dashed var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  user-select: none;
}
.area--dark {
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}
.area__hint { color: var(--ef-ink-tertiary); font-size: var(--ef-text-xs); }
.status { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
