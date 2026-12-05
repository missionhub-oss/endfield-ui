<script setup lang="ts">
/*
 * DropdownMenuRadioGroup 演示：带标签、无标签、富标签、空白标签、整组禁用与未选初始值。
 * 正常使用时它放在 DropdownMenu 里；这里每种结构各放一个入口。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuRadioGroup from "./DropdownMenuRadioGroup.vue";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";

const sort = ref("count");
const language = ref("zh");
const empty = ref<string>();
</script>

<template>
  <div class="demo">
    <section>
      <h3>有标签：标签 aria-hidden，组名仍可计算</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light">排序：{{ sort }}</Button>
        </template>
        <DropdownMenuRadioGroup v-model="sort" label="排序方式">
          <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="rarity">按稀有度</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="name" disabled>按名称</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
    </section>

    <section>
      <h3>无标签：单层 group，不造空名字</h3>
      <DropdownMenu variant="strong">
        <template #trigger>
          <Button variant="light" size="sm">语言</Button>
        </template>
        <DropdownMenuRadioGroup v-model="language">
          <DropdownMenuRadioItem value="zh">简体中文</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="ja" disabled>日本語</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
    </section>

    <section>
      <h3>富标签（#label）与空白标签</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light" size="sm">富标签</Button>
        </template>
        <DropdownMenuRadioGroup v-model="sort">
          <template #label>排序方式 <em>（单选）</em></template>
          <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="name">按名称</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuRadioGroup v-model="sort">
          <template #label>   </template>
          <DropdownMenuRadioItem value="a">空白标签下不占位</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
    </section>

    <section>
      <h3>整组禁用与未选初始值</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light" size="sm">禁用组</Button>
        </template>
        <DropdownMenuRadioGroup v-model="empty" disabled label="不可用">
          <DropdownMenuRadioItem value="a">选项 A</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="b">选项 B</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
      <p class="note">不给 defaultValue 时一项都不选；value="" 的选项也不会冒领。</p>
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
