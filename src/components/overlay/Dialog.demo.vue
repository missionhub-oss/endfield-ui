<script setup lang="ts">
/*
 * Dialog 演示：归档、三档宽度、破坏性确认、表单、焦点落点、长内容与两处装饰。
 */
import { ref } from "vue";
import Dialog from "./Dialog.vue";
import DialogClose from "./DialogClose.vue";
import Button from "../action/Button.vue";
import Input from "../form/Input.vue";
import Field from "../form/Field.vue";
import Select from "../form/Select.vue";
import Textarea from "../form/Textarea.vue";

const sizes = ["sm", "md", "lg"] as const;
const noteRef = ref<InstanceType<typeof Textarea> | null>(null);
const returnRef = ref<HTMLButtonElement | null>(null);

/* Textarea 通过暴露的 textarea 交回内部控件；初始焦点直接落到它身上 */
function focusNote() {
  return noteRef.value?.textarea ?? null;
}

function focusReturn() {
  return returnRef.value;
}

/* 表单弹窗：受控打开，保存先执行自己的逻辑再关，只有取消直接包 DialogClose */
const formOpen = ref(false);
const siteName = ref("北区仓储站");
const siteDraft = ref(siteName.value);
const siteStatus = ref("");
const regions = [
  { value: "valley", label: "四号谷地" },
  { value: "ridge", label: "北岭" },
  { value: "basin", label: "盐湖盆地" },
];
const region = ref("ridge");
const formNote = ref("");

function onFormOpen(next: boolean) {
  if (next) siteDraft.value = siteName.value;
  formOpen.value = next;
}

function saveSite() {
  siteName.value = siteDraft.value.trim() || siteName.value;
  siteStatus.value = `已保存：${siteName.value} · ${region.value}`;
  formOpen.value = false;
}

/* 焦点落点示例同样走受控打开，保存不直接关窗 */
const focusOpen = ref(false);
const handoverName = ref("北区仓储站");
const handoverNote = ref("");
const handoverSaved = ref("");

function saveHandover() {
  handoverSaved.value = handoverNote.value.trim() || "（空备注）";
  focusOpen.value = false;
}

const rows = Array.from({ length: 24 }, (_, index) => ({
  label: `第 ${index + 1} 批`,
  value: (index * 37 + 120) % 900,
}));
</script>

<template>
  <div class="demo">
    <section>
      <h3>归档这份报告</h3>
      <div class="row">
        <Dialog
          title="归档这份报告"
          description="归档后它会从待办里移走，仍然可以在档案室里找到。"
        >
          <template #trigger><Button>归档</Button></template>
          <p>正文放在这里。弹窗里不要套弹窗。</p>
          <template #footer>
            <DialogClose><Button variant="light">取消</Button></DialogClose>
            <DialogClose><Button>归档</Button></DialogClose>
          </template>
        </Dialog>
      </div>
    </section>

    <section>
      <h3>三档宽度</h3>
      <div class="row">
        <Dialog
          v-for="size in sizes"
          :key="size"
          :size="size"
          :title="`${size} 档`"
          description="宽度跟着内容走，不要所有弹窗一个尺寸。"
        >
          <template #trigger>
            <Button variant="light">{{ size }}</Button>
          </template>
          <p>当前最大宽度：{{ size }}。</p>
          <template #footer>
            <DialogClose><Button>知道了</Button></DialogClose>
          </template>
        </Dialog>
      </div>
    </section>

    <section>
      <h3>破坏性操作的确认</h3>
      <div class="row">
        <Dialog
          alert
          size="sm"
          title="销毁 3 件物资"
          description="销毁之后无法找回。锁定的物资不在其中。"
        >
          <template #trigger><Button variant="danger">销毁</Button></template>
          <template #footer>
            <DialogClose><Button variant="light">取消</Button></DialogClose>
            <DialogClose><Button variant="danger">销毁 3 件</Button></DialogClose>
          </template>
        </Dialog>
      </div>
    </section>

    <section>
      <h3>填几个字段</h3>
      <div class="row">
        <Dialog
          :open="formOpen"
          title="重命名站点"
          description="保存后弹窗才关，取消直接关。"
          @update:open="onFormOpen"
        >
          <template #trigger><Button variant="light">重命名</Button></template>
          <div class="stack">
            <Field label="名称" required>
              <Input v-model="siteDraft" />
            </Field>
            <Field label="所属地区" help="弹窗里的下拉，面板要盖在弹窗上面">
              <Select v-model="region" :items="regions" />
            </Field>
            <Field label="备注" help="只有本站的管理员能看到">
              <Textarea v-model="formNote" :max-length="200" show-count />
            </Field>
          </div>
          <template #footer>
            <DialogClose><Button variant="light">取消</Button></DialogClose>
            <Button @click="saveSite">保存</Button>
          </template>
        </Dialog>
        <span class="status">{{ siteStatus || `当前：${siteName}` }}</span>
      </div>
    </section>

    <section>
      <h3>自定义焦点落点</h3>
      <div class="row">
        <Dialog
          :open="focusOpen"
          title="填写交接备注"
          description="打开时直接落在备注；关闭后焦点回到外面的按钮。"
          :initial-focus="focusNote"
          :final-focus="focusReturn"
          @update:open="(next) => (focusOpen = next)"
        >
          <template #trigger><Button variant="light">填写备注</Button></template>
          <div class="stack">
            <Field label="名称">
              <Input v-model="handoverName" />
            </Field>
            <Field label="备注">
              <Textarea ref="noteRef" v-model="handoverNote" :max-length="200" show-count />
            </Field>
          </div>
          <template #footer>
            <DialogClose><Button variant="light">取消</Button></DialogClose>
            <Button @click="saveHandover">保存</Button>
          </template>
        </Dialog>
        <button ref="returnRef" class="return-target" type="button">
          关闭后回到这里
        </button>
        <span v-if="handoverSaved" class="status">已保存备注：{{ handoverSaved }}</span>
      </div>
    </section>

    <section>
      <h3>内容很长时只有正文滚动</h3>
      <div class="row">
        <Dialog title="盘点记录" description="标题和行动区固定，中间滚动。">
          <template #trigger>
            <Button variant="light">查看盘点记录</Button>
          </template>
          <ol class="rows">
            <li v-for="row in rows" :key="row.label">
              <span>{{ row.label }}</span>
              <span>{{ row.value }}</span>
            </li>
          </ol>
          <template #footer>
            <DialogClose><Button>知道了</Button></DialogClose>
          </template>
        </Dialog>
      </div>
    </section>

    <section>
      <h3>两处可选装饰</h3>
      <div class="row">
        <Dialog
          ornament
          title="第 12 批次"
          description="标题下的小方点和左下角的线稿都是装饰，默认关着。"
        >
          <template #trigger><Button variant="light">查看批次</Button></template>
          <p>主体内容。</p>
          <template #corner-art>
            <svg viewBox="0 0 120 48" aria-hidden="true">
              <path
                d="M4 44 28 4h20l24 40M48 28h24M78 44l14-24 14 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              />
            </svg>
          </template>
          <template #footer>
            <DialogClose><Button>知道了</Button></DialogClose>
          </template>
        </Dialog>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.stack { display: grid; gap: 1.25rem; }
.status { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.rows { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }
.rows li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--ef-line);
  padding-block: 0.5rem;
}
.return-target {
  border: 1px dashed var(--ef-line);
  background: transparent;
  color: var(--ef-ink-secondary);
  padding: 0.5rem 0.75rem;
  font: inherit;
}
</style>
