<script setup lang="ts">
/*
 * EntryCard 演示：五种状态边线、完整的一张、静态卡、底部带独立链接。
 */
import { ref } from "vue";
import EntryCard from "./EntryCard.vue";
import Tag from "./Tag.vue";

const tones = [
  ["neutral", "已归档"],
  ["action", "待领取"],
  ["data", "进行中"],
  ["gain", "已完成"],
  ["danger", "已中断"],
] as const;

const opened = ref("还没打开");

function open(event: MouseEvent) {
  event.preventDefault();
  opened.value = "复核第七勘探区的测绘数据";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>状态边线</h3>
      <div class="cards">
        <EntryCard v-for="[tone, label] in tones" :key="tone" href="#entry" :tone="tone" title="整理北岭补给站的巡检记录">
          <template #tags><Tag size="sm" variant="outline">{{ label }}</Tag></template>
          <template #footer>北岭 · 10.08 更新</template>
        </EntryCard>
      </div>
    </section>

    <section>
      <h3>在当前页打开详情；底部的链接单独可点</h3>
      <div class="cards">
        <EntryCard href="#entry" tone="action" title="复核第七勘探区的测绘数据" @select="open">
          <template #tags>
            <Tag size="sm" variant="accent">待领取</Tag>
            <Tag size="sm" variant="outline">L1</Tag>
          </template>
          逐段核对信标读数，标出缺测的路段。
          <template #footer><a href="#owner">@SURVEY-07</a><span>10.08 更新</span></template>
        </EntryCard>
        <EntryCard title="不可点的静态条目">
          <template #footer>只展示，没有链接</template>
        </EntryCard>
      </div>
      <p>已打开：{{ opened }}</p>
    </section>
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
p { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); gap: 0.75rem; }
</style>
