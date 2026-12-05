<script setup lang="ts">
/*
 * Navigator 演示：尺寸、首尾相接、受控位置、配进度短横与窄容器截断。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import DashIndicator from "./DashIndicator.vue";
import Navigator from "./Navigator.vue";

const zones = ["谷地", "第七勘探区", "荒原", "旧输料口"];
const index = ref(1);
/* 参考 story 的暗色组合也从第二项（2/4）开始 */
const darkIndex = ref(1);
</script>

<template>
  <div class="demo">
    <section>
      <h3>尺寸</h3>
      <div class="column">
        <Navigator aria-label="勘探区（小）" :items="zones" size="sm" />
        <Navigator aria-label="勘探区（中）" :items="zones" />
      </div>
    </section>

    <section>
      <h3>首尾相接</h3>
      <!-- 和参考 story 一样按内容收缩：grid 子项默认会被拉满整栏 -->
      <div class="column">
        <Navigator aria-label="勘探区（循环）" :items="zones" loop />
      </div>
    </section>

    <section>
      <h3>受控 + 进度短横</h3>
      <div class="column center">
        <Navigator
          v-model:index="index"
          aria-label="勘探区（受控）"
          :items="zones"
          loop
        />
        <!-- 位置已经由导航器播报，短横只是给眼睛看的 -->
        <DashIndicator :count="zones.length" :index="index" aria-hidden="true" />
        <p class="hint">当前：{{ zones[index] }}</p>
      </div>
    </section>

    <section data-theme="dark" class="dark">
      <h3>暗色底</h3>
      <div class="column center">
        <Navigator
          v-model:index="darkIndex"
          aria-label="勘探区（暗色）"
          :items="zones"
          loop
        />
        <DashIndicator
          :count="zones.length"
          :index="darkIndex"
          aria-hidden="true"
        />
      </div>
    </section>

    <section>
      <h3>窄容器里截断</h3>
      <div class="narrow">
        <Navigator
          class="flex"
          aria-label="采样点"
          :items="['第七勘探区北段管廊的第二个采样点', '谷地']"
        />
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
.column { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; }
.center { align-items: center; }
.dark { padding: 2rem; background: var(--ef-surface-sunken); }
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.narrow { width: 14rem; }
/* 模拟使用方自己的布局工具类：撑满窄容器，再由名称自己截断 */
.flex { display: flex; }
</style>
