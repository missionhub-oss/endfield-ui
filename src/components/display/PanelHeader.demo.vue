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
import { createIcon } from "../../icons/create-icon";

/*
 * “更多”：三个小方块，和参考故事的 MoreIcon 同一画法。
 * 演示用来验证标题带右侧的图标按钮，不新增组件内部的图标依赖。
 */
const MoreIcon = createIcon("MoreIcon", () =>
  h("path", {
    d: "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z",
    fill: "currentColor",
    stroke: "none",
  }),
);

const rows = [
  ["采样点", "128"],
  ["已完成", "96"],
  ["平均深度", "42.5 m"],
  ["最近更新", "2026.10.08"],
] as const;

const unreadOnly = ref(true);
const showCount = ref(true);

/*
 * 第一处 extra 直接传节点，对应参考里的 ReactNode 用法。
 * 节点在 setup 里创建，拿不到本文件 scoped 的 .tech；字号字族写进 style，
 * 和第四处模板插槽里的 04 保持同一种 tech 字体。
 */
const count = h(
  "span",
  {
    style: {
      fontFamily: "var(--ef-font-tech)",
      fontVariantNumeric: "tabular-nums",
    },
  },
  "04",
);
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
      <h3>标签插槽与无内边距的行</h3>
      <Panel class="card">
        <PanelHeader variant="line">
          属性明细
          <template #extra><Tag size="sm" variant="outline">草稿</Tag></template>
        </PanelHeader>
        <PanelRows class="bleed">
          <PanelRow>
            <template #label><span class="label-mark">采样点</span></template>
            497
          </PanelRow>
          <PanelRow label="已完成">96</PanelRow>
          <PanelRow label="最近更新">2026.10.08</PanelRow>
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
                  <MoreIcon />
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
/* 标签插槽里的自定义节点，验证 #label 优先于 label 属性 */
.label-mark {
  border-bottom: 1px dashed var(--ef-line);
}
/* PanelRows 的默认左右内边距由 :where 给出，单个 class 就能清零 */
.bleed {
  padding-inline: 0;
}
</style>
