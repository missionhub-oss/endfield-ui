<script setup lang="ts">
/*
 * Skeleton 演示：大块、几行文字、头像圆形、与内容等大的卡片占位、明度往返。
 */
import Skeleton from "./Skeleton.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>三种形状</h3>
      <div class="stack">
        <Skeleton class="block" />
        <Skeleton variant="text" />
        <Skeleton variant="circle" />
      </div>
    </section>

    <section>
      <h3>与内容等大的占位</h3>
      <div aria-busy="true" class="card">
        <Skeleton class="cover" />
        <div class="card__row">
          <Skeleton variant="circle" />
          <div class="card__text">
            <Skeleton variant="text" :lines="2" />
          </div>
        </div>
      </div>
    </section>

    <section>
      <h3>行数：末行短一截</h3>
      <div class="stack">
        <Skeleton variant="text" :lines="1" />
        <Skeleton variant="text" :lines="4" />
        <Skeleton variant="text" :lines="6" />
      </div>
    </section>

    <section>
      <h3>很轻的明度往返</h3>
      <div class="stack">
        <Skeleton variant="text" pulse />
        <Skeleton variant="circle" pulse />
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
.stack { display: flex; flex-direction: column; gap: 1.5rem; max-width: 24rem; font-size: var(--ef-text-base); }
.block { height: 8rem; }
.card { display: flex; flex-direction: column; gap: 1rem; max-width: 24rem; }
.cover { aspect-ratio: 16 / 9; height: auto; }
.card__row { display: flex; align-items: center; gap: 0.75rem; }
.card__text { flex: 1; font-size: var(--ef-text-sm); }
</style>
