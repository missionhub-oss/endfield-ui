<script setup lang="ts">
/*
 * DropdownMenuRadioItem 演示：普通单选组、禁用项、行尾补充与 strong 面板。
 * 正常使用时它放在 DropdownMenuRadioGroup 里；这里每种状态各放一个入口。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Kbd from "../display/Kbd.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuRadioGroup from "./DropdownMenuRadioGroup.vue";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";

const sort = ref("count");
const language = ref("zh");
const unavailable = ref("ja");
</script>

<template>
  <div class="demo">
    <section>
      <h3>单选组：当前项、禁用项、行尾</h3>
      <DropdownMenu>
        <template #trigger>
          <Button variant="light">排序：{{ sort }}</Button>
        </template>
        <DropdownMenuRadioGroup v-model="sort" label="排序方式">
          <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="rarity">按稀有度</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="name" disabled>按名称</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="manual" :end="12">手动排序</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="recent">
            最近更新
            <template #end><Kbd size="sm">R</Kbd></template>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
      <p class="note">
        当前项浅灰底 + 左缘墨色条；禁用项仍能读到，但不能选。方向键停在禁用项上时，
        整行仍显示键盘高亮底，上一项不再留底。
      </p>
    </section>

    <section>
      <h3>strong 面板：黄底当前项</h3>
      <DropdownMenu variant="strong" align="end">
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
      <h3>strong 面板：禁用 + 当前项</h3>
      <DropdownMenu variant="strong">
        <template #trigger>
          <Button variant="light" size="sm">不可用语言</Button>
        </template>
        <DropdownMenuRadioGroup v-model="unavailable">
          <DropdownMenuRadioItem value="zh">简体中文</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="ja" disabled>日本語（已停用）</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
      <p class="note">禁用当前项保留黄底和左缘条，文字压成禁用灰。</p>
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
