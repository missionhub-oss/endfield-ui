<script setup lang="ts">
/*
 * RecIndicator 演示：几种“进行中”、常亮、压在深色画面角上。
 */
import RecIndicator from "./RecIndicator.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>几种进行中</h3>
      <div class="stack">
        <RecIndicator />
        <RecIndicator label="LIVE" />
        <RecIndicator :blink="false" />
      </div>
    </section>

    <section>
      <h3>压在画面角上</h3>
      <div data-theme="dark" class="scene">
        <span class="scene__mark">CAM 02</span>
        <RecIndicator class="scene__rec" />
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
.stack { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; }
.scene {
  position: relative;
  max-width: 24rem;
  aspect-ratio: 16 / 9;
  background:
    radial-gradient(circle at 30% 40%, var(--ef-neutral-700), transparent 60%),
    linear-gradient(160deg, var(--ef-neutral-800), var(--ef-neutral-950));
  border: 1px solid var(--ef-line);
}
.scene__mark {
  position: absolute;
  right: 0.75rem;
  bottom: 0.75rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  letter-spacing: 0.08em;
  color: var(--ef-neutral-400);
}
.scene__rec { position: absolute; top: 0.75rem; left: 0.75rem; }
</style>
