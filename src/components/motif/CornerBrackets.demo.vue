<script setup lang="ts">
/*
 * CornerBrackets 演示：两档臂长、矩阵里的单选。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import CornerBrackets from "./CornerBrackets.vue";

const selected = ref(2);
const items = Array.from({ length: 8 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
);
</script>

<template>
  <div class="demo">
    <section>
      <h3>Playground</h3>
      <!-- section 是 grid，根直接放进去会被块化并 stretch；套一层普通块再走 inline-block。 -->
      <div class="playground">
        <CornerBrackets class="inline-host">
          <div class="entry">条目</div>
        </CornerBrackets>
      </div>
    </section>

    <section>
      <h3>两档臂长</h3>
      <div class="row">
        <CornerBrackets>
          <div class="tile">sm · 12</div>
        </CornerBrackets>
        <CornerBrackets size="md">
          <div class="tile tile--md">md · 16</div>
        </CornerBrackets>
      </div>
    </section>

    <section>
      <h3>矩阵里的单选</h3>
      <p class="note">括号只负责看，选中态同时写在 aria-pressed 上。</p>
      <div class="matrix">
        <CornerBrackets
          v-for="(item, index) in items"
          :key="item"
          :visible="selected === index"
        >
          <button
            type="button"
            class="cell"
            :aria-pressed="selected === index"
            @click="selected = index"
          >
            {{ item }}
          </button>
        </CornerBrackets>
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
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.playground { display: block; }
.inline-host { display: inline-block; }
.entry {
  display: flex;
  width: 6rem;
  height: 6rem;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.4; /* 参考故事 text-sm 行高 1.4 */
}
.row { display: flex; align-items: flex-end; gap: 2rem; padding: 0.5rem; }
.tile {
  display: flex;
  width: 4rem;
  height: 4rem;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
}
.tile--md { width: 7rem; height: 7rem; }
.matrix {
  display: grid;
  width: fit-content;
  grid-template-columns: repeat(4, 4rem);
  gap: 0.5rem;
  padding: 0.5rem;
}
.cell {
  display: flex;
  width: 4rem;
  height: 4rem;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
  line-height: 1.4; /* 参考故事 text-sm 行高 1.4 */
  cursor: pointer;
}
.cell:hover { border-color: var(--ef-line-strong); }
.cell:focus-visible { outline: 2px solid var(--ef-focus); outline-offset: 6px; }
</style>
