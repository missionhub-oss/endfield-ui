<script setup lang="ts">
/*
 * DatePicker 演示：字段、起止两个字段、尺寸与两种外框、错误/必填/禁用、表单、换写法。
 * 文案与日期全部虚构。
 */
import { ref, watch } from "vue";
import DatePicker from "./DatePicker.vue";
import Field from "./Field.vue";

const TODAY = "2026-10-09";

const date = ref<string | null>(null);
const start = ref<string | null>("2026-10-12");
const end = ref<string | null>("2026-10-16");
const sent = ref("还没提交");

const help = ref("只能选今天起三周之内的工作日。");
watch(date, (next) => {
  help.value = next === null ? "只能选今天起三周之内的工作日。" : `已选 ${next}，值就是这个写法。`;
});

const isWeekend = (day: string) => {
  const value = new Date(`${day}T00:00:00Z`).getUTCDay();
  return value === 0 || value === 6;
};

function submit(event: Event) {
  event.preventDefault();
  const data = new FormData(event.currentTarget as HTMLFormElement);
  sent.value = String(data.get("depart"));
}

const fullDate = (value: string) =>
  new Intl.DateTimeFormat("zh-CN", {
    timeZone: "UTC",
    dateStyle: "full",
  }).format(new Date(`${value}T00:00:00Z`));

function keepEnd(next: string | null) {
  if (next !== null && end.value !== null && end.value < next) end.value = next;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>放进字段</h3>
      <div class="field-frame">
        <Field label="发车日期" :help="help">
          <DatePicker
            v-model="date"
            :today="TODAY"
            min="2026-10-09"
            max="2026-10-30"
            :is-date-disabled="isWeekend"
          />
        </Field>
      </div>
    </section>

    <section>
      <h3>起止日期</h3>
      <div class="grid">
        <Field label="从">
          <DatePicker
            v-model="start"
            :today="TODAY"
            @change="keepEnd"
          />
        </Field>
        <Field label="到">
          <DatePicker v-model="end" :today="TODAY" :min="start ?? undefined" />
        </Field>
      </div>
    </section>

    <section>
      <h3>尺寸与两种外框</h3>
      <div class="stack">
        <DatePicker aria-label="小" size="sm" :today="TODAY" default-value="2026-10-09" />
        <DatePicker aria-label="中" :today="TODAY" default-value="2026-10-09" />
        <DatePicker aria-label="大" size="lg" :today="TODAY" default-value="2026-10-09" />
        <div class="sunken">
          <DatePicker aria-label="描边" variant="outline" :today="TODAY" placeholder="放在凹陷底色里时用描边" />
        </div>
      </div>
    </section>

    <section>
      <h3>错误、必填与禁用</h3>
      <div class="stack stack--wide">
        <Field label="到站日期" error="这一天这个站不收货，换一天。">
          <DatePicker :today="TODAY" default-value="2026-10-11" />
        </Field>
        <Field label="验收日期" required help="必填的字段，面板里没有“清除”。">
          <DatePicker :today="TODAY" default-value="2026-10-14" />
        </Field>
        <Field label="归档日期" disabled>
          <DatePicker :today="TODAY" default-value="2026-09-30" />
        </Field>
      </div>
    </section>

    <section>
      <h3>随表单提交</h3>
      <form class="stack" @submit="submit">
        <Field label="发车日期">
          <DatePicker name="depart" :today="TODAY" default-value="2026-10-12" />
        </Field>
        <button type="submit" class="plain-button">提交</button>
        <p class="status">// {{ sent }}</p>
      </form>
    </section>

    <section>
      <h3>换一种写法</h3>
      <DatePicker
        aria-label="完整日期"
        :today="TODAY"
        default-value="2026-10-09"
        :format="fullDate"
      />
    </section>

    <section>
      <h3>局部主题与反色</h3>
      <div class="themes">
        <div class="theme-block" data-theme="dark">
          <DatePicker aria-label="暗色局部主题" :today="TODAY" default-value="2026-10-12" />
        </div>
        <div class="theme-block" data-theme="inverse">
          <DatePicker aria-label="反色局部主题" :today="TODAY" default-value="2026-10-16" />
        </div>
      </div>
    </section>

    <section>
      <h3>默认打开</h3>
      <DatePicker
        aria-label="默认打开"
        :today="TODAY"
        default-value="2026-10-15"
        default-open
      />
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
.field-frame { max-width: 20rem; }
.grid { display: grid; gap: 1rem; }
@media (min-width: 40rem) { .grid { grid-template-columns: 1fr 1fr; } }
.themes { display: grid; gap: 1rem; }
@media (min-width: 40rem) { .themes { grid-template-columns: 1fr 1fr; } }
.theme-block { border: 1px solid var(--ef-line); background: var(--ef-surface); padding: 1rem; }
.stack { display: grid; gap: 1rem; max-width: 20rem; }
.stack--wide { max-width: 26rem; }
.sunken { background: var(--ef-surface-sunken); padding: 1rem; }
.status { font-family: var(--ef-font-tech); font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.plain-button {
  justify-self: start;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  padding: 0.375rem 0.75rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  cursor: pointer;
}
.plain-button:hover { background: var(--ef-surface-muted); }
</style>
