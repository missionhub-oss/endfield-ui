<script setup lang="ts">
/*
 * Viewfinder 演示：默认框架、准星与读数、压在深色画面上、入场动画。
 * 演示页会自动发现这个文件，不需要登记。
 */
import Viewfinder from "./Viewfinder.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认框架</h3>
      <!-- 默认 sm、无准星、无读数：只留四角取景框 -->
      <Viewfinder data-theme="light" class="frame">
        <div class="scene scene--light" />
      </Viewfinder>
      <p class="note">默认 sm、无准星、无读数，只留四角取景框。</p>
    </section>

    <section>
      <h3>准星与读数</h3>
      <!-- 读数写的都是这张占位图的真实信息：画幅、比例、第几组轮廓 -->
      <Viewfinder
        data-theme="light"
        crosshair
        size="md"
        class="frame"
        :readouts="{
          topLeft: '320 × 180',
          topRight: '16 : 9',
          bottomLeft: 'SCENE 02 / 03',
        }"
      >
        <div class="scene scene--light" />
      </Viewfinder>
    </section>

    <section>
      <h3>压在深色画面上</h3>
      <Viewfinder
        data-theme="dark"
        crosshair
        class="frame"
        :readouts="{ bottomRight: '16 : 9' }"
      >
        <div class="scene scene--dark" />
      </Viewfinder>
    </section>

    <section>
      <h3>入场：取景角落位</h3>
      <Viewfinder animate size="sm" class="frame" :readouts="{ topRight: 'SLOW IN' }">
        <div class="scene scene--light" />
      </Viewfinder>
      <p class="note">八段短线从角上伸出来，播一次；晚一点播用外层 --bracket-delay。</p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; max-width: 28rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.frame { display: block; }
.scene {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  background-color: var(--ef-surface-muted);
  background-image:
    linear-gradient(135deg, transparent 0 46%, color-mix(in srgb, var(--ef-ink) 12%, transparent) 46% 47%, transparent 47%),
    linear-gradient(45deg, transparent 0 62%, color-mix(in srgb, var(--ef-ink) 8%, transparent) 62% 63%, transparent 63%),
    radial-gradient(circle at 68% 42%, color-mix(in srgb, var(--ef-ink) 14%, transparent) 0 8%, transparent 8.5%);
}
.scene--dark {
  background-color: var(--ef-neutral-900);
  background-image:
    linear-gradient(135deg, transparent 0 46%, color-mix(in srgb, var(--ef-white) 18%, transparent) 46% 47%, transparent 47%),
    linear-gradient(45deg, transparent 0 62%, color-mix(in srgb, var(--ef-white) 10%, transparent) 62% 63%, transparent 63%),
    radial-gradient(circle at 68% 42%, color-mix(in srgb, var(--ef-white) 18%, transparent) 0 8%, transparent 8.5%);
}
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
