<script setup lang="ts">
/*
 * Hatch 演示：三档密度、垫在工具条下面。
 * 演示页会自动发现这个文件，不需要登记。
 */
import Button from "../action/Button.vue";
import Hatch from "./Hatch.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档</h3>
      <div class="stack">
        <div>
          <Hatch class="strip strip--muted" />
          <p class="note">bold：条带状的表面，跟随主题</p>
        </div>
        <div>
          <!-- 中档是给深色控件配的，底色也不随主题变 -->
          <Hatch density="mid" class="strip strip--control" />
          <p class="note">mid：压在深色控件上，两个主题下相同</p>
        </div>
        <div>
          <Hatch density="fine" class="strip strip--fine" />
          <p class="note">fine：填未探索的区域、留空的格子</p>
        </div>
      </div>
    </section>

    <section>
      <h3>垫在工具条下面</h3>
      <div class="toolbar">
        <Hatch class="toolbar__bg" />
        <span class="toolbar__label">已选 3 项</span>
        <Button size="sm">批量处理</Button>
      </div>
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
.stack { display: grid; gap: 1rem; }
.strip { height: 3rem; }
.strip--muted { background-color: var(--ef-surface-muted); }
.strip--control { background-color: var(--ef-control); }
.strip--fine { border: 1px solid var(--ef-line); }
.note { margin: 0.25rem 0 0; font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
.toolbar {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  background: var(--ef-surface-muted);
}
.toolbar__bg { position: absolute; inset: 0; }
.toolbar__label { position: relative; font-size: var(--ef-text-sm); font-weight: 500; white-space: nowrap; }
.toolbar :deep(.ef-button) { position: relative; }
</style>
