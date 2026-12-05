<script setup lang="ts">
/*
 * Popover 演示：基本操作、快速改名、无标题说明、右对齐与四个方向、默认打开。
 */
import { ref } from "vue";
import Popover from "./Popover.vue";
import PopoverClose from "./PopoverClose.vue";
import Button from "../action/Button.vue";
import ButtonGroup from "../action/ButtonGroup.vue";
import IconButton from "../action/IconButton.vue";
import Field from "../form/Field.vue";
import Input from "../form/Input.vue";
import Switch from "../form/Switch.vue";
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
          <div class="controls">
            <Switch v-model="thumbnails">缩略图</Switch>
            <Switch v-model="compact">紧凑行距</Switch>
          </div>
          <ButtonGroup>
            <PopoverClose>
              <Button size="sm">完成</Button>
            </PopoverClose>
          </ButtonGroup>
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
            <Button variant="text" :show-end-icon="false">改名</Button>
          </template>
          <form class="stack" @submit.prevent="saveName">
            <Field label="站点名称">
              <Input v-model="draft" />
            </Field>
            <ButtonGroup>
              <PopoverClose>
                <Button variant="light" size="sm">取消</Button>
              </PopoverClose>
              <Button type="submit" size="sm">保存</Button>
            </ButtonGroup>
          </form>
        </Popover>
      </div>
    </section>

    <section>
      <h3>带链接的说明</h3>
      <div class="row row--tight">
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
        <Popover title="显示" description="只影响这一页，换一页还是默认的样子。" align="end">
          <template #trigger>
            <Button variant="light">显示设置</Button>
          </template>
          <div class="controls">
            <Switch v-model="thumbnails">缩略图</Switch>
            <Switch v-model="compact">紧凑行距</Switch>
          </div>
          <ButtonGroup>
            <PopoverClose>
              <Button size="sm">完成</Button>
            </PopoverClose>
          </ButtonGroup>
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

    <section>
      <h3>打开的样子</h3>
      <div class="row row--open">
        <!-- 参考的 Open 故事就是 defaultOpen：打开时焦点进面板，和真实打开一样 -->
        <Popover
          default-open
          title="显示"
          description="只影响这一页，换一页还是默认的样子。"
        >
          <template #trigger>
            <Button variant="light">显示设置</Button>
          </template>
          <div class="controls">
            <Switch :default-value="true">缩略图</Switch>
            <Switch>紧凑行距</Switch>
          </div>
          <ButtonGroup>
            <PopoverClose>
              <Button size="sm">完成</Button>
            </PopoverClose>
          </ButtonGroup>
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
/* 参考 Explain 故事的外层是 gap-2（8px），图标和文字比默认行距近 4px */
.row--tight { gap: 0.5rem; }
.row--wide { gap: 4rem 6rem; padding: 3rem 1rem; justify-content: center; }
.row--open { min-height: 18rem; align-items: flex-start; }
.controls { display: flex; flex-direction: column; }
.stack { display: flex; flex-direction: column; gap: 0.75rem; }
.title { font-size: var(--ef-text-lg); font-weight: 700; }
a { color: var(--ef-ink); text-decoration: underline; text-underline-offset: 4px; }
</style>
