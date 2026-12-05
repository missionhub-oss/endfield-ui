<script setup lang="ts">
/*
 * Textarea 演示：两种画法、字数、只读/禁用/错误、放进 Field、
 * 受控 value、表单重置、长文本滚动。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import Field from "./Field.vue";
import Textarea from "./Textarea.vue";

const note = ref("北区七号站的第三批滤芯已更换，压差异常已记录。");
const short = ref("");
const readonly = ref("这条记录已归档，不能再改。");
const controlled = ref("外部值：点下面的按钮，框里的内容跟着变。");
const longText =
  "第三批滤芯到站后先核对了批次号与压差记录，再把旧件拆下、按规程装回新件；" +
  "试运行二十分钟，压差回到正常区间。随后检查了旁通阀与密封圈，没有渗漏。" +
  "这一段特意写长，用来看内容超出三行时的滚动：计数固定在外框右下角，不随内容滚走。";
</script>

<template>
  <div class="demo">
    <section>
      <h3>两种画法</h3>
      <div class="grid">
        <Field label="凹陷底（默认）" help="放在页面底色上。">
          <Textarea v-model="note" />
        </Field>
        <div class="sunken">
          <Field label="四边描边" help="放在凹陷底色的区域里。">
            <Textarea v-model="note" variant="outline" />
          </Field>
        </div>
      </div>
    </section>

    <section>
      <h3>字数</h3>
      <div class="grid">
        <Field label="巡检备注" help="最多 200 字。">
          <Textarea v-model="note" :max-length="200" show-count />
        </Field>
        <Field label="只有计数" help="没有上限时只显示当前字数。">
          <Textarea v-model="short" show-count placeholder="写点什么。" />
        </Field>
        <Field label="非受控初始值" help="defaultValue 起手，字数从初始内容算。">
          <Textarea
            default-value="北区七号站已交接，等待下一班复核。"
            :max-length="200"
            show-count
          />
        </Field>
        <Field label="外部 value" help="没有 v-model 时，外部改 value 会同步进框里。">
          <Textarea :value="controlled" :max-length="200" show-count />
          <button type="button" class="demo-inline" @click="controlled = '外部改过的内容'">
            改外部 value
          </button>
        </Field>
      </div>
    </section>

    <section>
      <h3>表单重置</h3>
      <form class="grid">
        <Field label="预填备注" help="点重置，内容回到 defaultValue。">
          <Textarea
            name="memo"
            default-value="初值四个字"
            :max-length="200"
            show-count
          />
        </Field>
        <div class="reset-actions">
          <button type="reset">重置表单</button>
        </div>
      </form>
    </section>

    <section>
      <h3>状态</h3>
      <div class="grid">
        <Field label="禁用" help="边线和字一起变浅，字数也变浅。" disabled>
          <Textarea default-value="已归档，不能再改。" show-count disabled />
        </Field>
        <Field label="只读">
          <Textarea v-model="readonly" readonly />
        </Field>
        <Field label="错误" error="备注不能为空，请写一句现场情况。">
          <Textarea v-model="short" show-count />
        </Field>
        <div class="sunken">
          <Field label="四边描边 + 错误" error="这个号码已经被占用。">
            <Textarea v-model="note" variant="outline" :max-length="200" show-count />
          </Field>
        </div>
      </div>
    </section>

    <section>
      <h3>只读与其他状态叠加</h3>
      <div class="grid">
        <Field label="只读 + 错误" error="归档内容校验失败。">
          <Textarea v-model="readonly" readonly />
        </Field>
        <Field label="只读 + 禁用" disabled>
          <Textarea v-model="readonly" readonly />
        </Field>
        <div class="sunken">
          <Field label="四边描边 + 禁用" disabled>
            <Textarea
              default-value="SEVENTH-7 已锁定。"
              variant="outline"
              show-count
              disabled
            />
          </Field>
        </div>
        <div class="sunken">
          <Field label="四边描边 + 只读">
            <Textarea
              default-value="只读的描边框。"
              variant="outline"
              show-count
              readonly
            />
          </Field>
        </div>
      </div>
    </section>

    <section>
      <h3>更多行与长文本</h3>
      <div class="grid">
        <Field label="完整记录" help="最少三行，可以往下拖高。">
          <Textarea v-model="note" :rows="6" />
        </Field>
        <Field label="超长内容" help="超出高度时内部滚动，计数留在框外。">
          <Textarea :value="longText" :rows="3" :max-length="400" show-count />
        </Field>
      </div>
    </section>

    <section>
      <h3>原生入口</h3>
      <p class="note">
        原生页面里 id 留在宿主，内部控件用 <code>textarea-id</code>；
        <code>aria-describedby</code> 会进内部 textarea，并和 Field 的说明合并。
      </p>
      <pre class="snippet"><code>&lt;ef-textarea
  textarea-id="note"
  aria-describedby="outside-help"
  default-value="初值"
  max-length="200"
  show-count
&gt;&lt;/ef-textarea&gt;</code></pre>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 56rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.grid { display: grid; gap: 1.25rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sunken { padding: 1rem; background: var(--ef-surface-sunken); }
.reset-actions { display: flex; align-items: flex-end; }
.reset-actions button,
.demo-inline {
  padding: 0.375rem 0.625rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
  cursor: pointer;
}
.demo-inline { margin-top: 0.5rem; }
.note {
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}
.snippet {
  margin: 0;
  padding: 0.75rem;
  overflow-x: auto;
  background: var(--ef-surface-sunken);
  color: var(--ef-ink);
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  line-height: 1.5;
}
@media (max-width: 40rem) { .grid { grid-template-columns: 1fr; } }
</style>
