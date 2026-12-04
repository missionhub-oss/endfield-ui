<script setup lang="ts">
/*
 * Field 演示：标签、帮助、错误、必填、禁用、成组字段。
 */
import { ref } from "vue";
import Field from "./Field.vue";
import Input from "./Input.vue";
import Checkbox from "./Checkbox.vue";

const code = ref("");
const bad = ref("AB");
const agree = ref(false);
</script>

<template>
  <div class="demo">
    <Field label="代号" help="两到十二个字母。" required>
      <Input v-model="code" placeholder="例如 SEVENTH" />
    </Field>

    <Field label="通行证" help="只填字母。" :error="bad.length < 3 ? '至少三个字母。' : undefined">
      <Input v-model="bad" />
    </Field>

    <Field label="已停用的字段" help="这段说明也会变浅。" required disabled>
      <Input disabled model-value="不可修改" />
    </Field>

    <Field label="通知方式" group help="可以多选。">
      <Checkbox v-model="agree">邮件</Checkbox>
      <Checkbox>站内信</Checkbox>
      <Checkbox disabled>短信（未开通）</Checkbox>
    </Field>

    <Field label="没有帮助文字" required>
      <Input placeholder="只显示标签" />
    </Field>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.75rem; max-width: 28rem; }
</style>
