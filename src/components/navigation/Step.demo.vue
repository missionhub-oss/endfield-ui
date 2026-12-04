<script setup lang="ts">
/*
 * Step 演示：一个步骤在完成 / 当前 / 待办三种状态下的样子。
 * 单独看状态；完整流程见 Steps 演示。
 */
import Step from "./Step.vue";
import Steps from "./Steps.vue";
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
</style>
