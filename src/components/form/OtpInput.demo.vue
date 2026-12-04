<script setup lang="ts">
/*
 * OtpInput 演示：三档尺寸、分组、字母数字、掩码、字段校验、描边、
 * 错误/禁用/只读、窄容器，以及“粘贴一整串”的示例。
 */
import { computed, ref } from "vue";
import OtpInput from "./OtpInput.vue";
import Field from "./Field.vue";

const code = ref("2041");
const state = ref<"idle" | "wrong" | "right">("idle");
const alpha = ref("N7");
const submitted = ref<string | null>(null);

const error = computed(() =>
  state.value === "wrong" ? "口令不对，再核对一遍交接单。" : undefined,
);

function complete(value: string) {
  state.value = value === "204157" ? "right" : "wrong";
}

/* 真实粘贴由组件自己处理；这里放一个按钮，方便在没有剪贴板时看结果 */
function simulatePaste() {
  code.value = "204157";
}

function submit(event: Event) {
  event.preventDefault();
  submitted.value = code.value;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档尺寸</h3>
      <div class="stack-start">
        <OtpInput aria-label="小号" size="sm" default-value="204" />
        <OtpInput aria-label="中号" size="md" default-value="204" />
        <OtpInput aria-label="大号" size="lg" default-value="204" />
      </div>
    </section>

    <section>
      <h3>分组</h3>
      <div class="stack-start">
        <OtpInput aria-label="交接口令" :group-size="3" default-value="204157" />
        <OtpInput
          aria-label="批次校验码"
          :length="8"
          :group-size="4"
          size="sm"
          default-value="2041"
        />
      </div>
    </section>

    <section>
      <h3>字母加数字</h3>
      <div class="stack-start">
        <OtpInput v-model="alpha" aria-label="站点编号" :length="5" type="alphanumeric" uppercase />
        <p class="status" role="status">// 值：{{ alpha || "（空）" }}</p>
      </div>
    </section>

    <section>
      <h3>遮起来</h3>
      <OtpInput aria-label="终端口令" :length="4" mask default-value="20" />
    </section>

    <section>
      <h3>放进字段</h3>
      <form class="stack" @submit="submit">
        <Field
          label="交接口令"
          help="六位数字，在交接单的右上角。演示里对的是 204157。也可以直接粘贴。"
          :error="error"
          required
        >
          <OtpInput
            v-model="code"
            name="code"
            :group-size="3"
            @complete="complete"
            @update:model-value="state = 'idle'"
          />
        </Field>
        <div class="row">
          <button type="button" class="demo-button ghost" @click="simulatePaste">
            模拟粘贴 204157
          </button>
          <button type="submit" class="demo-button">确认交接</button>
          <output class="status">
            {{ submitted === null ? "// 还没有提交" : `// 提交的是 ${submitted}` }}
          </output>
        </div>
      </form>
    </section>

    <section>
      <h3>描边</h3>
      <div class="sunken">
        <Field label="交接口令">
          <OtpInput variant="outline" :group-size="3" default-value="204" />
        </Field>
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="stack-start">
        <Field label="错误" error="口令不对，再核对一遍交接单。">
          <OtpInput default-value="204158" />
        </Field>
        <Field label="禁用" disabled>
          <OtpInput default-value="204" />
        </Field>
        <Field label="只读">
          <OtpInput read-only default-value="204157" />
        </Field>
      </div>
    </section>

    <section>
      <h3>窄容器里格子变窄</h3>
      <div class="narrow">
        <Field label="交接口令">
          <OtpInput size="lg" :group-size="3" default-value="2041" />
        </Field>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; max-width: 34rem; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stack { display: grid; gap: 1rem; }
.stack-start { display: grid; justify-items: start; gap: 1rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.status {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.sunken { background: var(--ef-surface-sunken); padding: 1rem; }
.narrow { width: 14rem; border: 1px dashed var(--ef-line-strong); padding: 0.75rem; }
.demo-button {
  height: 2.5rem;
  padding-inline: 1.5rem;
  border: 0;
  background: var(--ef-button);
  color: var(--ef-on-button);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
.demo-button:hover { background: var(--ef-button-hover); }
.demo-button.ghost {
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
}
.demo-button.ghost:hover { background: var(--ef-line); }
</style>
