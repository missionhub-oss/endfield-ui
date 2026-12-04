<script setup lang="ts">
/*
 * CompletionBanner 演示：默认、带行动、只有标题、用在一组已完成事项上方、窄容器、入场重播。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import CompletionBanner from "./CompletionBanner.vue";

const run = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <div class="box">
        <CompletionBanner title="第三阶段已完成" description="共 6 项，用时 3 天" />
      </div>
    </section>

    <section>
      <h3>带一个行动</h3>
      <div class="box">
        <CompletionBanner title="第三阶段已完成" description="共 6 项，用时 3 天">
          <template #action><Button>领取奖励</Button></template>
        </CompletionBanner>
      </div>
    </section>

    <section>
      <h3>只有标题；去掉描边词；换标题层级</h3>
      <div class="box">
        <CompletionBanner title="全部完成" :level="2" :word="null" />
      </div>
    </section>

    <section>
      <h3>一个阶段全部完成</h3>
      <div class="box">
        <CompletionBanner title="例行检修已完成" description="3 项全部通过">
          <template #action><Button size="sm">查看报告</Button></template>
        </CompletionBanner>
        <ul class="list">
          <li><span>校准传感器</span><span>2026.10.05</span></li>
          <li><span>更换滤芯</span><span>2026.10.06</span></li>
          <li><span>复核采样记录</span><span>2026.10.07</span></li>
        </ul>
      </div>
    </section>

    <section>
      <h3>窄容器</h3>
      <div class="narrow">
        <CompletionBanner title="例行检修已完成" description="3 项全部通过">
          <template #action><Button size="sm">查看报告</Button></template>
        </CompletionBanner>
      </div>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="box">
        <CompletionBanner
          :key="run"
          title="第三阶段已完成"
          description="色带从左擦入，随后出字。"
        >
          <template #action><Button size="sm">查看</Button></template>
        </CompletionBanner>
      </div>
      <div><Button size="sm" @click="run += 1">重播</Button></div>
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
.box { max-width: 36rem; }
.narrow { width: 15rem; }
.list {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--ef-line);
  border-top: 0;
}
.list li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem;
  border-top: 1px solid var(--ef-line);
  font-size: var(--ef-text-sm);
}
.list li span:last-child {
  font-family: var(--ef-font-tech);
  color: var(--ef-ink-secondary);
}
</style>
