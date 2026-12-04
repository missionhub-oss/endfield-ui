<script setup lang="ts">
/*
 * RollingNumber 演示：入场滚动、重播、格式（小数/负数/百分比/千分位）、
 * 放进数据行带、不滚的静态值。单独摆出来时套一层统计块那样的大号等宽数字。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import DataRow from "./DataRow.vue";
import DataRowList from "./DataRowList.vue";
import RollingNumber from "./RollingNumber.vue";
import Stat from "./Stat.vue";

const run = ref(0);
const percent = (value: number) => `${Math.round(value * 100)}%`;

function replay() {
  run.value += 1;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>Playground</h3>
      <p class="figure">
        <RollingNumber :value="1280" />
      </p>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="stack">
        <Stat
          :key="run"
          label="TOTAL"
          unit="件"
          delta="+6%"
        >
          <template #value><RollingNumber :value="1280" /></template>
        </Stat>
        <Button size="sm" @click="replay">重播</Button>
        <p class="note">
          数字从 0 滚到终值，进入视口时只滚一次。滚的时候宽度由终值占着，
          旁边的单位和增量签不动。
        </p>
      </div>
    </section>

    <section>
      <h3>小数、负数、自定义写法</h3>
      <div class="row row--baseline">
        <Stat label="DEPTH" unit="m">
          <template #value><RollingNumber :value="42.5" /></template>
        </Stat>
        <Stat label="BALANCE" unit="件">
          <template #value><RollingNumber :value="-320" /></template>
        </Stat>
        <Stat label="RATE">
          <template #value>
            <RollingNumber :value="0.86" :format="percent" />
          </template>
        </Stat>
        <Stat label="OUTPUT" unit="件">
          <template #value><RollingNumber :value="1280640" /></template>
        </Stat>
      </div>
    </section>

    <section>
      <h3>放进数据行带</h3>
      <DataRowList
        class="data-rows"
        label="今日产出"
        :columns="{
          name: '名称',
          trend: '走势',
          value: '当前',
          reference: '上限',
        }"
      >
        <DataRow
          name="合金板材"
          :series="[42, 58, 51, 77, 69, 88, 80, 96]"
          tone="info"
          reference="1,500"
        >
          <template #value><RollingNumber :value="1280" /></template>
        </DataRow>
        <DataRow
          name="冷却液"
          :series="[64, 60, 71, 55, 62, 48, 57, 44]"
          tone="danger"
          reference="300"
        >
          <template #value><RollingNumber :value="342" /></template>
        </DataRow>
      </DataRowList>
    </section>

    <section>
      <h3>不滚</h3>
      <p class="figure">
        <RollingNumber :value="1280" :animate="false" />
      </p>
    </section>
  </div>
</template>

<style scoped lang="scss">
.demo {
  display: grid;
  gap: 2rem;
}

section {
  display: grid;
  gap: 0.75rem;
}

h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.figure {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-4xl);
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.stack {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.5rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 3rem;
}

.row--baseline {
  align-items: flex-end;
}

.data-rows {
  max-width: 42rem;
}

.note {
  max-width: 32rem;
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
</style>
