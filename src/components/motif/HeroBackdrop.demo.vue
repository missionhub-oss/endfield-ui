<script setup lang="ts">
/*
 * HeroBackdrop 演示：完整工业背景与关闭部分图层的轻量化形态。
 */
import HeroBackdrop from "./HeroBackdrop.vue";
</script>

<template>
  <div class="demo">
    <div class="block">
      <h3>完整工业背景</h3>
      <section class="frame">
        <HeroBackdrop />
        <div class="content">
          <span class="eyebrow">SECTOR // 07</span>
          <h4>工业勘探首屏</h4>
        </div>
      </section>
    </div>

    <div class="block">
      <h3>仅保留切面与蓝图</h3>
      <section class="frame frame--compact">
        <HeroBackdrop :contour="false" :hatch="false" />
        <div class="content">
          <span class="eyebrow">MINIMAL</span>
          <h4>无等高线与斜纹</h4>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
.block { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.frame {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 18rem;
  padding: 2rem;
  overflow: clip;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
.frame--compact {
  min-height: 12rem;
}
.content {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.5rem;
}
.eyebrow {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.1em;
  color: var(--ef-ink-secondary);
}
h4 {
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  color: var(--ef-ink);
}
</style>
