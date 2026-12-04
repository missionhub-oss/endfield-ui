<script setup lang="ts">
/*
 * Slider 演示：单值、区间、刻度、动态步长、尺寸/禁用、百分比格式、菱形方案。
 * 区间要传两个数；单值传一个数。
 */
import { computed, ref } from "vue";
import Field from "./Field.vue";
import Segment from "./Segment.vue";
import SegmentedControl from "./SegmentedControl.vue";
import Slider, { type SliderMark } from "./Slider.vue";

const volume = ref(40);
const range = ref<[number, number]>([20, 60]);
const minutes = ref(30);
const scale = ref(1);

/* 动态步长：0.1 / 0.5 / 1 随时切换，滑块立刻按新精度吸附 */
const stepKey = ref("0.5");
const step = computed(() => Number(stepKey.value));
const precise = ref(12.5);
const committed = ref<number | null>(null);

const marks: SliderMark[] = [
  { value: 0, label: "关" },
  { value: 15, label: "15 分" },
  { value: 30, label: "30 分" },
  { value: 45, label: "45 分" },
  { value: 60, label: "1 时" },
];

/* 值的事件是 number | [number, number] 的联合；按形状收窄 */
function setVolume(value: number | [number, number]) {
  if (typeof value === "number") volume.value = value;
}
function setRange(value: number | [number, number]) {
  if (Array.isArray(value)) range.value = [value[0] ?? 0, value[1] ?? 0];
}
function setMinutes(value: number | [number, number]) {
  if (typeof value === "number") minutes.value = value;
}
function setScale(value: number | [number, number]) {
  if (typeof value === "number") scale.value = value;
}
function setPrecise(value: number | [number, number]) {
  if (typeof value === "number") precise.value = value;
}
function onCommitted(value: number | [number, number]) {
  if (typeof value === "number") committed.value = value;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>单值</h3>
      <Slider
        :model-value="volume"
        aria-label="音量"
        show-value
        @value-change="setVolume"
      />
      <output class="readout">// 音量 {{ volume }}</output>
    </section>

    <section>
      <h3>范围</h3>
      <Field
        label="载重（吨）"
        :help="`只看 ${range[0]} 到 ${range[1]} 吨之间的批次。两个滑块至少隔 5 吨。`"
      >
        <Slider
          :model-value="range"
          :max="120"
          :step="5"
          :min-steps-between-values="1"
          show-value
          @value-change="setRange"
        />
      </Field>
    </section>

    <section>
      <h3>刻度</h3>
      <Slider
        :model-value="minutes"
        aria-label="巡检间隔"
        :max="60"
        :step="15"
        :marks="marks"
        @value-change="setMinutes"
      />
      <output class="readout">// 每 {{ minutes }} 分钟</output>
    </section>

    <section>
      <h3>放进字段：百分比</h3>
      <Field label="界面缩放" help="只影响这台设备。拖的时候下面的字跟着变。">
        <Slider
          :model-value="scale"
          :min="0.8"
          :max="1.4"
          :step="0.05"
          :format="{ style: 'percent' }"
          show-value
          @value-change="setScale"
        />
        <p class="sample" :style="{ fontSize: `${scale}rem` }">
          北区七号站 · 到站 12 批
        </p>
      </Field>
    </section>

    <section>
      <h3>动态步长与提交</h3>
      <SegmentedControl v-model="stepKey" size="sm" aria-label="步长">
        <Segment value="0.1">0.1</Segment>
        <Segment value="0.5">0.5</Segment>
        <Segment value="1">1</Segment>
      </SegmentedControl>
      <Slider
        :model-value="precise"
        :max="20"
        :step="step"
        aria-label="精确值"
        show-value
        @value-change="setPrecise"
        @value-committed="onCommitted"
      />
      <output class="readout">// 提交 {{ committed ?? "—" }}</output>
    </section>

    <section>
      <h3>尺寸与禁用</h3>
      <div class="column">
        <Slider aria-label="紧凑" size="sm" :default-value="30" show-value />
        <Slider aria-label="默认" :default-value="60" show-value />
        <Slider aria-label="禁用" :default-value="45" show-value disabled />
        <Slider
          aria-label="禁用的范围"
          :default-value="[20, 70]"
          show-value
          disabled
        />
      </div>
    </section>

    <section>
      <h3>菱形方案</h3>
      <div data-choice="diamond" class="column">
        <Slider aria-label="音量" :default-value="40" show-value />
        <Slider aria-label="范围" :default-value="[25, 75]" show-value />
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 24rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.column { display: flex; flex-direction: column; gap: 1rem; }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.sample {
  margin: 0.5rem 0 0;
  border-left: 4px solid var(--ef-ink);
  padding-left: 0.75rem;
  color: var(--ef-ink-secondary);
}
</style>
