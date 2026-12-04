<script setup lang="ts">
/*
 * AnimatedDialog 演示：触发、图标、表单内容、长正文、异步关闭、
 * 关闭否决 / 回调报错、保留挂载、defaultOpen 与内嵌非模态舞台。
 * 装饰条和正文是固定浅色，不随页面主题翻转。
 */
import { ref } from "vue";
import AnimatedDialog from "./AnimatedDialog.vue";
import RoundedButton from "./RoundedButton.vue";
import RoundedSelect from "./RoundedSelect.vue";
import { Crosshair } from "../../icons/Crosshair";

const controlled = ref(false);
const status = ref("未请求关闭");
const allowClose = ref(false);
const failClose = ref(false);
const defaultOpenMounted = ref(false);
const stage = ref<HTMLElement>();
const stageOpen = ref(true);
let stageTimer = 0;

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

/* 否决关闭：允许时返回 true，回调报错时抛错，两者都保持弹窗 */
async function guardClose() {
  if (failClose.value) throw new Error("示例：关闭处理失败");
  return allowClose.value;
}

/* 等退场动画走完再卸载 defaultOpen 的示例 */
function handleDefaultOpen(next: boolean) {
  if (next) {
    defaultOpenMounted.value = true;
    return;
  }
  window.setTimeout(() => {
    defaultOpenMounted.value = false;
  }, 400);
}

/* 舞台里的弹窗关掉后再放一遍，保持演示永远有一块可看 */
function handleStageOpen(next: boolean) {
  stageOpen.value = next;
  window.clearTimeout(stageTimer);
  if (next) return;
  stageTimer = window.setTimeout(() => {
    stageOpen.value = true;
  }, 450);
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

    <section>
      <h3>关闭否决 · 回调报错</h3>
      <AnimatedDialog
        title="保留未保存的修改"
        :on-close="guardClose"
      >
        <template #trigger>
          <RoundedButton variant="default">打开关闭否决</RoundedButton>
        </template>
        <template #icon><Crosshair :size="24" /></template>
        <div class="dialog-body">
          <p>
            当前：{{ allowClose ? "允许关闭" : "阻止关闭" }}，
            {{ failClose ? "回调报错" : "回调正常" }}。
          </p>
          <div class="row">
            <RoundedButton variant="default" @click="allowClose = !allowClose">
              切换允许关闭
            </RoundedButton>
            <RoundedButton variant="default" @click="failClose = !failClose">
              切换回调报错
            </RoundedButton>
          </div>
          <p class="muted">点右上角关闭：返回 false 和抛错都会留下弹窗。</p>
        </div>
      </AnimatedDialog>
    </section>

    <section>
      <h3>保留挂载 · 再次打开保留输入</h3>
      <AnimatedDialog title="保留草稿" keep-mounted>
        <template #trigger>
          <RoundedButton variant="default">编辑草稿</RoundedButton>
        </template>
        <template #icon><Crosshair :size="24" /></template>
        <div class="dialog-body form-grid">
          <label class="field">
            <span>草稿</span>
            <input value="关闭后再打开，输入还在。" />
          </label>
        </div>
      </AnimatedDialog>
    </section>

    <section>
      <h3>defaultOpen · 初始打开</h3>
      <div class="row">
        <RoundedButton
          v-if="!defaultOpenMounted"
          variant="default"
          @click="defaultOpenMounted = true"
        >
          挂载一个默认打开的弹窗
        </RoundedButton>
        <AnimatedDialog
          v-if="defaultOpenMounted"
          title="默认打开"
          default-open
          :on-close="() => true"
          @update:open="handleDefaultOpen"
        >
          <template #icon><Crosshair :size="24" /></template>
          <div class="dialog-body">
            <p>挂载时就是打开状态；关闭后从 <code>default-open</code> 的初始值退出。</p>
          </div>
        </AnimatedDialog>
      </div>
    </section>

    <section>
      <h3>原组件外观对照</h3>
      <AnimatedDialog title="Settings">
        <template #trigger>
          <RoundedButton variant="default">对照默认外观</RoundedButton>
        </template>
        <template #icon><Crosshair :size="24" /></template>
        <div class="dialog-body">
          <p>This is the dialog content area.</p>
          <p class="muted">
            You can place any content here, such as forms, lists, or information.
          </p>
        </div>
      </AnimatedDialog>
    </section>

    <section>
      <h3>内嵌非模态舞台</h3>
      <p class="muted">
        挂进带 <code>contain: layout</code> 的舞台，遮罩只盖住舞台；不抢焦点，也不锁页面滚动。
      </p>
      <div ref="stage" class="stage">
        <AnimatedDialog
          :container="stage"
          :modal="false"
          :dismissible="false"
          :initial-focus="false"
          :final-focus="false"
          title="设置"
          width="min(560px, calc(100% - 2rem))"
          :open="stageOpen"
          @update:open="handleStageOpen"
        >
          <template #icon><Crosshair :size="24" /></template>
          <div class="dialog-body">
            <p>舞台里的弹窗不会拦住页面其他控件。</p>
            <div class="dialog-actions">
              <RoundedButton variant="default" @click="status = '舞台按钮可用'">
                舞台内按钮
              </RoundedButton>
            </div>
          </div>
        </AnimatedDialog>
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
code {
  font-family: var(--ef-font-mono);
  font-size: 0.9em;
}
.stage {
  position: relative;
  height: 22rem;
  overflow: hidden;
  contain: layout;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-muted);
}
</style>
