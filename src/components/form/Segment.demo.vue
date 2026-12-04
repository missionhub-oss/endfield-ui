<script setup lang="ts">
/*
 * Segment 演示：它必须放在 SegmentedControl 里，这里展示文字段、图标段
 * 和只有图标的段（用 aria-label 给名称）。
 */
import { ref } from "vue";
import Segment from "./Segment.vue";
import SegmentedControl from "./SegmentedControl.vue";

const view = ref("grid");
</script>

<template>
  <div class="demo">
    <section>
      <h3>文字段</h3>
      <SegmentedControl v-model="view" aria-label="视图">
        <Segment value="grid">网格</Segment>
        <Segment value="list">列表</Segment>
        <Segment value="board">看板</Segment>
      </SegmentedControl>
    </section>

    <section>
      <h3>图标 + 文字</h3>
      <SegmentedControl v-model="view" aria-label="视图（带图标）">
        <Segment value="grid">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />
            </svg>
          </template>
          网格
        </Segment>
        <Segment value="list">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2 3h12v2H2zM2 7h12v2H2zM2 11h12v2H2z" />
            </svg>
          </template>
          列表
        </Segment>
      </SegmentedControl>
    </section>

    <section>
      <h3>只有图标</h3>
      <SegmentedControl v-model="view" aria-label="视图（只有图标）">
        <Segment value="grid" aria-label="网格">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />
            </svg>
          </template>
        </Segment>
        <Segment value="list" aria-label="列表">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2 3h12v2H2zM2 7h12v2H2zM2 11h12v2H2z" />
            </svg>
          </template>
        </Segment>
        <Segment value="board" aria-label="看板">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2 2h5v12H2zM9 2h5v7H9zM9 11h5v3H9z" />
            </svg>
          </template>
        </Segment>
      </SegmentedControl>
    </section>

    <section>
      <h3>单独禁用一段</h3>
      <SegmentedControl v-model="view" aria-label="视图（一段禁用）">
        <Segment value="grid">网格</Segment>
        <Segment value="list" disabled>列表（停用）</Segment>
      </SegmentedControl>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 40rem; }
section { display: grid; gap: 0.75rem; justify-items: start; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
</style>
