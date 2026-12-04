<script setup lang="ts">
/*
 * BracketTitle 演示：字号、入场重播、名称下的伴饰、窄容器。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Tag from "../display/Tag.vue";
import BracketTitle from "./BracketTitle.vue";
import RegistrationStrip from "./RegistrationStrip.vue";

const run = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>字号</h3>
      <div class="stack">
        <BracketTitle>默认 4xl</BracketTitle>
        <BracketTitle style="font-size: 2.5rem">色带标题 3xl</BracketTitle>
        <BracketTitle style="font-size: 2rem">分节标题 2xl</BracketTitle>
        <BracketTitle style="font-size: 1.125rem">行内 lg</BracketTitle>
      </div>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="stack stack--start">
        <BracketTitle :key="run">北区仓储站</BracketTitle>
        <Button size="sm" @click="run += 1">重播</Button>
        <p class="note">括号先淡入 → 名称随后，进入视口时只播一次。</p>
      </div>
    </section>

    <section>
      <h3>名称下的伴饰</h3>
      <div class="companions">
        <BracketTitle :level="2" style="font-size: 3rem">岑砚</BracketTitle>
        <div class="companions__row">
          <Tag>CEN YAN</Tag>
          <RegistrationStrip />
        </div>
        <p class="note">
          只用于人物、地点、物品的名称——“一个被归档的条目”。普通的分节标题用分节标题。
        </p>
      </div>
    </section>

    <section>
      <h3>窄容器里不溢出</h3>
      <div class="narrow">
        <BracketTitle style="font-size: 2.5rem">第七勘探区临时补给站</BracketTitle>
        <BracketTitle style="font-size: 2rem; margin-top: 1rem">Northgate Depot</BracketTitle>
      </div>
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
.stack { display: grid; gap: 1rem; }
.stack--start { justify-items: start; gap: 1.5rem; }
.companions { max-width: 28rem; }
.companions__row { display: flex; align-items: center; gap: 0.75rem; margin-top: 0.75rem; }
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.narrow { width: 14rem; padding: 0.75rem; border: 1px dashed var(--ef-line-strong); }
</style>
