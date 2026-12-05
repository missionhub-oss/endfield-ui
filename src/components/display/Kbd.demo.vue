<script setup lang="ts">
/*
 * Kbd 演示：两档尺寸下的单字母与宽键、组合键、贴在 Button / ListRow 旁。
 */
import Button from "../action/Button.vue";
import Kbd from "./Kbd.vue";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
</script>

<template>
  <div class="demo">
    <section class="sizes">
      <h3>尺寸与宽键</h3>
      <div class="row">
        <Kbd>F</Kbd>
        <Kbd>Esc</Kbd>
        <Kbd>Ctrl</Kbd>
        <Kbd>Space</Kbd>
      </div>
      <div class="row">
        <Kbd size="md">F</Kbd>
        <Kbd size="md">Esc</Kbd>
        <Kbd size="md">Ctrl</Kbd>
        <Kbd size="md">Space</Kbd>
      </div>
    </section>

    <section>
      <h3>组合键</h3>
      <p class="combination">
        <Kbd>Ctrl</Kbd>
        <span aria-hidden="true">+</span>
        <Kbd>K</Kbd>
        <span class="hint">打开搜索</span>
      </p>
    </section>

    <section>
      <h3>贴在控件旁</h3>
      <div class="beside">
        <div class="row">
          <Button>确认</Button>
          <Kbd size="md">F</Kbd>
        </div>
        <List aria-label="快捷键">
          <ListRow>
            <template #end><Kbd>M</Kbd></template>
            <template #default>打开地图</template>
          </ListRow>
          <ListRow>
            <template #end><Kbd>B</Kbd></template>
            <template #default>打开仓库</template>
          </ListRow>
          <ListRow>
            <template #end><Kbd>Esc</Kbd></template>
            <template #default>返回上一级</template>
          </ListRow>
        </List>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
/* 参考 Sizes 故事两排之间是 gap-4（1rem），比其余段落的标题间距大一档 */
.sizes { gap: 1rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; align-items: center; gap: 0.5rem; }
.combination {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--ef-text-sm);
  /* 参考 text-sm 自带 1.4 行高；不写会继承站点 1.5，组合键行高比键帽多 1px */
  line-height: var(--ef-text-sm--line-height);
  color: var(--ef-ink-secondary);
}
.hint { margin-left: 0.375rem; }
.beside { display: grid; max-width: 24rem; gap: 1.5rem; }
</style>
