<script setup lang="ts">
/*
 * Navigator 演示：尺寸、首尾相接、受控位置、配进度短横与窄容器截断。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { computed, ref } from "vue";
import Navigator from "./Navigator.vue";

const zones = ["谷地", "第七勘探区", "荒原", "旧输料口"];
const index = ref(1);
const dashes = computed(() => zones.map((_, position) => position));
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
      <Navigator aria-label="勘探区（循环）" :items="zones" loop />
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
        <div class="dashes" aria-hidden="true">
          <span
            v-for="position in dashes"
            :key="position"
            class="dash"
            :class="{ 'is-current': position === index }"
          />
        </div>
        <p class="hint">当前：{{ zones[index] }}</p>
      </div>
    </section>

    <section data-theme="dark" class="dark">
      <h3>暗色底</h3>
      <div class="column center">
        <Navigator aria-label="勘探区（暗色）" :items="zones" :default-index="2" />
        <div class="dashes" aria-hidden="true">
          <span
            v-for="position in dashes"
            :key="position"
            class="dash"
            :class="{ 'is-current': position === 2 }"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>窄容器里截断</h3>
      <div class="narrow">
        <Navigator
          class="is-flex"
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
.column { display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem; }
.center { align-items: center; }
.dark { padding: 1.5rem; background: var(--ef-surface-sunken); }
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.narrow { width: 14rem; }
.is-flex { display: flex; width: 100%; }
.dashes { display: flex; gap: 0.25rem; }
.dash {
  width: 1rem;
  height: 2px;
  background: var(--ef-line-strong);
  transition: width var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
}
.dash.is-current { width: 2rem; background: var(--ef-accent-ink); }
</style>
