<script setup lang="ts">
/*
 * Calendar 演示：单日、今天、范围限制、禁用日、区间选择、受控与换语言。
 * “今天”固定成 2026-10-09，预览不会随日期变。
 */
import { computed, ref } from "vue";
import Calendar, { type CalendarValue, type DateRange } from "./Calendar.vue";

const TODAY = "2026-10-09";

const single = ref<CalendarValue>("2026-10-15");
const limited = ref<CalendarValue>("2026-10-12");
const range = ref<DateRange | null>(["2026-10-07", "2026-10-15"]);
const english = ref<CalendarValue>("2026-10-15");
const controlled = ref<CalendarValue>("2026-10-12");
const edge = ref<CalendarValue>("2026-10-01");

const singleText = computed(() => (typeof single.value === "string" ? single.value : "还没选"));
const rangeText = computed(() =>
  range.value === null ? "// 还没选" : `// ${range.value[0]} → ${range.value[1]}`,
);

/* 同一段再确认一次也会发 change；计个数，手动验重复确认仍有事件 */
const rangeChanges = ref(0);
function onRangeChange(next: string | DateRange) {
  if (typeof next !== "string") rangeChanges.value += 1;
}

const isWeekend = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
};

function clearControlled() {
  controlled.value = null;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>单日 / 今天</h3>
      <div class="row row--top">
        <div class="frame">
          <Calendar v-model="single" :today="TODAY" />
        </div>
        <div class="frame">
          <Calendar :today="TODAY" default-value="2026-10-09" />
        </div>
      </div>
      <p class="status">// 选中 {{ singleText }}</p>
    </section>

    <section>
      <h3>范围限制</h3>
      <div class="row row--top">
        <div class="frame">
          <Calendar
            v-model="limited"
            :today="TODAY"
            min="2026-10-05"
            max="2026-10-23"
          />
        </div>
        <div class="frame">
          <Calendar :today="TODAY" :is-date-disabled="isWeekend" />
        </div>
      </div>
    </section>

    <section>
      <h3>选一段</h3>
      <div class="row row--top">
        <div class="frame">
          <Calendar v-model="range" range :today="TODAY" @change="onRangeChange" />
        </div>
        <div class="frame">
          <Calendar
            range
            :today="TODAY"
            :default-value="['2026-10-09', '2026-10-13']"
            :is-date-disabled="isWeekend"
          />
        </div>
      </div>
      <p class="status">{{ rangeText }} · change × {{ rangeChanges }}</p>
      <p class="status">// 同一段再确认一次也算选完，change 会再发一次</p>
    </section>

    <section>
      <h3>受控</h3>
      <div class="row row--top">
        <div class="frame">
          <Calendar v-model="controlled" :today="TODAY" />
        </div>
        <div class="stack">
          <p class="status">// {{ controlled ?? "空" }}</p>
          <button type="button" class="plain-button" @click="clearControlled">清除</button>
          <button type="button" class="plain-button" @click="controlled = '2026-12-24'">
            跳到十二月
          </button>
        </div>
      </div>
    </section>

    <section>
      <h3>换语言，一周从星期日起</h3>
      <div class="frame">
        <Calendar v-model="english" :today="TODAY" locale="en-US" :week-starts-on="0" />
      </div>
    </section>

    <section>
      <h3>端点落在不可选日</h3>
      <div class="row row--top">
        <div class="frame">
          <!-- 起点早于 min：端点仍画实心块，不挂删除线；读屏照常播报不可选 -->
          <Calendar
            v-model="edge"
            :today="TODAY"
            min="2026-10-05"
            max="2026-10-23"
          />
        </div>
      </div>
      <p class="status">// 选中 {{ typeof edge === "string" ? edge : "—" }}，起点在 min 之前</p>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
.row--top { align-items: flex-start; }
.frame { border: 1px solid var(--ef-line); background: var(--ef-surface); padding: 0.75rem; }
.stack { display: grid; gap: 0.5rem; justify-items: start; }
.status { font-family: var(--ef-font-tech); font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.plain-button {
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  padding: 0.375rem 0.75rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  cursor: pointer;
}
.plain-button:hover { background: var(--ef-surface-muted); }
</style>
