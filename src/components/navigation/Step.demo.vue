<script setup lang="ts">
/*
 * Step 演示：一个步骤在完成 / 当前 / 待办三种状态下的样子。
 * 单独看状态；完整流程见 Steps 演示。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Step from "./Step.vue";
import Steps from "./Steps.vue";

/* 动态顺序：前插、换位、删除后序号和状态要跟着 DOM 走 */
const stages = ref(["建站", "测绘", "复核"]);
const current = ref(1);
let seq = 0;

function insertFirst() {
  stages.value = [`前插 ${(seq += 1)}`, ...stages.value];
  current.value += 1; // 当前步跟着原来那一步往后挪
}

function swapFirstTwo() {
  if (stages.value.length < 2) return;
  const [first, second, ...rest] = stages.value;
  stages.value = [second!, first!, ...rest];
}

function removeLast() {
  if (stages.value.length < 2) return;
  stages.value = stages.value.slice(0, -1);
  current.value = Math.min(current.value, stages.value.length);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>横排三态</h3>
      <div class="wide">
        <Steps aria-label="建站流程" :current="1">
          <Step title="建站" description="已完成：节点是墨底勾" />
          <Step title="测绘" description="当前：节点是黄块序号" />
          <Step title="复核" description="待办：空心框序号" />
          <Step title="归档" />
        </Steps>
      </div>
    </section>

    <section>
      <h3>有误与可点</h3>
      <div class="wide">
        <Steps aria-label="建站流程" :current="2">
          <Step title="建站" description="做过的步骤可以点回去" href="#setup" />
          <Step title="测绘" description="有 3 个点没有量到" invalid />
          <Step title="复核" description="当前步骤" />
          <Step title="归档" />
        </Steps>
      </div>
    </section>

    <section>
      <h3>顺序变了，序号跟着走</h3>
      <div class="wide stack">
        <Steps aria-label="动态流程" :current="current">
          <Step v-for="title in stages" :key="title" :title="title" />
        </Steps>
        <div class="row">
          <Button variant="light" @click="insertFirst">前插一项</Button>
          <Button variant="light" @click="swapFirstTwo">前两项换位</Button>
          <Button variant="light" :disabled="stages.length === 1" @click="removeLast">
            删掉最后一项
          </Button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2.5rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.wide { max-width: 42rem; }
.stack { display: grid; gap: 1.25rem; }
.row { display: flex; flex-wrap: wrap; gap: 0.75rem; }
</style>
