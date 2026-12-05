<script setup lang="ts">
/*
 * DropdownMenuCheckboxItem 演示：普通勾选、行尾补充、禁用项、菱形方案与 strong 面板。
 * 正常使用时它放在 DropdownMenuGroup 里；这里每种状态各放一个入口。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Kbd from "../display/Kbd.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuGroup from "./DropdownMenuGroup.vue";

const thumbnails = ref(true);
const compact = ref(false);
</script>

<template>
  <div class="demo">
    <section>
      <h3>普通勾选：已选、未选、禁用与行尾</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light">视图</Button>
        </template>
        <DropdownMenuGroup label="显示">
          <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem v-model="compact">紧凑行距</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem disabled>按类别分组</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem :end="12">显示数量</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem>
            固定排序
            <template #end><Kbd size="sm">F</Kbd></template>
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
      </DropdownMenu>
      <p class="note">
        禁用项仍能读到，但不能切换；指针悬停时和参考一样有 5% 墨色底。
        行尾的计数与快捷键只在有内容时生成节点。
      </p>
    </section>

    <section>
      <h3>菱形方案：祖先写 data-choice="diamond"</h3>
      <div data-choice="diamond">
        <DropdownMenu>
          <template #trigger>
            <Button variant="light" size="sm">菱形</Button>
          </template>
          <DropdownMenuGroup label="显示">
            <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem :model-value="false">紧凑行距</DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem disabled :model-value="true">按类别分组</DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
        </DropdownMenu>
      </div>
    </section>

    <section>
      <h3>strong 面板</h3>
      <DropdownMenu variant="strong">
        <template #trigger>
          <Button variant="light" size="sm">深色</Button>
        </template>
        <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem disabled>按类别分组</DropdownMenuCheckboxItem>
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
