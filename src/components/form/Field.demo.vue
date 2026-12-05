<script setup lang="ts">
/*
 * Field 演示：必填、错误收放、富节点、成组（复选 / 单选）、禁用组、多行文本。
 */
import { computed, h, ref } from "vue";
import Field from "./Field.vue";
import Input from "./Input.vue";
import Textarea from "./Textarea.vue";
import Checkbox from "./Checkbox.vue";
import Radio from "./Radio.vue";
import RadioGroup from "./RadioGroup.vue";
import Kbd from "../display/Kbd.vue";

const code = ref("");
const freq = ref("");
const note = ref("");
const push = ref("");
const agree = ref(true);
const precision = ref("standard");

/* 三位数字：边输入边校验，演示错误说明的长出与收回 */
const freqError = computed(() =>
  freq.value !== "" && !/^\d{3}$/.test(freq.value)
    ? "频段是三位数字，例如 204。"
    : undefined,
);

/* 富节点：标签、帮助、错误都可以是 VNode，不只是字符串 */
const richLabel = h("span", { class: "demo-rich" }, [
  "联络频段 ",
  h(Kbd, null, { default: () => "F" }),
]);
const richHelp = h("span", [
  "按 ",
  h(Kbd, null, { default: () => "F" }),
  " 聚焦；格式见 ",
  h("a", { href: "#field-demo" }, "频段规范"),
  "。",
]);
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <Field label="代号" help="两到十二个字母。" required>
        <Input v-model="code" placeholder="例如 SEVENTH" />
      </Field>
      <Field label="备注" help="最多 200 字。">
        <Textarea v-model="note" :max-length="200" show-count />
      </Field>
    </section>

    <section>
      <h3>错误说明的出现与消失</h3>
      <p class="demo-note">输入非三位数字时出现；下面的字段跟着被推走。</p>
      <Field label="联络频段" required help="三位数字。" :error="freqError">
        <Input v-model="freq" inputmode="numeric" placeholder="204" />
      </Field>
      <Field label="随行字段" help="上面的错误收放时，这块内容是被推着走的。">
        <Textarea v-model="push" />
      </Field>
    </section>

    <section id="field-demo">
      <h3>富节点</h3>
      <Field
        :label="richLabel"
        :help="richHelp"
        error="频段不能为空，请填写三位数字。"
      >
        <Input model-value="20A" />
      </Field>
    </section>

    <section>
      <h3>一组控件</h3>
      <Field label="通知方式" group help="可以多选。">
        <Checkbox v-model="agree">邮件</Checkbox>
        <Checkbox>站内信</Checkbox>
        <Checkbox disabled>短信（未开通）</Checkbox>
      </Field>
      <Field label="测绘精度" group required error="请选择一种精度。">
        <RadioGroup v-model="precision">
          <Radio value="draft">草图</Radio>
          <Radio value="standard">标准</Radio>
          <Radio value="fine">精细</Radio>
        </RadioGroup>
      </Field>
      <Field label="归档范围" group disabled help="归档后不能修改。">
        <RadioGroup default-value="all" orientation="horizontal">
          <Radio value="all">全部</Radio>
          <Radio value="mine">仅本班</Radio>
        </RadioGroup>
      </Field>
    </section>

    <section>
      <h3>禁用</h3>
      <Field label="已停用的字段" help="这段说明也会变浅。" required disabled>
        <Input disabled model-value="不可修改" />
      </Field>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 28rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.demo-note { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.demo-rich { display: inline-flex; gap: 0.375rem; align-items: baseline; }
.demo a { color: var(--ef-accent-ink); }
</style>
