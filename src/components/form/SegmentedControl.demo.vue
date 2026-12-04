<script setup lang="ts">
/*
 * SegmentedControl 演示：三档尺寸、两种画法、图标、状态、Field。
 * 每一段用 Segment；表单提交后才报错、才显示提交结果。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Field from "./Field.vue";
import Input from "./Input.vue";
import Segment from "./Segment.vue";
import SegmentedControl from "./SegmentedControl.vue";
import Select from "./Select.vue";

const sizes = ["sm", "md", "lg"] as const;
const periods = [
  { value: "day", label: "每天" },
  { value: "week", label: "每周" },
] as const;

const clock = ref("24");
const shift = ref("");
const missing = ref(false);
const submitted = ref<string | null>(null);

/* 用原生表单读值：和参考故事一样，没选班次时提交才报错 */
function submit(event: Event) {
  const data = new FormData(event.currentTarget as HTMLFormElement);
  const shiftValue = data.get("shift");
  missing.value = shiftValue === null;
  submitted.value =
    shiftValue === null
      ? null
      : `clock=${data.get("clock")}&shift=${shiftValue}`;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档尺寸</h3>
      <div class="column">
        <SegmentedControl
          v-for="size in sizes"
          :key="size"
          default-value="standard"
          :size="size"
          :aria-label="`密度（${size}）`"
        >
          <Segment value="compact">紧凑</Segment>
          <Segment value="standard">标准</Segment>
          <Segment value="loose">宽松</Segment>
        </SegmentedControl>
      </div>
    </section>

    <section>
      <h3>描边（放在凹陷底色的区域里）</h3>
      <div class="sunken">
        <Field label="检索">
          <Input variant="outline" placeholder="标题里的关键词" />
        </Field>
        <Field label="视图">
          <SegmentedControl default-value="grid" variant="outline">
            <Segment value="grid">网格</Segment>
            <Segment value="list">列表</Segment>
          </SegmentedControl>
        </Field>
      </div>
    </section>

    <section>
      <h3>带图标；只有图标</h3>
      <div class="column">
        <SegmentedControl default-value="grid" aria-label="视图">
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

        <SegmentedControl default-value="list" aria-label="视图（只有图标）">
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
        </SegmentedControl>
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="column">
        <SegmentedControl aria-label="还没选">
          <Segment value="a">甲班</Segment>
          <Segment value="b">乙班</Segment>
          <Segment value="c">丙班</Segment>
        </SegmentedControl>
        <SegmentedControl aria-label="整组禁用" default-value="b" disabled>
          <Segment value="a">甲班</Segment>
          <Segment value="b">乙班</Segment>
          <Segment value="c">丙班</Segment>
        </SegmentedControl>
        <SegmentedControl aria-label="一段禁用" default-value="a">
          <Segment value="a">甲班</Segment>
          <Segment value="b">乙班</Segment>
          <Segment value="c" disabled>丙班（停用）</Segment>
        </SegmentedControl>
      </div>
    </section>

    <section>
      <h3>放进字段，随表单提交</h3>
      <form class="field-column" novalidate @submit.prevent="submit">
        <Field label="时间显示" help="只影响这台终端。">
          <SegmentedControl v-model="clock" name="clock">
            <Segment value="24">24 小时</Segment>
            <Segment value="12">12 小时</Segment>
          </SegmentedControl>
        </Field>

        <Field
          label="值守班次"
          required
          :error="missing ? '还没选班次，请选一个。' : undefined"
        >
          <SegmentedControl
            v-model="shift"
            name="shift"
            class="stretch"
            @value-change="missing = false"
          >
            <Segment value="a">甲班</Segment>
            <Segment value="b">乙班</Segment>
            <Segment value="c">丙班</Segment>
          </SegmentedControl>
        </Field>

        <Field label="上报周期">
          <Select :items="periods" default-value="day" />
        </Field>

        <div class="actions">
          <Button type="submit">保存</Button>
          <output class="readout">{{ submitted ?? "// 还没提交" }}</output>
        </div>
      </form>
    </section>

    <section>
      <h3>窄容器里不溢出</h3>
      <div class="narrow">
        <SegmentedControl aria-label="上报周期" default-value="week">
          <Segment value="day">每天上报一次</Segment>
          <Segment value="week">每周上报一次</Segment>
          <Segment value="month">每月上报一次</Segment>
        </SegmentedControl>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 48rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.column { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; }
.field-column { display: grid; gap: 1.5rem; max-width: 24rem; }
.sunken {
  display: grid;
  align-items: end;
  gap: 1rem;
  padding: 1rem;
  background: var(--ef-surface-sunken);
}
.stretch { width: 100%; }
.actions { display: flex; align-items: center; gap: 1rem; }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.narrow { width: 14rem; padding: 0.75rem; border: 1px dashed var(--ef-line-strong); }
</style>
