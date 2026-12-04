<script setup lang="ts">
/*
 * PanelHeader 演示：band 标题带、line 细线标题、标题带里的真实控件、
 * extra 直接传节点，以及 #extra 插槽的动态增删。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { h, ref } from "vue";
import Panel from "./Panel.vue";
import PanelBody from "./PanelBody.vue";
import PanelHeader from "./PanelHeader.vue";
import PanelRow from "./PanelRow.vue";
import PanelRows from "./PanelRows.vue";
import Tag from "./Tag.vue";
import Checkbox from "../form/Checkbox.vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import DropdownMenu from "../overlay/DropdownMenu.vue";
import DropdownMenuItem from "../overlay/DropdownMenuItem.vue";
import { Menu } from "../../icons/Menu";

const rows = [
  ["采样点", "128"],
  ["已完成", "96"],
  ["平均深度", "42.5 m"],
  ["最近更新", "2026.10.08"],
] as const;

const unreadOnly = ref(true);
const showCount = ref(true);

/* extra 可以直接传节点，对应参考里的 ReactNode 用法 */
const count = h("span", { class: "tech" }, "04");
</script>

<template>
  <div class="demo">
    <section>
      <h3>band 标题带</h3>
      <Panel class="card">
        <PanelHeader :extra="count">测绘进度</PanelHeader>
        <PanelRows>
          <PanelRow v-for="[label, value] in rows" :key="label" :label="label">
            {{ value }}
          </PanelRow>
        </PanelRows>
      </Panel>
    </section>

    <section>
      <h3>line 细线标题</h3>
      <Panel class="card">
        <PanelHeader variant="line">
          勘探说明
          <template #extra>
            <Tag size="sm" variant="outline">草稿</Tag>
          </template>
        </PanelHeader>
        <PanelBody class="copy">
          面板的底色只比页面差一档，靠 1px 的线分层。没有圆角，也没有阴影。
        </PanelBody>
        <PanelBody class="actions">
          <Button size="sm" variant="light">取消</Button>
          <Button size="sm">保存</Button>
        </PanelBody>
      </Panel>
    </section>

    <section>
      <h3>标题带里的控件</h3>
      <Panel class="wide">
        <PanelHeader>
          测绘进度
          <template #extra>
            <Checkbox v-model="unreadOnly">只看未完成</Checkbox>
            <Tag size="sm" variant="outline">草稿</Tag>
            <Button size="sm" variant="text">导出</Button>
            <DropdownMenu align="end">
              <template #trigger>
                <IconButton size="sm" aria-label="更多操作">
                  <Menu />
                </IconButton>
              </template>
              <DropdownMenuItem>重新测绘</DropdownMenuItem>
              <DropdownMenuItem>归档</DropdownMenuItem>
            </DropdownMenu>
          </template>
        </PanelHeader>
        <PanelRows>
          <PanelRow v-for="[label, value] in rows" :key="label" :label="label">
            {{ value }}
          </PanelRow>
        </PanelRows>
      </Panel>
    </section>

    <section>
      <h3>extra 插槽动态显隐</h3>
      <div class="row">
        <Button size="sm" variant="light" @click="showCount = !showCount">
          {{ showCount ? "隐藏计数" : "显示计数" }}
        </Button>
      </div>
      <Panel class="card">
        <PanelHeader>
          测绘进度
          <template v-if="showCount" #extra>
            <span class="tech">04</span>
          </template>
        </PanelHeader>
        <PanelBody class="copy">
          切换计数：插槽增删时标题右侧不应留下空白。
        </PanelBody>
      </Panel>
    </section>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  gap: 2rem;
}
section {
  display: grid;
  gap: 0.75rem;
}
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.card {
  max-width: 24rem;
}
.wide {
  max-width: 28rem;
}
/* 参考 text-sm 同时给 1.4 行高；不要把正文留给 html 的 1.5 */
.copy {
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  border-top: 1px solid var(--ef-line);
}
.tech {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}
</style>
