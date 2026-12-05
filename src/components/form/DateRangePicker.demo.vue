<script setup lang="ts">
/*
 * DateRangePicker 演示：两下选区、范围限制、尺寸与两种外框、状态、表单、同一天与换写法。
 * 文案与日期全部虚构。
 */
import { computed, h, ref } from "vue";
import DateRangePicker from "./DateRangePicker.vue";
import Field from "./Field.vue";
import type { DateRange } from "./Calendar.vue";

const TODAY = "2026-10-09";
const DAY = 86_400_000;

const range = ref<DateRange | null>(null);
const sent = ref("还没提交");

const days = computed(() =>
  range.value === null
    ? 0
    : Math.round((Date.parse(range.value[1]) - Date.parse(range.value[0])) / DAY) + 1,
);
const help = computed(() =>
  range.value === null
    ? "点两下：先起始日，再结束日。两头都算。"
    : `已选 ${range.value[0]} 到 ${range.value[1]}，共 ${days.value} 天。`,
);

const isWeekend = (day: string) => {
  const value = new Date(`${day}T00:00:00Z`).getUTCDay();
  return value === 0 || value === 6;
};

function submit(event: Event) {
  event.preventDefault();
  const data = new FormData(event.currentTarget as HTMLFormElement);
  sent.value = `from=${data.get("from")}&to=${data.get("to")}`;
}

const customFormat = (value: string) =>
  `${Number(value.slice(5, 7))} 月 ${Number(value.slice(8))} 日`;

/* 提示与占位可以直接给标记：不必再开插槽 */
const markedPlaceholder = h("span", null, [
  "选",
  h("em", { class: "mark" }, "起止"),
  "日期",
]);
const markedHint = h("span", null, [
  "先点",
  h("strong", null, "起始日"),
  "，再点结束日。",
]);
</script>

<template>
  <div class="demo">
    <section>
      <h3>放进字段</h3>
      <div class="field-frame">
        <Field label="发车日期" :help="help">
          <DateRangePicker v-model="range" :today="TODAY" />
        </Field>
      </div>
    </section>

    <section>
      <h3>个别日子不可选，范围有限</h3>
      <div class="field-frame">
        <Field label="发车日期" help="只能选十月里的工作日；可以跨过周末。">
          <DateRangePicker
            :today="TODAY"
            min="2026-10-01"
            max="2026-10-31"
            :is-date-disabled="isWeekend"
            :default-value="['2026-10-09', '2026-10-13']"
          />
        </Field>
      </div>
    </section>

    <section>
      <h3>尺寸与两种外框</h3>
      <div class="stack">
        <DateRangePicker aria-label="小" size="sm" :today="TODAY" :default-value="['2026-10-03', '2026-10-12']" />
        <DateRangePicker aria-label="中" :today="TODAY" :default-value="['2026-10-03', '2026-10-12']" />
        <DateRangePicker aria-label="大" size="lg" :today="TODAY" :default-value="['2026-10-03', '2026-10-12']" />
        <div class="sunken">
          <DateRangePicker aria-label="描边" variant="outline" :today="TODAY" placeholder="放在凹陷底色里时用描边" />
        </div>
      </div>
    </section>

    <section>
      <h3>错误、必填与禁用</h3>
      <div class="stack stack--wide">
        <Field label="检修窗口" error="这一段里有已经排满的日子，换一段。">
          <DateRangePicker :today="TODAY" :default-value="['2026-10-12', '2026-10-14']" />
        </Field>
        <Field label="验收窗口" required help="必填的字段，面板里没有“清除”。">
          <DateRangePicker :today="TODAY" :default-value="['2026-10-20', '2026-10-22']" />
        </Field>
        <Field label="归档窗口" disabled>
          <DateRangePicker :today="TODAY" :default-value="['2026-09-28', '2026-09-30']" />
        </Field>
      </div>
    </section>

    <section>
      <h3>随表单提交</h3>
      <form class="stack" @submit="submit">
        <Field label="发车日期">
          <DateRangePicker
            :today="TODAY"
            start-name="from"
            end-name="to"
            :default-value="['2026-10-12', '2026-10-16']"
          />
        </Field>
        <button type="submit" class="plain-button">提交</button>
        <p class="status">// {{ sent }}</p>
      </form>
    </section>

    <section>
      <h3>起止是同一天</h3>
      <DateRangePicker aria-label="同一天" :today="TODAY" :default-value="['2026-10-09', '2026-10-09']" />
    </section>

    <section>
      <h3>换一种写法</h3>
      <DateRangePicker
        aria-label="换写法"
        :today="TODAY"
        :default-value="['2026-10-03', '2026-10-12']"
        :format="customFormat"
      />
    </section>

    <section>
      <h3>默认打开</h3>
      <DateRangePicker
        aria-label="默认打开"
        :today="TODAY"
        :default-value="['2026-10-07', '2026-10-15']"
        default-open
      />
    </section>

    <section>
      <h3>提示与占位可以直接给标记</h3>
      <DateRangePicker
        aria-label="带标记的提示"
        :today="TODAY"
        :placeholder="markedPlaceholder"
        :hint="markedHint"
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
.field-frame { max-width: 22rem; }
.stack { display: grid; gap: 1rem; max-width: 22rem; }
.stack--wide { max-width: 28rem; }
.sunken { background: var(--ef-surface-sunken); padding: 1rem; }
.status { font-family: var(--ef-font-tech); font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.mark { color: var(--ef-ink-secondary); font-style: normal; }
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
