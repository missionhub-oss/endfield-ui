<script setup lang="ts">
/*
 * Radio 演示：单独使用的状态，以及菱形方案。
 * 组内用法见 RadioGroup 演示。
 */
import { useId } from "vue";
import Radio from "./Radio.vue";

/* 演示页会把同一个 demo 渲染两遍（亮/暗）；name 必须每份独立，否则互相取消选中 */
const uid = useId();
</script>

<template>
  <div class="demo">
    <section>
      <h3>单独使用</h3>
      <div class="grid">
        <Radio value="a" :name="`solo-a-${uid}`">未选</Radio>
        <Radio value="b" :name="`solo-b-${uid}`" default-checked>默认选中</Radio>
        <Radio value="f" :name="`solo-f-${uid}`" checked>已选</Radio>
        <Radio value="c" :name="`solo-c-${uid}`" disabled>未选且禁用</Radio>
        <Radio value="d" :name="`solo-d-${uid}`" checked disabled>已选且禁用</Radio>
        <Radio value="e" :name="`solo-e-${uid}`" invalid>错误</Radio>
      </div>
    </section>

    <section>
      <h3>菱形方案（方案 B）</h3>
      <div data-choice="diamond" class="grid diamond">
        <Radio value="a" :name="`diamond-a-${uid}`">未选</Radio>
        <Radio value="b" :name="`diamond-b-${uid}`" checked>已选</Radio>
        <Radio value="c" :name="`diamond-c-${uid}`" disabled>未选且禁用</Radio>
        <Radio value="d" :name="`diamond-d-${uid}`" checked disabled>已选且禁用</Radio>
      </div>
    </section>

    <section>
      <h3>长标签</h3>
      <div class="narrow">
        <Radio value="long" :name="`long-${uid}`" checked>
          测绘数据归档后同时抄送给下一班的值守人员
        </Radio>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 40rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.grid { display: grid; gap: 0 2rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.diamond { padding: 1rem; border: 1px dashed var(--ef-line-strong); }
.narrow { width: 14rem; padding: 0.75rem; border: 1px dashed var(--ef-line-strong); }
</style>
