<script setup lang="ts">
/*
 * Panel 演示：band 标题带、line 细线标题、标题带里的控件、不描边。
 * 演示页会自动发现这个文件，不需要登记。
 *
 * 文案全部虚构；标题带里的控件用真实组件，验证反转主题对嵌套控件、
 * 焦点环和下拉浮层同样生效。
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

/* “更多”：三个小方块，和参考故事的 MoreIcon 同一画法 */
const MoreIcon = createIcon("MoreIcon", () =>
  h("path", {
    d: "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z",
    fill: "currentColor",
    stroke: "none",
  }),
);

const unreadOnly = ref(true);

const rows = [
  ["采样点", "128"],
  ["已完成", "96"],
  ["平均深度", "42.5 m"],
  ["最近更新", "2026.10.08"],
] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>band 标题带</h3>
      <Panel class="card">
        <PanelHeader>
          测绘进度
          <template #extra><span class="tech">04</span></template>
        </PanelHeader>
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
      <h3>不描边</h3>
      <Panel :bordered="false" class="card">
        <PanelBody class="copy">只靠底色差分层的面板。</PanelBody>
      </Panel>
    </section>

    <section>
      <h3>使用方覆盖底色与描边</h3>
      <Panel class="card accent">
        <PanelBody class="copy">一个 class 换成强调色描边，默认令牌不动。</PanelBody>
      </Panel>
      <Panel class="card tinted">
        <PanelBody class="copy">底色走 --ef-panel-bg，不依赖样式表加载顺序。</PanelBody>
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
/* 单类覆盖走组件暴露的变量，不依赖样式加载顺序 */
.accent {
  --ef-panel-border: 1px solid var(--ef-action);
}
.tinted {
  --ef-panel-bg: var(--ef-surface-sunken);
}
.tech {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}
</style>
