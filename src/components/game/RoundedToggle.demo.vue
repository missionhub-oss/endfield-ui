<script setup lang="ts">
/*
 * RoundedToggle 演示：两项 / 三项 / 四项、常态图标、禁用项、无选中、
 * 未知值、空选项、长文字截断、整组禁用与 Field 继承。
 * 选中片切换时按设计规范的弹簧移动。
 */
import { ref } from "vue";
import RoundedToggle from "./RoundedToggle.vue";
import Field from "../form/Field.vue";
import { Crosshair } from "../../icons/Crosshair";

const view = ref("map");
const mode = ref("standard");
const range = ref("local");
const two = ref("on");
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

/* 参考故事里每个选项都带图标，不只是选中项 */
const ranges = [
  { value: "local", label: "本区", icon: true as const },
  { value: "region", label: "大区", icon: true as const },
  { value: "global", label: "全域", icon: true as const },
  { value: "deep", label: "深层", icon: true as const },
];

const twoOptions = [
  { value: "on", label: "ON" },
  { value: "off", label: "OFF" },
];

const longOptions = [
  { value: "a", label: "长文字选项不会撑开整条轨道" },
  { value: "b", label: "另一个很长的选项标签" },
  { value: "c", label: "第三个很长的标签" },
];
</script>

<template>
  <div class="demo">
    <section>
      <h3>三项 · 受控</h3>
      <div class="w-full max-w-75">
        <RoundedToggle v-model="view" aria-label="显示模式" :options="views" />
      </div>
      <output>当前：{{ view }}</output>
    </section>

    <section>
      <h3>两个选项 · 受控</h3>
      <div class="w-full max-w-75">
        <RoundedToggle v-model="two" aria-label="开关" :options="twoOptions" />
      </div>
      <output>当前：{{ two }}</output>
    </section>

    <section>
      <h3>常态图标 · 四项</h3>
      <div class="w-full max-w-75">
        <RoundedToggle v-model="range" aria-label="扫描范围" :options="ranges">
          <template #option-icon>
            <Crosshair class="demo-icon" />
          </template>
        </RoundedToggle>
      </div>
    </section>

    <section>
      <h3>禁用选项</h3>
      <div class="w-full max-w-75">
        <RoundedToggle v-model="mode" aria-label="精度" :options="modes" />
      </div>
    </section>

    <section>
      <h3>无选中</h3>
      <div class="w-full max-w-75">
        <RoundedToggle v-model="none" aria-label="未选择" :options="views" />
      </div>
      <output>值为 {{ none ?? "null" }}，选中片隐藏</output>
    </section>

    <section>
      <h3>未知值 · 不画高亮</h3>
      <div class="w-full max-w-75">
        <RoundedToggle
          model-value="unknown"
          aria-label="未知值"
          :options="views"
        />
      </div>
    </section>

    <section>
      <h3>空选项</h3>
      <div class="w-full max-w-75">
        <RoundedToggle aria-label="空选项" :options="[]" />
      </div>
    </section>

    <section>
      <h3>长文字 · 等宽截断</h3>
      <div class="w-full max-w-75">
        <RoundedToggle
          aria-label="长文字"
          :options="longOptions"
          default-value="a"
        />
      </div>
    </section>

    <section>
      <h3>整组禁用</h3>
      <div class="w-full max-w-75">
        <RoundedToggle
          aria-label="禁用"
          :options="views"
          default-value="list"
          disabled
        />
      </div>
    </section>

    <section>
      <h3>放在 Field 里 · 禁用 / 必填</h3>
      <div class="field-stack w-full max-w-75">
        <Field label="显示模式" required help="新任务的默认视图。">
          <RoundedToggle v-model="view" name="view" :options="views" />
        </Field>
        <Field label="备用模式" disabled>
          <RoundedToggle default-value="map" :options="views" />
        </Field>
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
.w-full { width: 100%; }
.max-w-75 { max-width: 18.75rem; }
.field-stack { display: grid; gap: 1rem; }
/* 圆片是深灰，图标用参考故事的浅灰；变量由控件根提供 */
.demo-icon { color: var(--ef-game-surface); }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
