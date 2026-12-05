<script setup lang="ts">
/*
 * Countdown 演示：充裕、紧迫、已结束；两档尺寸；到期触发一次事件；自定义天单位、到期内容与截止说明。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Countdown from "./Countdown.vue";

const SECOND = 1000;
const HOUR = 3600 * SECOND;
const DAY = 24 * HOUR;

// 相对“打开页面的那一刻”取截止时间，演示才一直有效
const opened = Date.now();

const deadline = ref(Date.now() + 6 * SECOND);
const expired = ref(false);

function restart() {
  expired.value = false;
  deadline.value = Date.now() + 6 * SECOND;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>充裕、紧迫、已结束</h3>
      <div class="stack">
        <div v-for="size in (['md', 'sm'] as const)" :key="size" class="row">
          <Countdown :size="size" :to="opened + 3 * DAY + 4 * HOUR" />
          <Countdown :size="size" :to="opened + 2 * HOUR + 14 * 60 * SECOND" />
          <Countdown :size="size" :to="opened - SECOND" />
        </div>
      </div>
    </section>

    <section>
      <h3>自定义：天单位、到期文字、紧迫门槛</h3>
      <div class="row">
        <Countdown :to="opened + 12 * HOUR" day-unit="d" expired-label="已截止" />
        <Countdown :to="opened + 20 * SECOND" :urgent-within="30 * SECOND" />
      </div>
    </section>

    <section>
      <h3>到期</h3>
      <!-- 参考故事用 items-start：到期胶囊保持内容宽，不被 flex 列拉成整行 -->
      <div class="stack stack--start">
        <Countdown
          :to="deadline"
          :urgent-within="3 * SECOND"
          @expire="expired = true"
        />
        <p class="readout">
          // {{ expired ? "expire 已触发。" : "剩 3 秒时进入紧迫态，到点后触发 expire。" }}
        </p>
        <div><Button variant="light" size="sm" @click="restart">重新开始</Button></div>
      </div>
    </section>

    <section>
      <h3>自定义截止说明与到期内容</h3>
      <div class="row">
        <Countdown :to="opened + DAY">
          <template #deadline>UTC 交付窗口前有效</template>
        </Countdown>
        <Countdown :to="opened - SECOND">
          <template #expired><strong>已归档</strong></template>
        </Countdown>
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
.stack { display: flex; flex-direction: column; gap: 1rem; }
/* 只给到期段：胶囊按内容宽显示，其余段保持整行 */
.stack--start { align-items: flex-start; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.readout {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
</style>
