<script setup lang="ts">
/*
 * TagInput 演示：三档尺寸、单行右端对齐、上限与重复、自定义校验、字段与表单提交、
 * 描边、错误/禁用/只读、状态随外部数据变、窄容器换行。
 * 粘贴带逗号或换行的文字会自动拆开。
 */
import { ref } from "vue";
import TagInput from "./TagInput.vue";
import Field from "./Field.vue";
import Input from "./Input.vue";

const note = ref("还没有被拒绝的");
const tags = ref<string[]>(["滤芯", "电池"]);
const formTags = ref<string[]>(["北岭", "管廊"]);
const stationName = ref("北区七号站");
const submitted = ref<string | null>(null);
const codeError = ref<string>();
const liveTags = ref<string[]>(["北岭"]);
const liveDisabled = ref(false);
const liveInvalid = ref(false);

function showReject(text: string, reason: string, message?: string) {
  note.value = message ?? `${text}：${reason}`;
}

function validateCode(text: string) {
  return /^[A-Za-z0-9]{2,6}$/.test(text)
    ? null
    : `“${text}”不是两到六个字母或数字，改一下再按回车。`;
}

function rejectCode(_text: string, reason: string, message?: string) {
  codeError.value = reason === "invalid" ? message : undefined;
}

function submit(event: Event) {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const data = new FormData(form);
  submitted.value = `name=${data.get("name")}&tags=${data.getAll("tags").join("|")}`;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档尺寸</h3>
      <div class="stack">
        <TagInput
          size="sm"
          aria-label="关键词（小）"
          :default-value="['测绘', '信标']"
          placeholder="输入后按回车"
        />
        <TagInput
          size="md"
          aria-label="关键词（中）"
          :default-value="['测绘', '信标']"
          placeholder="输入后按回车"
        />
        <TagInput
          size="lg"
          aria-label="关键词（大）"
          :default-value="['测绘', '信标']"
          placeholder="输入后按回车"
        />
      </div>
    </section>

    <section>
      <h3>单行右端对齐</h3>
      <div class="stack">
        <TagInput
          size="sm"
          aria-label="单行对齐（小）"
          :default-value="['测绘']"
          :max="4"
        />
        <TagInput
          size="md"
          aria-label="单行对齐（中）"
          :default-value="['测绘']"
          :max="4"
        />
        <TagInput
          size="lg"
          aria-label="单行对齐（大）"
          :default-value="['测绘']"
          :max="4"
        />
        <TagInput
          size="lg"
          aria-label="单行对齐（大，错误）"
          invalid
          :default-value="['测绘']"
          :max="4"
        />
      </div>
    </section>

    <section>
      <h3>上限与重复</h3>
      <div class="stack">
        <TagInput
          v-model="tags"
          aria-label="巡检关键词"
          :max="4"
          placeholder="最多四个"
          @reject="showReject"
        />
        <p class="status" role="status">// {{ note }}</p>
      </div>
    </section>

    <section>
      <h3>自己把关</h3>
      <Field label="联络代号" help="每个代号两到六个字母或数字。" :error="codeError">
        <TagInput
          :default-value="['N7']"
          placeholder="例如 N7"
          :validate="validateCode"
          @reject="rejectCode"
          @update:model-value="codeError = undefined"
        />
      </Field>
    </section>

    <section>
      <h3>放进表单，随表单提交</h3>
      <form class="stack" @submit="submit">
        <Field label="站点名称">
          <Input v-model="stationName" name="name" />
        </Field>
        <Field
          label="站点标签"
          help="回车或逗号分开，最多八个。粘贴一串也行。"
        >
          <TagInput
            v-model="formTags"
            name="tags"
            :max="8"
            placeholder="输入后按回车"
          />
        </Field>
        <div class="row">
          <button type="submit" class="demo-button">保存</button>
          <output class="status">{{ submitted ?? "// 还没提交" }}</output>
        </div>
      </form>
    </section>

    <section>
      <h3>描边</h3>
      <div class="sunken">
        <Field label="筛选关键词">
          <TagInput
            variant="outline"
            :default-value="['延误']"
            placeholder="输入后按回车"
          />
        </Field>
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="stack">
        <TagInput aria-label="空的" placeholder="输入后按回车" />
        <TagInput aria-label="错误" invalid :default-value="['北岭']" :max="4" />
        <TagInput aria-label="禁用" disabled :default-value="['北岭', '管廊']" />
        <TagInput aria-label="只读" readonly :default-value="['北岭', '管廊']" />
      </div>
    </section>

    <section>
      <h3>状态随外部数据变</h3>
      <div class="stack">
        <div class="row">
          <button
            type="button"
            class="demo-button"
            @click="liveDisabled = !liveDisabled"
          >
            {{ liveDisabled ? "启用" : "禁用" }}
          </button>
          <button
            type="button"
            class="demo-button"
            @click="liveInvalid = !liveInvalid"
          >
            {{ liveInvalid ? "清除错误" : "标为错误" }}
          </button>
        </div>
        <TagInput
          v-model="liveTags"
          aria-label="状态随外部数据变"
          input-id="live-tags"
          :disabled="liveDisabled"
          :invalid="liveInvalid"
          :max="4"
          placeholder="切换上面的按钮"
        />
      </div>
    </section>

    <section>
      <h3>窄容器里换行</h3>
      <div class="narrow">
        <TagInput
          aria-label="站点标签"
          :max="8"
          :default-value="[
            '北岭',
            '输料管廊',
            '二号线',
            '第七勘探区的首批测绘数据已归档',
          ]"
        />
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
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
</style>
