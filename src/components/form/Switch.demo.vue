<script setup lang="ts">
/*
 * Switch 演示：普通开关、双标签、长标签、放在深色块上、Field。
 * 双标签开关的轨道是半透明的反转块。
 */
import { ref } from "vue";
import Field from "./Field.vue";
import Switch from "./Switch.vue";

const night = ref(true);
const view3d = ref(false);
const push = ref(false);
</script>

<template>
  <div class="demo">
    <section>
      <h3>普通开关</h3>
      <div class="grid">
        <Switch v-model="night">夜间模式</Switch>
        <Switch disabled>关且禁用</Switch>
        <Switch default-value>开</Switch>
        <Switch default-value disabled>开且禁用</Switch>
      </div>
    </section>

    <section>
      <h3>双标签</h3>
      <div class="grid">
        <Switch v-model="view3d" off-label="2D" on-label="3D" aria-label="三维视图" />
        <Switch default-value off-label="2D" on-label="3D" aria-label="三维视图" />
        <Switch off-label="2D" on-label="3D" aria-label="三维视图" disabled />
        <Switch default-value off-label="2D" on-label="3D" aria-label="三维视图" disabled />
      </div>
      <Switch v-model="view3d" off-label="列表" on-label="网格">档案的排列方式</Switch>
    </section>

    <section>
      <h3>压在深色块上</h3>
      <!-- 底纹用 hatch，和参考故事同一条路径：双标签轨道 80% 反转块会透出斜纹 -->
      <div class="on-dark hatch">
        <Switch off-label="2D" on-label="3D" aria-label="三维视图" />
        <Switch default-value off-label="2D" on-label="3D" aria-label="三维视图" />
      </div>
    </section>

    <section>
      <h3>长标签换行</h3>
      <div class="narrow">
        <Switch v-model="push">夜间只接收紧急告警，其余消息留到早班再推送</Switch>
      </div>
    </section>

    <section>
      <h3>放进 Field</h3>
      <div class="grid">
        <Field label="推送" help="只影响这台终端。">
          <Switch v-model="push">接收推送</Switch>
        </Field>
        <Field label="禁用字段" disabled>
          <Switch default-value>跟着字段禁用</Switch>
        </Field>
      </div>
    </section>

    <section>
      <h3>菱形方案（开关不受影响）</h3>
      <div data-choice="diamond" class="grid">
        <Switch v-model="view3d">精细视图</Switch>
        <Switch default-value>已开启</Switch>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 48rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.grid { display: grid; gap: 0 2rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.on-dark {
  display: grid;
  gap: 0 2rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 1.5rem;
  /* 只写底色：background 简写会把 hatch 的斜纹图也重置掉 */
  background-color: var(--ef-control);
}
.narrow { width: 14rem; padding: 0.75rem; border: 1px dashed var(--ef-line-strong); }
@media (max-width: 40rem) { .grid, .on-dark { grid-template-columns: 1fr; } }
</style>
