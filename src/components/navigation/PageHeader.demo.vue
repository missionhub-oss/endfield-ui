<script setup lang="ts">
/*
 * PageHeader 演示：面包屑、返回、行动区、分隔线、吸顶、窄容器、长标题、入场。
 * 面包屑用普通 HTML 模拟，组件本身不 import 其他组的 Breadcrumb。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import PageHeader from "./PageHeader.vue";
import PageHeaderBack from "./PageHeaderBack.vue";

const run = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>完整页头</h3>
      <PageHeader
        meta="// ARCHIVE　共 128 条"
        title="档案"
        description="按站点和月份归档的现场记录。"
        divider
      >
        <template #breadcrumb>
          <nav class="crumbs" aria-label="面包屑">
            <ol>
              <li><a href="#station">站点</a></li>
              <li><a href="#seventh">第七勘探队</a></li>
              <li aria-current="page">档案</li>
            </ol>
          </nav>
        </template>
        <template #actions>
          <Button>导出</Button>
          <Button variant="action">新建记录</Button>
        </template>
      </PageHeader>
    </section>

    <section>
      <h3>带返回</h3>
      <PageHeader
        meta="// TR-2041　2026.10.08"
        title="十月第二批"
        description="北区仓储站发出，三号管廊转运。"
      >
        <template #back>
          <PageHeaderBack href="#archive" aria-label="返回档案" />
        </template>
        <template #actions>
          <Button>退回</Button>
          <Button variant="action">签收</Button>
        </template>
      </PageHeader>
    </section>

    <section>
      <h3>各格可有可无</h3>
      <div class="stack">
        <PageHeader title="只有标题" />
        <PageHeader title="标题和微文字行" meta="// SETTINGS" />
        <PageHeader title="标题和行动">
          <template #actions>
            <Button variant="action">保存</Button>
          </template>
        </PageHeader>
        <PageHeader
          title="标题和说明"
          description="说明写这一页是做什么的，一两句就够。写不出来就不写。"
          divider
        />
      </div>
    </section>

    <section>
      <h3>下面一行放页签</h3>
      <PageHeader title="档案">
        <template #actions>
          <Button variant="action">新建记录</Button>
        </template>
        <div class="tabs" role="tablist" aria-label="档案分类">
          <button type="button" role="tab" aria-selected="true">全部</button>
          <button type="button" role="tab" aria-selected="false">测绘</button>
          <button type="button" role="tab" aria-selected="false">补给</button>
          <button type="button" role="tab" aria-selected="false">影像</button>
        </div>
      </PageHeader>
    </section>

    <section>
      <h3>长标题折行</h3>
      <div class="narrow">
        <PageHeader
          title="第七勘探区首批测绘数据的归档说明与复核安排（十月修订）"
          description="这一版把复核从月底提前到了每周五，归档的截止时间不变。"
        >
          <template #back>
            <PageHeaderBack href="#archive" aria-label="返回档案" />
          </template>
          <template #actions>
            <Button>下载</Button>
          </template>
        </PageHeader>
      </div>
    </section>

    <section>
      <h3>窄容器里行动区折下去</h3>
      <div class="tiny">
        <PageHeader
          meta="// TR-2041"
          title="十月第二批"
          description="北区仓储站发出，三号管廊转运。"
        >
          <template #back>
            <PageHeaderBack href="#archive" aria-label="返回档案" />
          </template>
          <template #actions>
            <Button size="sm">退回</Button>
            <Button size="sm" variant="action">签收</Button>
          </template>
        </PageHeader>
      </div>
    </section>

    <section>
      <h3>吸顶</h3>
      <div class="frame" tabindex="0" role="region" aria-label="正文">
        <PageHeader
          sticky
          title="十月第二批"
        >
          <template #back>
            <PageHeaderBack href="#archive" aria-label="返回档案" />
          </template>
          <template #actions>
            <Button variant="action">签收</Button>
          </template>
        </PageHeader>
        <div class="body-copy">
          <p v-for="index in 14" :key="index">
            {{ `第 ${index} 段：这一段是编的，用来把正文撑到够长，滚动的时候能看见页头留在顶上。` }}
          </p>
        </div>
      </div>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="stack" :key="run">
        <PageHeader
          meta="// TR-2041　2026.10.08"
          title="十月第二批"
          description="北区仓储站发出，三号管廊转运。"
        >
          <template #back>
            <PageHeaderBack href="#archive" aria-label="返回档案" />
          </template>
          <template #actions>
            <Button variant="action">签收</Button>
          </template>
        </PageHeader>
      </div>
      <Button size="sm" @click="run += 1">重播</Button>
      <p class="note">微文字行 → 标题 → 说明，各自从左边淡入归位；返回和按钮不动。</p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2.5rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stack { display: grid; gap: 2.5rem; }
.crumbs { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
.crumbs li { display: inline-flex; align-items: center; gap: 0.5rem; }
.crumbs li + li::before { content: "/"; color: var(--ef-ink-tertiary); }
.crumbs a:hover { color: var(--ef-ink); text-decoration: underline; text-underline-offset: 0.25rem; }
.crumbs [aria-current="page"] { color: var(--ef-ink); font-weight: 700; }
.tabs { display: flex; gap: 0.25rem; border-bottom: 1px solid var(--ef-line); }
.tabs button {
  padding: 0.5rem 0.75rem;
  border-bottom: 2px solid transparent;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
.tabs button[aria-selected="true"] { border-bottom-color: var(--ef-ink); color: var(--ef-ink); font-weight: 700; }
.narrow { max-width: 36rem; }
.tiny { width: 16rem; border: 1px dashed var(--ef-line-strong); padding: 0.75rem; }
.frame { height: 20rem; overflow: auto; border: 1px solid var(--ef-line); padding-inline: 1rem; }
.body-copy { display: grid; gap: 1rem; padding-block: 1.5rem; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
