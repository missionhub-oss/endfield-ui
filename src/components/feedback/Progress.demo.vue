<script setup lang="ts">
/*
 * Progress 演示：两档尺寸、从空到满、分段、不确定进度、自定义数值、入场充填。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Progress from "./Progress.vue";

const run = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>细条与标准条</h3>
      <div class="stack">
        <Progress size="sm" :value="64" show-value aria-label="细条" />
        <Progress size="md" :value="64" show-value aria-label="标准条" />
      </div>
    </section>

    <section>
      <h3>从空到满</h3>
      <div class="stack stack--tight">
        <Progress
          v-for="value in [0, 8, 50, 92, 100]"
          :key="value"
          :value="value"
          show-value
          :aria-label="`进度 ${value}%`"
        />
      </div>
    </section>

    <section>
      <h3>分段进度</h3>
      <div class="stack">
        <Progress :segments="6" :value="3" show-value aria-label="步骤" />
        <Progress size="sm" :segments="12" :value="9" show-value aria-label="阶段" />
      </div>
    </section>

    <section>
      <h3>不确定进度</h3>
      <div class="stack">
        <Progress aria-label="正在连接" />
        <Progress size="sm" aria-label="正在连接" />
      </div>
    </section>

    <section>
      <h3>自定义数值</h3>
      <div class="stack">
        <Progress
          :value="96"
          :max="128"
          show-value
          :format-value="(value, max) => `${value} / ${max}`"
          aria-label="采样点"
        />
        <!-- 富内容：数值加粗，分母与单位弱化 -->
        <Progress :value="96" :max="128" show-value aria-label="采样点（富内容）">
          <template #value="{ value, max }">
            <b>{{ value }}</b><span class="fraction"> / {{ max }}</span>
          </template>
        </Progress>
      </div>
    </section>

    <section>
      <h3>入场充填</h3>
      <div class="stack stack--tight">
        <Progress :key="run" :value="72" animate show-value class="full" aria-label="同步进度" />
        <div><Button variant="light" size="sm" @click="run += 1">重播</Button></div>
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
.stack { display: grid; gap: 1.5rem; max-width: 28rem; }
/* “从空到满”和“入场充填”在参考故事里是 gap-4（16px），比其余组紧一档 */
.stack--tight { gap: 1rem; }
.full { width: 100%; }
.fraction { color: var(--ef-ink-secondary); font-weight: 400; }
</style>
