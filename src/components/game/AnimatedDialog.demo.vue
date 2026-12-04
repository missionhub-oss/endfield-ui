<script setup lang="ts">
/*
 * AnimatedDialog 演示：触发、图标、表单内容、长正文、异步关闭。
 * 装饰条和正文是固定浅色，不随页面主题翻转。
 */
import { ref } from "vue";
import AnimatedDialog from "./AnimatedDialog.vue";
import RoundedButton from "./RoundedButton.vue";
import RoundedSelect from "./RoundedSelect.vue";
import { Crosshair } from "../../icons/Crosshair";

const controlled = ref(false);
const status = ref("未请求关闭");

const regions = [
  { value: "valley", label: "四号谷地" },
  { value: "wuling", label: "武陵" },
  { value: "other", label: "其他" },
];

async function slowClose() {
  status.value = "正在处理关闭请求";
  await new Promise((resolve) => window.setTimeout(resolve, 700));
  status.value = "处理完成，弹窗关闭";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>触发与图标</h3>
      <div class="row">
        <AnimatedDialog title="物品详情" description="查看当前物品的完整资料">
          <template #trigger>
            <RoundedButton>查看物品详情</RoundedButton>
          </template>
          <template #icon><Crosshair :size="24" /></template>
          <template #default="{ close }">
            <div class="dialog-body">
              <p>灰色标题带、黄色箭头、斜纹正文和底部三色条都是代码画的。</p>
              <p class="muted">正文没有默认内边距，按内容自己加；过长时只在正文区滚动。</p>
              <div class="dialog-actions">
                <RoundedButton @click="close">知道了</RoundedButton>
              </div>
            </div>
          </template>
        </AnimatedDialog>

        <AnimatedDialog v-model:open="controlled" title="受控弹窗" width="560px">
          <template #trigger>
            <RoundedButton variant="default">受控打开</RoundedButton>
          </template>
          <template #icon><Crosshair :size="24" /></template>
          <div class="dialog-body">
            <p>用 v-model:open 从外部控制。</p>
            <div class="dialog-actions">
              <RoundedButton variant="default" @click="controlled = false">关闭</RoundedButton>
            </div>
          </div>
        </AnimatedDialog>
      </div>
    </section>

    <section>
      <h3>表单内容</h3>
      <AnimatedDialog title="编辑物品资料" width="640px">
        <template #trigger>
          <RoundedButton>编辑物品资料</RoundedButton>
        </template>
        <template #icon><Crosshair :size="24" /></template>
        <template #default="{ close }">
          <div class="dialog-body form-grid">
            <label class="field">
              <span>名称</span>
              <input value="物资箱" />
            </label>
            <label class="field">
              <span>所属地区</span>
              <RoundedSelect :options="regions" default-value="valley" aria-label="所属地区" />
            </label>
            <div class="dialog-actions">
              <RoundedButton @click="close">保存</RoundedButton>
            </div>
          </div>
        </template>
      </AnimatedDialog>
    </section>

    <section>
      <h3>长正文 · 固定高度</h3>
      <AnimatedDialog title="物资目录" height="340px" width="640px">
        <template #trigger>
          <RoundedButton variant="default">查看长正文</RoundedButton>
        </template>
        <template #icon><Crosshair :size="24" /></template>
        <div class="dialog-body">
          <p v-for="index in 24" :key="index" class="catalog-row">
            物资目录示例，第 {{ index }} 项。
          </p>
        </div>
      </AnimatedDialog>
    </section>

    <section>
      <h3>异步关闭</h3>
      <div class="row">
        <AnimatedDialog
          title="异步关闭"
          :on-close="slowClose"
        >
          <template #trigger>
            <RoundedButton variant="default">打开异步关闭</RoundedButton>
          </template>
          <template #icon><Crosshair :size="24" /></template>
          <div class="dialog-body">
            <p>点关闭按钮、遮罩或按 Esc。等待期间重复操作只会执行一次。</p>
          </div>
        </AnimatedDialog>
        <output>{{ status }}</output>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.dialog-body { padding: 1.5rem; color: #2a2728; line-height: 1.6; }
.dialog-body p { margin: 0 0 0.75rem; }
.muted { color: #626262; }
.dialog-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.25rem; }
.form-grid { display: grid; gap: 1rem; }
.field { display: grid; gap: 0.375rem; font-size: 0.875rem; }
.field input { padding: 0.45rem 0.6rem; border: 1px solid #d9d9d9; background: #fff; color: #191919; }
.catalog-row { padding: 0.5rem 0; border-bottom: 1px solid #e6e6e6; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
