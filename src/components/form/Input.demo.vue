<script setup lang="ts">
/*
 * Input 演示：两种变体、三种尺寸、前后内容、原生初值与属性、错误、禁用、只读。
 */
import { ref } from "vue";
import Input from "./Input.vue";
import Field from "./Field.vue";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";

const text = ref("SEVENTH");
const qty = ref("12");
</script>

<template>
  <div class="demo">
    <Input v-model="text" aria-label="示例输入" placeholder="凹陷底（默认）" />
    <Input v-model="text" variant="outline" aria-label="示例输入" placeholder="四边描边" />

    <div class="row">
      <Input v-model="text" size="sm" aria-label="小号示例" placeholder="小号 32" />
      <Input v-model="text" size="md" aria-label="中号示例" placeholder="中号 40" />
      <Input v-model="text" size="lg" aria-label="大号示例" placeholder="大号 56" />
    </div>

    <Input default-value="SEVENTH" aria-label="默认值示例" placeholder="default-value 初始内容" />
    <Input value="SEVENTH" aria-label="原生 value 示例" placeholder="原生 value 初始内容" />
    <label class="demo-label" for="demo-codename">原生 id 关联</label>
    <Input id="demo-codename" default-value="SEVENTH" />
    <Input model-value="SEVENTH" style="letter-spacing: 0.12em" aria-label="内联样式示例" />

    <Input v-model="text" aria-label="带开始图标的输入">
      <template #start><Crosshair :size="16" /></template>
    </Input>

    <Input v-model="qty" aria-label="带图标的数量">
      <template #start><Lock :size="16" /></template>
      <template #end>单位</template>
    </Input>

    <Input v-model="qty" invalid aria-label="带单位与图标的错误数量">
      <template #start><Crosshair :size="16" /></template>
      <template #end>件</template>
    </Input>

    <Input v-model="text" invalid aria-label="错误示例" placeholder="错误态" />
    <Input model-value="禁用" disabled aria-label="禁用示例" />
    <Input model-value="只读" readonly aria-label="只读示例" />
    <Input model-value="只读但保留底线" readonly readonly-line aria-label="只读保留底线示例" />
    <Input model-value="SEVENTH-7" readonly invalid aria-label="只读错误示例" />

    <div class="stack">
      <Field label="默认" help="悬停时底边深一档，聚焦时墨线从左往右擦出。">
        <Input aria-label="默认字段" placeholder="例如 SEVENTH" />
      </Field>
      <Field label="已填写">
        <Input model-value="SEVENTH" aria-label="已填写字段" />
      </Field>
      <Field label="错误" error="代号只能包含字母，去掉数字和横线。">
        <Input model-value="SEVENTH-7" invalid aria-label="错误字段" />
      </Field>
      <Field label="禁用" help="归档后不可修改。">
        <Input model-value="SEVENTH" disabled aria-label="禁用字段" />
      </Field>
      <Field label="只读">
        <Input model-value="SEVENTH" readonly aria-label="只读字段" />
      </Field>
    </div>

    <div class="stack outline">
      <Field label="描边 / 错误" error="代号只能包含字母。">
        <Input variant="outline" model-value="SEVENTH-7" invalid aria-label="描边错误字段" />
      </Field>
      <Field label="描边 / 错误 + 单位" error="数量不能超过库存 64 件。">
        <Input variant="outline" model-value="128" invalid inputmode="numeric" aria-label="描边错误数量">
          <template #end>件</template>
        </Input>
      </Field>
      <Field label="描边 / 禁用">
        <Input variant="outline" model-value="SEVENTH" disabled aria-label="描边禁用字段" />
      </Field>
      <Field label="描边 / 只读">
        <Input variant="outline" model-value="SEVENTH" readonly aria-label="描边只读字段" />
      </Field>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1rem; max-width: 28rem; }
.row { display: grid; gap: 0.75rem; }
.stack { display: grid; gap: 1.25rem; }
.demo-label { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.outline {
  padding: 1rem;
  background: var(--ef-surface-sunken);
}
</style>

