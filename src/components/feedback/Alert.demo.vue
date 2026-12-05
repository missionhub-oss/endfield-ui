<script setup lang="ts">
/*
 * Alert 演示：默认提示条、四种色调、标题与操作、表单错误、可关闭的收起过程、
 * 替换或去掉图标、窄容器。
 */
import { ref } from "vue";
import Alert from "../feedback/Alert.vue";
import Button from "../action/Button.vue";
import Field from "../form/Field.vue";
import Input from "../form/Input.vue";

const open = ref(true);
const codename = ref("");
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认提示条</h3>
      <div class="stack">
        <Alert>终端将于 10 月 21 日凌晨停机维护，预计两小时。</Alert>
        <!-- 参考 ConfirmationAlerts 的默认形态：只有标题，不带正文 -->
        <Alert title="Alert">原版页面上的提示条。</Alert>
      </div>
    </section>

    <section>
      <h3>四种色调，四种图标形状</h3>
      <div class="stack">
        <Alert tone="info">终端将于 10 月 21 日凌晨停机维护，预计两小时。</Alert>
        <Alert tone="success">测绘数据已归档。</Alert>
        <Alert tone="warning">补给余量不足三天，请尽快申请。</Alert>
        <Alert tone="danger">同步失败：网络连接已断开。</Alert>
      </div>
    </section>

    <section>
      <h3>标题与操作</h3>
      <div class="stack">
        <Alert tone="danger" title="有 2 项没有填对">
          <template #action>
            <!-- show-end-icon=false：参考的 iconEnd={null}，操作按钮不带默认斜箭头 -->
            <Button variant="text" size="sm" :show-end-icon="false">查看</Button>
          </template>
          代号不能为空；备注超过了 200 字。
        </Alert>
        <Alert tone="warning" title="补给余量不足">按当前消耗，燃料还能支撑三天。</Alert>
      </div>
    </section>

    <section>
      <h3>表单错误：标题 + 行内链接</h3>
      <div class="stack">
        <!-- 参考 SettingsPage 的错误提示：链接落在正文流里，点击跳到出错字段 -->
        <Alert tone="danger" title="有 1 项没有填对">
          <a class="inline-link" href="#alert-demo-codename">代号</a>不能为空。
        </Alert>
        <Field id="alert-demo-codename" label="代号" help="两到十二个字母。" error="代号不能为空。" required>
          <Input v-model="codename" placeholder="例如 SEVENTH" />
        </Field>
      </div>
    </section>

    <section>
      <h3>可关闭：先收起、淡出，再卸载</h3>
      <div class="stack stack--start">
        <Alert class="full" :open="open" @close="open = false">
          新的勘探路线建议已开放征集。
        </Alert>
        <p class="readout">// 提示条收起时，这一段跟着补上来，最后不会再跳一下。</p>
        <Button variant="light" :disabled="open" @click="open = true">再显示一次</Button>
      </div>
    </section>

    <section>
      <h3>替换图标、去掉图标</h3>
      <div class="stack">
        <Alert tone="info">
          <template #icon>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 12h16M12 4v16" />
            </svg>
          </template>
          自定义图标：一条十字。
        </Alert>
        <Alert :icon="null">不要图标，只留左缘的色条。</Alert>
      </div>
    </section>

    <section>
      <h3>窄容器里不溢出</h3>
      <div class="narrow">
        <Alert tone="warning" title="补给余量不足" @close="() => {}">
          按当前消耗，燃料还能支撑三天。
        </Alert>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stack { display: flex; flex-direction: column; gap: 0.75rem; max-width: 36rem; }
.stack--start { align-items: flex-start; }
.full { width: 100%; }
.narrow { width: 14rem; }
.readout {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}
.inline-link {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.25rem;
}
</style>
