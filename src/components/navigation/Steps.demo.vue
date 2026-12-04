<script setup lang="ts">
/*
 * Steps 演示：完成 / 当前 / 待办、竖排、有误、可点回退、小一档、窄容器。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Step from "./Step.vue";
import Steps from "./Steps.vue";

const stages = [
  { title: "建站", description: "选址、供电、通信" },
  { title: "测绘", description: "布设信标，逐段量测" },
  { title: "复核", description: "现场和站里各过一遍" },
  { title: "归档", description: "按站点和月份存放" },
];

const current = ref(2);

function goTo(index: number) {
  current.value = index;
}

function step(delta: number) {
  current.value = Math.min(Math.max(current.value + delta, 0), stages.length - 1);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>横排：完成 / 当前 / 待办</h3>
      <div class="wide">
        <Steps aria-label="建站流程" :current="1">
          <Step
            v-for="stage in stages"
            :key="stage.title"
            :title="stage.title"
            :description="stage.description"
          />
        </Steps>
      </div>
    </section>

    <section>
      <h3>从头走到尾</h3>
      <div class="wide stack">
        <Steps
          v-for="value in [0, 2, 4]"
          :key="value"
          :aria-label="`建站流程（第 ${value} 步）`"
          :current="value"
        >
          <Step v-for="stage in stages" :key="stage.title" :title="stage.title" />
        </Steps>
      </div>
    </section>

    <section>
      <h3>竖排</h3>
      <div class="column">
        <Steps aria-label="建站流程" :current="1" orientation="vertical">
          <Step
            v-for="stage in stages"
            :key="stage.title"
            :title="stage.title"
            :description="stage.description"
          />
        </Steps>
      </div>
    </section>

    <section>
      <h3>有一步没填对</h3>
      <div class="wide">
        <Steps aria-label="建站流程" :current="2">
          <Step title="建站" description="选址、供电、通信" />
          <Step title="测绘" description="有 3 个点没有量到" invalid />
          <Step title="复核" description="现场和站里各过一遍" />
          <Step title="归档" description="按站点和月份存放" />
        </Steps>
      </div>
    </section>

    <section>
      <h3>做过的步骤可以点回去</h3>
      <div class="wide">
        <Steps aria-label="建站流程" :current="current">
          <Step
            v-for="(stage, index) in stages"
            :key="stage.title"
            :title="stage.title"
            :description="stage.description"
            :on-click="index < current ? () => goTo(index) : undefined"
          />
        </Steps>
        <p class="status" role="status">
          {{ `现在是第 ${current + 1} 步：${stages[current]?.title}` }}
        </p>
        <div class="row">
          <Button variant="light" :disabled="current === 0" @click="step(-1)">
            上一步
          </Button>
          <Button :disabled="current === stages.length - 1" @click="step(1)">
            下一步
          </Button>
        </div>
      </div>
    </section>

    <section>
      <h3>小一档</h3>
      <div class="wide">
        <Steps aria-label="建站流程" :current="1" size="sm">
          <Step
            v-for="stage in stages"
            :key="stage.title"
            :title="stage.title"
            :description="stage.description"
          />
        </Steps>
      </div>
    </section>

    <section>
      <h3>窄容器里自动改成竖排</h3>
      <div class="tiny">
        <Steps aria-label="建站流程" :current="1">
          <Step
            v-for="stage in stages"
            :key="stage.title"
            :title="stage.title"
            :description="stage.description"
          />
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
.column { max-width: 20rem; }
.stack { display: grid; gap: 2rem; }
.status { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.row { display: flex; gap: 0.75rem; }
.tiny { width: 16rem; border: 1px dashed var(--ef-line-strong); padding: 0.75rem; }
</style>
