<script setup lang="ts">
/*
 * DialogClose 演示：弹窗里的取消/保存、抽屉 footer、AnimatedDialog 的关闭否决。
 * 主行动先执行自己的保存逻辑，再用普通按钮关闭；只有取消/完成直接包 DialogClose。
 */
import { ref } from "vue";
import Dialog from "./Dialog.vue";
import DialogClose from "./DialogClose.vue";
import Drawer from "./Drawer.vue";
import AnimatedDialog from "../game/AnimatedDialog.vue";
import Button from "../action/Button.vue";
import Field from "../form/Field.vue";
import Input from "../form/Input.vue";

const name = ref("北区仓储站");
const draft = ref(name.value);
const renameOpen = ref(false);

/* 每次打开都从当前名字开始改；取消直接由 DialogClose 关掉 */
function onRenameOpen(next: boolean) {
  if (next) draft.value = name.value;
  renameOpen.value = next;
}

/* 保存是自己的逻辑，执行完再手动关闭；不要把保存按钮包进 DialogClose */
function saveName() {
  name.value = draft.value.trim() || name.value;
  renameOpen.value = false;
}

const done = ref(false);
const note = ref("");

/* AnimatedDialog 先跑这个守卫；返回 false 时保持打开 */
function guardClose() {
  if (done.value) return true;
  note.value = "还有未保存的改动：先点“标记已完成”，再关闭。";
  return false;
}

function markDone() {
  done.value = true;
  note.value = "已标记完成，再点一次“关闭”就会走 onClose。";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>弹窗：取消直接关，保存先保存</h3>
      <div class="row">
        <Dialog
          :open="renameOpen"
          title="重命名站点"
          @update:open="onRenameOpen"
        >
          <template #trigger><Button variant="light">重命名</Button></template>
          <Field label="名称" required>
            <Input v-model="draft" />
          </Field>
          <template #footer>
            <DialogClose><Button variant="light">取消</Button></DialogClose>
            <Button @click="saveName">保存</Button>
          </template>
        </Dialog>
        <span>当前名称：{{ name }}</span>
      </div>
    </section>

    <section>
      <h3>抽屉 footer</h3>
      <div class="row">
        <Drawer title="合金锭">
          <template #trigger><Button variant="light">查看详情</Button></template>
          <p>数量 128。查看完点“完成”关闭抽屉。</p>
          <template #footer>
            <DialogClose><Button>完成</Button></DialogClose>
          </template>
        </Drawer>
      </div>
    </section>

    <section>
      <h3>AnimatedDialog：关闭前先问 onClose</h3>
      <div class="row">
        <AnimatedDialog
          title="阶段记录"
          :on-close="guardClose"
        >
          <template #trigger><Button variant="light">打开阶段记录</Button></template>
          <div class="body">
            <p>这里的“关闭”包在 DialogClose 里，会先走 AnimatedDialog 的 onClose。</p>
            <div class="actions">
              <Button size="sm" @click="markDone">标记已完成</Button>
              <DialogClose><Button size="sm">关闭</Button></DialogClose>
            </div>
            <p v-if="note" class="note">{{ note }}</p>
          </div>
        </AnimatedDialog>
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
/* AnimatedDialog 的正文本身不带内边距，示例自己补 24px，和参考 story 一致 */
.body { padding: 1.5rem; }
.actions { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-block: 1rem; }
.note { color: var(--ef-ink-secondary); }
</style>
