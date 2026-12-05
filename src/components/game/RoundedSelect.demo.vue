<script setup lang="ts">
/*
 * RoundedSelect 演示：默认值、占位、禁用、错误态、左右内容、长列表、窄容器。
 * 面板挂在 body 下，滚动条是 DOM 上的细轨。
 * 默认展开的面板由按钮按需挂载、再按需卸载，组件墙上不会常驻一层浮层。
 */
import { ref } from "vue";
import RoundedSelect from "./RoundedSelect.vue";
import Field from "../form/Field.vue";

const region = ref<string | null>("valley");
const empty = ref<string | null>(null);
const disabled = ref(false);
const openPreview = ref(false);
const submitted = ref("");

const regions = [
  { value: "valley", label: "四号谷地" },
  { value: "wuling", label: "武陵" },
  { value: "other", label: "其他" },
];

const decorated = [
  { value: "valley", label: "四号谷地", left: true as const, right: "01" },
  { value: "wuling", label: "武陵", left: true as const, right: "02" },
  { value: "other", label: "其他", left: true as const, right: "未开放", disabled: true },
];

const batches = Array.from({ length: 30 }, (_, index) => ({
  value: String(index + 1),
  label: `第 ${index + 1} 批`,
}));

function onSubmit(event: Event) {
  event.preventDefault();
  submitted.value = String(
    new FormData(event.currentTarget as HTMLFormElement).get("region") ?? "",
  );
}

/* 展开的预览面板在关闭时卸载，演示页与组件墙不会常驻一层浮层 */
function onPreviewOpenChange(open: boolean) {
  if (!open) openPreview.value = false;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <div class="w-64">
        <RoundedSelect v-model="region" aria-label="地区" :options="regions" />
      </div>
      <output>当前：{{ region ?? "未选择" }}</output>
    </section>

    <section>
      <h3>默认展开</h3>
      <div class="w-64">
        <RoundedSelect
          v-if="openPreview"
          aria-label="默认展开"
          :options="regions"
          default-value="wuling"
          default-open
          @open-change="onPreviewOpenChange"
        />
      </div>
      <button type="button" class="submit" @click="openPreview = !openPreview">
        {{ openPreview ? "收起面板" : "挂载展开的面板" }}
      </button>
    </section>

    <section>
      <h3>未选择 / 禁用 / 动态禁用 / 错误</h3>
      <div class="row">
        <div class="w-64">
          <RoundedSelect
            v-model="empty"
            aria-label="未选择"
            :options="regions"
            placeholder="请选择"
          />
        </div>
        <div class="w-64">
          <RoundedSelect aria-label="禁用" :options="regions" default-value="wuling" disabled />
        </div>
        <div class="w-64">
          <RoundedSelect
            aria-label="动态禁用"
            :options="regions"
            default-value="wuling"
            :disabled="disabled"
          />
        </div>
        <div class="w-64">
          <RoundedSelect aria-label="错误" :options="regions" default-value="other" invalid />
        </div>
      </div>
      <button type="button" class="submit" @click="disabled = !disabled">
        {{ disabled ? "重新启用动态项" : "禁用动态项" }}
      </button>
    </section>

    <section>
      <h3>选项左右内容</h3>
      <div class="w-64">
        <RoundedSelect aria-label="带左右内容" :options="decorated" default-value="valley">
          <template #option-left="{ option, selected }">
            {{ selected ? "●" : "○" }}
          </template>
          <template #option-right="{ option }">
            <span class="code">{{ option.right }}</span>
          </template>
        </RoundedSelect>
      </div>
    </section>

    <section>
      <h3>长列表与窄容器</h3>
      <div class="row">
        <div class="w-64">
          <RoundedSelect aria-label="批次" :options="batches" default-value="12" />
        </div>
        <div class="w-40">
          <RoundedSelect aria-label="窄容器" :options="regions" default-value="valley" />
        </div>
      </div>
    </section>

    <section>
      <h3>放在 Field 里并随表单提交</h3>
      <form class="stack" @submit="onSubmit">
        <Field label="默认地区" required help="新任务的默认补给线">
          <RoundedSelect
            v-model="region"
            name="region"
            placeholder="请选择"
            :options="regions"
          />
        </Field>
        <Field label="备用地区" error="还没选备用补给线" disabled>
          <RoundedSelect :options="regions" placeholder="请选择" />
        </Field>
        <div class="row">
          <button type="submit" class="submit">提交</button>
          <output v-if="submitted">已提交：{{ submitted }}</output>
        </div>
      </form>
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
.row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
.stack { display: grid; gap: 1rem; max-width: 24rem; }
.w-40 { width: 10rem; }
.w-64 { width: 16rem; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.code { font-family: var(--ef-font-mono); font-size: var(--ef-text-xs); }
.submit { justify-self: start; padding: 0; border: 0; border-bottom: 1px solid currentColor; background: none; color: var(--ef-ink); cursor: pointer; }
</style>
