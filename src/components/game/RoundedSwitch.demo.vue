<script setup lang="ts">
/*
 * RoundedSwitch 演示：默认 OFF / ON、自定义文字、禁用、受控。
 */
import { ref } from "vue";
import RoundedSwitch from "./RoundedSwitch.vue";

const sync = ref(false);
const online = ref(true);
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认 OFF</h3>
      <div class="w-52">
        <RoundedSwitch v-model="sync" aria-label="自动同步" />
      </div>
      <output>自动同步：{{ sync ? "开" : "关" }}</output>
    </section>

    <section>
      <h3>默认 ON · 自定义文字</h3>
      <div class="w-52">
        <RoundedSwitch v-model="online" aria-label="在线状态" on-text="在线" off-text="离线" />
      </div>
      <output>在线状态：{{ online ? "在线" : "离线" }}</output>
    </section>

    <section>
      <h3>禁用</h3>
      <div class="row">
        <div class="w-52">
          <RoundedSwitch aria-label="禁用的同步" default-value disabled />
        </div>
        <div class="w-52">
          <RoundedSwitch aria-label="禁用的在线" :model-value="true" disabled />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; color: var(--ef-ink); }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.w-52 { width: 13rem; }
.row { display: flex; flex-wrap: wrap; gap: 1rem; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
