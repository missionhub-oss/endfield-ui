<script setup lang="ts">
/*
 * DashIndicator 演示：不同数量、当前项、配一对翻页钮。
 */
import { ref } from "vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import IconButton from "../action/IconButton.vue";
import DashIndicator from "./DashIndicator.vue";

const count = 5;
const index = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>不同数量</h3>
      <div class="stack">
        <DashIndicator :count="3" :index="0" />
        <DashIndicator :count="5" :index="2" />
        <DashIndicator :count="8" :index="7" />
      </div>
    </section>

    <section>
      <h3>配一对翻页钮</h3>
      <div class="row">
        <IconButton
          variant="floating"
          aria-label="上一张"
          :disabled="index === 0"
          @click="index -= 1"
        >
          <ChevronLeft />
          <span class="sr-only">上一张</span>
        </IconButton>
        <DashIndicator :count="count" :index="index" />
        <IconButton
          variant="floating"
          aria-label="下一张"
          :disabled="index === count - 1"
          @click="index += 1"
        >
          <ChevronRight />
          <span class="sr-only">下一张</span>
        </IconButton>
      </div>
      <p class="status" role="status">
        {{ `第 ${index + 1} 项，共 ${count} 项` }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stack { display: grid; justify-items: start; gap: 1.25rem; }
.row { display: flex; align-items: center; gap: 1rem; }
.status { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
