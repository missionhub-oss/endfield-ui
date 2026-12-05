<script setup lang="ts">
/*
 * RecIndicator 演示：几种“进行中”、调用方覆盖、压在深色画面角上。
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
      <h3>调用方覆盖颜色</h3>
      <div class="stack">
        <!-- 根级默认值在 :where 里，下面这两个类只用一个类名就能改掉字色 -->
        <RecIndicator class="rec-tone-alert" label="LIVE" />
        <RecIndicator class="rec-tone-muted" :blink="false" />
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

<!--
  这里保持 scoped：Vue 会把父级的 scope 属性也写到子组件根节点上，
  所以这两个类确实落在 RecIndicator 根 span 上，同时不会污染其他页面。
-->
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

/* 单个类就能盖住组件根的默认色：演示 :where() 的覆盖能力 */
.rec-tone-alert { color: var(--ef-danger); }
.rec-tone-muted { color: var(--ef-ink-tertiary); }
</style>
