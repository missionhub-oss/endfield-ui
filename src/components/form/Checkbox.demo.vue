<script setup lang="ts">
/*
 * Checkbox 演示：勾选、半选、禁用、错误、成组、菱形方案。
 */
import { computed, ref } from "vue";
import Checkbox from "./Checkbox.vue";

const one = ref(true);
const two = ref(false);
const mail = ref(true);
const im = ref(false);
const phone = ref(false);

/* 动态状态：勾选这一行，下面两行立刻跟着变禁用 / 报错 */
const lockDynamic = ref(false);

const groupValues = computed(() => [mail.value, im.value, phone.value]);
const all = computed(() => groupValues.value.every(Boolean));
const some = computed(() => groupValues.value.some(Boolean));

function setAll(next: boolean | undefined) {
  const value = next ?? false;
  mail.value = value;
  im.value = value;
  phone.value = value;
}
</script>

<template>
  <div class="demo">
    <Checkbox v-model="one">已勾选</Checkbox>
    <Checkbox v-model="two">未勾选</Checkbox>
    <Checkbox default-checked>defaultChecked 初始勾选（非受控）</Checkbox>
    <Checkbox checked>checked 兼容写法（原生入口用）</Checkbox>
    <Checkbox indeterminate>半选（部分子项）</Checkbox>
    <Checkbox indeterminate disabled>半选且禁用</Checkbox>
    <Checkbox disabled>禁用且未选</Checkbox>
    <Checkbox disabled :model-value="true">禁用且已选</Checkbox>
    <Checkbox invalid>错误态</Checkbox>
    <Checkbox indeterminate invalid>半选且错误</Checkbox>
    <Checkbox disabled invalid>禁用且错误</Checkbox>

    <div class="group" role="group" aria-label="通知方式">
      <Checkbox v-model="mail" value="mail">邮件</Checkbox>
      <Checkbox v-model="im" value="im">站内信</Checkbox>
      <Checkbox v-model="phone" value="phone">短信</Checkbox>
    </div>

    <Checkbox
      :model-value="all"
      :indeterminate="some && !all"
      @update:model-value="setAll"
    >
      全选（联动上组）
    </Checkbox>

    <div class="group">
      <Checkbox v-model="lockDynamic">锁定下面两行（动态 disabled / invalid）</Checkbox>
      <Checkbox :disabled="lockDynamic">动态禁用：状态跟随上一行</Checkbox>
      <Checkbox :invalid="lockDynamic" :model-value="false">
        动态错误：状态跟随上一行
      </Checkbox>
    </div>

    <div class="group">
      <Checkbox input-id="demo-news" aria-describedby="demo-news-help">
        id 与说明直接落在 input
      </Checkbox>
      <p id="demo-news-help" class="hint">这段说明来自外部 aria-describedby。</p>
    </div>

    <div class="narrow">
      <Checkbox>
        这是一段很长的标签，用来验证窄容器里复选框仍然对齐第一行，文字自然换行而不压到控件上。
      </Checkbox>
    </div>

    <div class="group" data-choice="diamond">
      <Checkbox>菱形方案 B / 未选</Checkbox>
      <Checkbox disabled>菱形方案 B / 未选且禁用</Checkbox>
      <Checkbox :model-value="true">菱形方案 B / 已选</Checkbox>
      <Checkbox :model-value="true" disabled>菱形方案 B / 已选且禁用</Checkbox>
      <Checkbox indeterminate>菱形方案 B / 半选</Checkbox>
      <Checkbox invalid>菱形方案 B / 错误</Checkbox>
    </div>

    <div class="bare">
      <Checkbox aria-label="选择此行" />
      <Checkbox aria-label="选择此行（已选）" :model-value="true" />
      <Checkbox aria-label="选择此行（半选）" indeterminate />
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 0.25rem; }
.group { display: flex; flex-direction: column; align-items: flex-start; }
.narrow { width: 16rem; }
.bare { display: flex; gap: 0.5rem; }
.hint { margin: 0; font-size: var(--ef-text-sm); line-height: 1.4; color: var(--ef-ink-secondary); }
</style>
