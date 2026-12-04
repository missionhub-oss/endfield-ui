<script setup lang="ts">
/*
 * Popover 演示：基本操作、快速改名、无标题说明、右对齐与四个方向。
 */
import { ref } from "vue";
import Popover from "./Popover.vue";
import PopoverClose from "./PopoverClose.vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import Checkbox from "../form/Checkbox.vue";
import Field from "../form/Field.vue";
import Input from "../form/Input.vue";
import { StatusInfo } from "../../icons/StatusInfo";

const thumbnails = ref(true);
const compact = ref(false);

const name = ref("北岭三号站");
const draft = ref(name.value);
const renameOpen = ref(false);

function onRenameOpen(next: boolean) {
  if (next) draft.value = name.value; // 每次打开都从当前名字开始改
  renameOpen.value = next;
}

function saveName() {
  name.value = draft.value.trim() || name.value;
  renameOpen.value = false;
}

const sides = ["top", "right", "bottom", "left"] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <div class="row">
        <Popover title="显示" description="只影响这一页，换一页还是默认的样子。">
          <template #trigger>
            <Button variant="light">显示设置</Button>
          </template>
          <div class="stack">
            <Checkbox v-model="thumbnails">缩略图</Checkbox>
            <Checkbox v-model="compact">紧凑行距</Checkbox>
          </div>
          <div class="actions">
            <PopoverClose>
              <Button size="sm">完成</Button>
            </PopoverClose>
          </div>
        </Popover>
      </div>
    </section>

    <section>
      <h3>快速改一个字段</h3>
      <div class="row">
        <span class="title">{{ name }}</span>
        <Popover
          :open="renameOpen"
          title="重命名"
          @update:open="onRenameOpen"
        >
          <template #trigger>
            <Button variant="text">改名</Button>
          </template>
          <form class="stack" @submit.prevent="saveName">
            <Field label="站点名称">
              <Input v-model="draft" />
            </Field>
            <div class="actions">
              <PopoverClose>
                <Button variant="light" size="sm">取消</Button>
              </PopoverClose>
              <Button type="submit" size="sm">保存</Button>
            </div>
          </form>
        </Popover>
      </div>
    </section>

    <section>
      <h3>带链接的说明</h3>
      <div class="row">
        <span>本周配额 1,280 件</span>
        <Popover aria-label="配额怎么算" align="center">
          <template #trigger>
            <IconButton aria-label="配额怎么算"><StatusInfo /></IconButton>
          </template>
          <p>
            配额按上一周的实际消耗重新核定，每周一 04:00 生效。临时追加的部分
            不计入下一周的基数。
          </p>
          <a href="#quota">查看核定记录</a>
        </Popover>
      </div>
    </section>

    <section>
      <h3>放在右边缘时改成右对齐</h3>
      <div class="row row--end">
        <Popover title="对齐" description="面板的右边缘和触发按钮对齐。" align="end">
          <template #trigger>
            <Button variant="light">右对齐</Button>
          </template>
          <PopoverClose>
            <Button size="sm">知道了</Button>
          </PopoverClose>
        </Popover>
      </div>
    </section>

    <section>
      <h3>四个方向</h3>
      <div class="row row--wide">
        <Popover
          v-for="side in sides"
          :key="side"
          :side="side"
          align="center"
          :title="side"
          description="放不下时会翻到对面。"
        >
          <template #trigger>
            <Button variant="light" size="sm">{{ side }}</Button>
          </template>
          <span>面板出现在 {{ side }}。</span>
        </Popover>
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
.row--end { justify-content: flex-end; }
.row--wide { gap: 4rem 6rem; padding: 3rem 1rem; justify-content: center; }
.stack { display: flex; flex-direction: column; gap: 0.75rem; }
.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.title { font-size: var(--ef-text-lg); font-weight: 700; }
a { color: var(--ef-ink); text-underline-offset: 4px; }
</style>
