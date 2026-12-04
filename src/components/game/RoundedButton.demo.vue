<script setup lang="ts">
/*
 * RoundedButton 演示：两种底色、图标位置、加载与禁用、表单提交。
 * 悬停闪动只在真实鼠标悬停设备上出现。
 */
import { ref } from "vue";
import RoundedButton from "./RoundedButton.vue";
import { ChevronRight } from "../../icons/ChevronRight";
import { Check } from "../../icons/Check";
import { Close } from "../../icons/Close";

const clicks = ref(0);
const saving = ref(false);
const submitted = ref("");

function save() {
  saving.value = true;
  window.setTimeout(() => (saving.value = false), 1400);
}

function onSubmit(event: Event) {
  event.preventDefault();
  submitted.value = String(new FormData(event.currentTarget as HTMLFormElement).get("name") ?? "");
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>两种底色</h3>
      <div class="row">
        <RoundedButton @click="clicks += 1">
          确认
          <template #icon><Check /></template>
        </RoundedButton>
        <RoundedButton variant="default" @click="clicks += 1">
          取消
          <template #icon><Close /></template>
        </RoundedButton>
        <output>已操作 {{ clicks }} 次</output>
      </div>
    </section>

    <section>
      <h3>图标位置</h3>
      <div class="row">
        <RoundedButton icon-position="left">
          上一步
          <template #icon><ChevronRight /></template>
        </RoundedButton>
        <RoundedButton>
          下一步
          <template #icon><ChevronRight /></template>
        </RoundedButton>
        <RoundedButton :show-icon="false">纯文字</RoundedButton>
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="row">
        <RoundedButton :loading="saving" @click="save">
          {{ saving ? "提交中" : "提交" }}
          <template #icon><Check /></template>
        </RoundedButton>
        <RoundedButton :loading="saving" :show-icon="false" @click="save">
          {{ saving ? "保存中" : "保存" }}
        </RoundedButton>
        <RoundedButton disabled>不可用</RoundedButton>
        <RoundedButton variant="default" disabled>不可用（浅）</RoundedButton>
      </div>
    </section>

    <section>
      <h3>原生表单</h3>
      <form class="row" @submit="onSubmit">
        <label>
          任务名
          <input name="name" value="勘探任务" />
        </label>
        <RoundedButton type="submit">
          提交
          <template #icon><Check /></template>
        </RoundedButton>
        <RoundedButton type="reset" variant="default" :show-icon="false">
          重置
        </RoundedButton>
        <output v-if="submitted">已提交：{{ submitted }}</output>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
label { display: flex; align-items: center; gap: 0.5rem; font-size: var(--ef-text-sm); }
input { padding: 0.35rem 0.5rem; border: 1px solid var(--ef-line); background: var(--ef-surface); color: var(--ef-ink); }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
