<script setup lang="ts">
/*
 * RadioGroup 演示：竖排、横排、禁用、Field 包裹、菱形方案与受控值。
 * 子项用 Radio。
 */
import { ref } from "vue";
import Field from "./Field.vue";
import Radio from "./Radio.vue";
import RadioGroup from "./RadioGroup.vue";

const precision = ref("standard");
const scope = ref("all");
const diamondPrecision = ref("standard");
</script>

<template>
  <div class="demo">
    <section>
      <h3>竖排（默认）</h3>
      <RadioGroup v-model="precision" aria-label="测绘精度">
        <Radio value="draft">草图</Radio>
        <Radio value="standard">标准</Radio>
        <Radio value="fine" disabled>精细（暂不可用）</Radio>
      </RadioGroup>
      <output class="readout">// 当前：{{ precision }}</output>
    </section>

    <section>
      <h3>横排</h3>
      <RadioGroup v-model="scope" aria-label="归档范围" orientation="horizontal">
        <Radio value="all">全部</Radio>
        <Radio value="mine">仅本班</Radio>
        <Radio value="none">不归档</Radio>
      </RadioGroup>
    </section>

    <section>
      <h3>整组禁用</h3>
      <RadioGroup aria-label="已锁定的选项" default-value="b" disabled>
        <Radio value="a">禁用未选</Radio>
        <Radio value="b">禁用已选</Radio>
      </RadioGroup>
    </section>

    <section>
      <h3>放进 Field</h3>
      <div class="grid">
        <Field
          group
          label="测绘精度"
          help="只影响这台终端。"
          required
        >
          <RadioGroup v-model="precision">
            <Radio value="draft">草图</Radio>
            <Radio value="standard">标准</Radio>
            <Radio value="fine">精细</Radio>
          </RadioGroup>
        </Field>

        <Field
          group
          label="值守班次"
          error="还没选班次，请选一个。"
        >
          <RadioGroup>
            <Radio value="a">甲班</Radio>
            <Radio value="b">乙班</Radio>
            <Radio value="c">丙班</Radio>
          </RadioGroup>
        </Field>

        <Field
          group
          label="归档范围"
          help="归档后不能修改。"
          disabled
        >
          <RadioGroup default-value="all" orientation="horizontal">
            <Radio value="all">全部</Radio>
            <Radio value="mine">仅本班</Radio>
          </RadioGroup>
        </Field>
      </div>
    </section>

    <section>
      <h3>菱形方案</h3>
      <div data-choice="diamond">
        <Field group label="测绘精度（单选）">
          <RadioGroup v-model="diamondPrecision">
            <Radio value="draft">草图</Radio>
            <Radio value="standard">标准</Radio>
            <Radio value="fine">精细</Radio>
          </RadioGroup>
        </Field>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 44rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.grid { display: grid; gap: 1.5rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
@media (max-width: 40rem) { .grid { grid-template-columns: 1fr; } }
</style>
