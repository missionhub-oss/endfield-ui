<script setup lang="ts">
/*
 * FullWidthAlert 演示：基本、只确认、无图标、加载、异步、长正文。
 * 左下底图换成原创等高线水印，不复制官方标志。
 */
import { ref } from "vue";
import FullWidthAlert from "./FullWidthAlert.vue";
import RoundedButton from "./RoundedButton.vue";

const controlled = ref(false);
const result = ref("");
const allowClose = ref(true);

async function confirm() {
  await new Promise((resolve) => window.setTimeout(resolve, 900));
  result.value = allowClose.value ? "确认完成" : "确认被否决，弹窗保持打开";
  return allowClose.value;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <div class="row">
        <FullWidthAlert title="确认操作">
          <template #trigger><RoundedButton>打开全宽弹窗</RoundedButton></template>
          未保存的修改会被放弃。
        </FullWidthAlert>

        <FullWidthAlert title="只显示确认" hide-cancel confirm-text="知道了">
          <template #trigger>
            <RoundedButton variant="default">只显示确认</RoundedButton>
          </template>
          资料已经同步。
        </FullWidthAlert>

        <FullWidthAlert title="无图标" :show-icon="false">
          <template #trigger>
            <RoundedButton variant="default">隐藏按钮图标</RoundedButton>
          </template>
          按钮里没有圆形图标片。
        </FullWidthAlert>
      </div>
    </section>

    <section>
      <h3>受控与加载</h3>
      <div class="row">
        <FullWidthAlert v-model:open="controlled" title="受控面板" confirm-text="关闭">
          用 v-model:open 从外部打开。
        </FullWidthAlert>
        <RoundedButton variant="default" @click="controlled = true">
          外部打开
        </RoundedButton>
      </div>
      <div class="row">
        <FullWidthAlert title="加载中" loading hide-cancel confirm-text="请稍候">
          <template #trigger><RoundedButton variant="default">加载状态</RoundedButton></template>
          按钮禁用，遮罩关不掉。
        </FullWidthAlert>
      </div>
    </section>

    <section>
      <h3>异步确认与否决</h3>
      <div class="row">
        <label class="check">
          <input v-model="allowClose" type="checkbox" />
          允许确认后关闭
        </label>
        <FullWidthAlert
          title="确认退出"
          confirm-text="退出"
          :on-confirm="confirm"
        >
          <template #trigger><RoundedButton>打开异步确认</RoundedButton></template>
          未保存的修改会被放弃。
        </FullWidthAlert>
        <output v-if="result">{{ result }}</output>
      </div>
    </section>

    <section>
      <h3>固定高度 · 正文滚动</h3>
      <FullWidthAlert title="勘探记录" height="320px" cancel-text="关闭" confirm-text="确认">
        <template #trigger><RoundedButton variant="default">查看长正文</RoundedButton></template>
        <div class="records">
          <p v-for="index in 18" :key="index">
            {{ String(index).padStart(2, "0") }} · 勘探记录与补给计划
          </p>
        </div>
      </FullWidthAlert>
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
.check { display: flex; align-items: center; gap: 0.4rem; font-size: var(--ef-text-sm); }
.records { display: grid; gap: 0.5rem; width: min(100%, 32rem); text-align: left; }
.records p { margin: 0; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
