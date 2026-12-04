<script setup lang="ts">
/*
 * RoundedToggle 演示：两项 / 三项 / 四项、图标、禁用项、无选中。
 * 选中片切换时按设计规范的弹簧移动。
 */
import { ref } from "vue";
import RoundedToggle from "./RoundedToggle.vue";
import { Check } from "../../icons/Check";

const view = ref("map");
const mode = ref("standard");
const range = ref("local");
const none = ref<string | null>(null);

const views = [
  { value: "map", label: "地图" },
  { value: "list", label: "列表" },
  { value: "detail", label: "详情" },
];

const modes = [
  { value: "standard", label: "标准" },
  { value: "high", label: "高精度", disabled: true },
  { value: "quick", label: "快速" },
];

const ranges = [
  { value: "local", label: "本区", icon: true as const },
  { value: "region", label: "大区", icon: true as const },
  { value: "global", label: "全域", icon: true as const },
  { value: "deep", label: "深层", icon: true as const },
];
</script>

<template>
  <div class="demo">
    <section>
      <h3>三项 · 受控</h3>
      <div class="w-80">
        <RoundedToggle v-model="view" aria-label="显示模式" :options="views" />
      </div>
      <output>当前：{{ view }}</output>
    </section>

    <section>
      <h3>禁用选项</h3>
      <div class="w-96">
        <RoundedToggle v-model="mode" aria-label="精度" :options="modes" />
      </div>
    </section>

    <section>
      <h3>图标与四项</h3>
      <div class="w-full max-w-lg">
        <RoundedToggle v-model="range" aria-label="扫描范围" :options="ranges">
          <template #option-icon="{ checked }">
            <Check v-if="checked" :size="12" />
          </template>
        </RoundedToggle>
      </div>
    </section>

    <section>
      <h3>无选中</h3>
      <div class="w-80">
        <RoundedToggle v-model="none" aria-label="未选择" :options="views" />
      </div>
      <output>值为 {{ none ?? "null" }}，选中片隐藏</output>
    </section>

    <section>
      <h3>整组禁用</h3>
      <div class="w-80">
        <RoundedToggle aria-label="禁用" :options="views" default-value="list" disabled />
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; color: var(--ef-ink); }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.w-80 { width: 20rem; }
.w-96 { width: 24rem; }
.w-full { width: 100%; }
.max-w-lg { max-width: 32rem; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
