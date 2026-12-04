<script setup lang="ts">
/*
 * Select 演示：尺寸与外框、字段、分组、多选、长列表、深色面板、错误与禁用。
 * 只搭我们自己的组件；演示页需要的按钮用普通 HTML。
 */
import { ref } from "vue";
import Select from "./Select.vue";
import SelectGroup from "./SelectGroup.vue";
import SelectItem from "./SelectItem.vue";
import SelectSeparator from "./SelectSeparator.vue";
import Field from "./Field.vue";

const regions = [
  { value: "valley", label: "四号谷地" },
  { value: "ridge", label: "北岭" },
  { value: "basin", label: "盐湖盆地" },
  { value: "delta", label: "三角洲（未开放）", disabled: true },
];

const channels = [
  { value: "site", label: "站内信" },
  { value: "mail", label: "邮件" },
  { value: "sms", label: "短信" },
  { value: "pager", label: "值班呼叫" },
  { value: "radio", label: "无线电（未接入）", disabled: true },
];

const batches = Array.from({ length: 30 }, (_, index) => ({
  value: String(index + 1),
  label: `第 ${index + 1} 批`,
}));

const region = ref<string | null>(null);
const picked = ref<string[]>(["site", "mail"]);
const onlyCount = ref<string[]>(["site", "mail", "sms"]);
</script>

<template>
  <div class="demo">
    <section>
      <h3>尺寸与两种外框</h3>
      <div class="stack">
        <Select :items="regions" size="sm" aria-label="小号" default-value="valley" />
        <Select :items="regions" size="md" aria-label="中号" default-value="ridge" />
        <Select :items="regions" size="lg" aria-label="大号" default-value="basin" />
        <div class="sunken">
          <Select :items="regions" variant="outline" aria-label="描边" placeholder="outline" />
        </div>
      </div>
    </section>

    <section>
      <h3>放进字段</h3>
      <div class="stack">
        <Field
          label="默认地区"
          required
          help="决定新任务从哪条补给线出发"
          :error="region === null ? '请选一个地区' : undefined"
        >
          <Select v-model="region" :items="regions" placeholder="请选择" />
        </Field>
        <Field label="备用地区" disabled help="先选默认地区">
          <Select :items="regions" placeholder="请选择" />
        </Field>
      </div>
    </section>

    <section>
      <h3>分组与分隔线</h3>
      <Select :items="regions" aria-label="地区（分组）" default-value="ridge">
        <SelectGroup label="已勘探">
          <SelectItem value="valley">四号谷地</SelectItem>
          <SelectItem value="ridge">北岭</SelectItem>
          <SelectItem value="basin">盐湖盆地</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup label="未开放">
          <SelectItem value="delta" disabled>三角洲</SelectItem>
        </SelectGroup>
      </Select>
    </section>

    <section>
      <h3>多选</h3>
      <div class="stack">
        <Field label="通知渠道" help="可以多选；选了不关面板。">
          <Select v-model="picked" multiple :items="channels" placeholder="不通知" />
        </Field>
        <Select
          v-model="onlyCount"
          multiple
          :items="channels"
          aria-label="通知渠道（只写个数）"
        >
          <template #value="{ selected }">
            已选 {{ selected.length }} 个渠道
          </template>
        </Select>
        <Select
          multiple
          :items="channels"
          aria-label="通知渠道（深色面板）"
          panel-variant="strong"
          :default-value="['pager']"
        />
      </div>
    </section>

    <section>
      <h3>深色面板与长列表</h3>
      <div class="stack">
        <Select
          :items="regions"
          aria-label="语言"
          panel-variant="strong"
          default-value="valley"
        />
        <Select :items="batches" aria-label="批次" default-value="12" />
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="stack">
        <Field label="地区" error="这个地区暂时关闭了。">
          <Select :items="regions" default-value="basin" />
        </Field>
        <Field label="地区" disabled>
          <Select :items="regions" default-value="ridge" />
        </Field>
        <div class="narrow">
          <Select
            :items="[
              { value: 'a', label: '第七勘探区临时补给站' },
              { value: 'b', label: '北岭' },
            ]"
            aria-label="站点"
            default-value="a"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; max-width: 34rem; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stack { display: grid; gap: 1rem; }
.sunken { background: var(--ef-surface-sunken); padding: 0.75rem; }
.narrow { width: 10rem; border: 1px dashed var(--ef-line-strong); padding: 0.75rem; }
</style>
