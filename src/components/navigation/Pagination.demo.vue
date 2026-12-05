<script setup lang="ts">
/*
 * Pagination 演示：两档尺寸、边界页、跳页输入与受控页码。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import Pagination from "./Pagination.vue";

const page = ref(6);
/* 与参考 story 一致：跳页从第 7 页起，看得见补零后的 007 */
const jumpPage = ref(7);
</script>

<template>
  <div class="demo">
    <section>
      <h3>尺寸</h3>
      <div class="stack">
        <Pagination :page-count="12" :default-page="3" />
        <Pagination :page-count="12" :default-page="3" size="lg" />
      </div>
    </section>

    <section>
      <h3>边界</h3>
      <div class="stack">
        <Pagination :page-count="12" :default-page="1" />
        <Pagination :page-count="12" :default-page="6" />
        <Pagination :page-count="12" :default-page="12" />
        <Pagination :page-count="1" />
      </div>
    </section>

    <section>
      <h3>跳页输入</h3>
      <Pagination v-model:page="jumpPage" :page-count="128" jump />
      <p class="hint">回车或失焦跳页，Esc 还原；只收数字，越界会夹回范围。当前第 {{ jumpPage }} 页。</p>
    </section>

    <section>
      <h3>受控</h3>
      <Pagination v-model:page="page" :page-count="12" size="lg" />
      <p class="hint">当前第 {{ page }} 页；两端的方钮到头时禁用。</p>
    </section>

    <section>
      <h3>窄容器</h3>
      <div class="narrow">
        <Pagination :page-count="128" :default-page="64" jump />
      </div>
    </section>

    <section data-theme="dark" class="dark">
      <h3>暗色底</h3>
      <Pagination :page-count="128" :default-page="64" jump />
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
/* 参考 story 的装饰器把所有示例限在 max-w-md，条不随宽屏拉满 */
section { display: grid; gap: 0.75rem; max-width: 28rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
/* 尺寸/边界两组的行距对齐参考的 gap-6（24px） */
.stack { display: grid; gap: 1.5rem; max-width: 28rem; }
.narrow { width: 14rem; }
.dark { padding: 1.5rem; background: var(--ef-surface-sunken); }
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
