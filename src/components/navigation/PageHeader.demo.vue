<script setup lang="ts">
/*
 * PageHeader 演示：面包屑、返回、行动区、分隔线、吸顶、窄容器、长标题、统计、入场。
 * 面包屑、页签、标签、统计都用库里的真实组件，和参考故事一致。
 */
import { defineComponent, h, ref } from "vue";
import Button from "../action/Button.vue";
import Stat from "../display/Stat.vue";
import Tab from "../display/Tab.vue";
import TabList from "../display/TabList.vue";
import Tabs from "../display/Tabs.vue";
import Tag from "../display/Tag.vue";
import Breadcrumb from "./Breadcrumb.vue";
import BreadcrumbItem from "./BreadcrumbItem.vue";
import PageHeader from "./PageHeader.vue";
import PageHeaderBack from "./PageHeaderBack.vue";

const run = ref(0);

/* 演示“按钮：自己处理点击”：参考故事里是 history.back()，这里只回退演示页 */
function goBack() {
  if (typeof history !== "undefined") history.back();
}

/* 演示用“路由链接”：把 to 换成 href，模拟参考里的 render 用法 */
const DemoLink = defineComponent({
  name: "DemoLink",
  props: { to: { type: String, required: true } },
  setup(linkProps, { slots }) {
    return () => h("a", { href: linkProps.to }, slots.default?.());
  },
});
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
          <Breadcrumb aria-label="面包屑">
            <BreadcrumbItem href="#station">站点</BreadcrumbItem>
            <BreadcrumbItem href="#seventh">第七勘探队</BreadcrumbItem>
            <BreadcrumbItem current>档案</BreadcrumbItem>
          </Breadcrumb>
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
        <template #breadcrumb>
          <Breadcrumb aria-label="面包屑">
            <BreadcrumbItem href="#station">站点</BreadcrumbItem>
            <BreadcrumbItem href="#seventh">第七勘探队</BreadcrumbItem>
            <BreadcrumbItem current>档案</BreadcrumbItem>
          </Breadcrumb>
        </template>
        <template #actions>
          <Button variant="action">新建记录</Button>
        </template>

        <Tabs default-value="all">
          <TabList aria-label="档案分类">
            <Tab value="all">全部</Tab>
            <Tab value="survey">测绘</Tab>
            <Tab value="supply">补给</Tab>
            <Tab value="film">影像</Tab>
          </TabList>
        </Tabs>
      </PageHeader>
    </section>

    <section>
      <h3>下面一行放统计</h3>
      <PageHeader meta="// DISPATCH" divider>
        <template #title>调度台<Tag size="sm" class="tag-inline">试运行</Tag></template>
        <template #actions>
          <Button>导出</Button>
        </template>

        <div class="stats">
          <Stat label="IN TRANSIT" value="14" unit="批" size="lg" />
          <Stat label="DELAYED" value="2" unit="批" />
          <Stat label="LOAD" value="386" unit="件" />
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
          <template #breadcrumb>
            <Breadcrumb aria-label="面包屑">
              <BreadcrumbItem href="#station">站点</BreadcrumbItem>
              <BreadcrumbItem href="#seventh">第七勘探队</BreadcrumbItem>
              <BreadcrumbItem current>档案</BreadcrumbItem>
            </Breadcrumb>
          </template>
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
      <h3>返回的几种写法</h3>
      <div class="back-list">
        <PageHeader title="按钮：自己处理点击">
          <template #back><PageHeaderBack @click="goBack" /></template>
        </PageHeader>
        <PageHeader title="链接：传 href">
          <template #back>
            <PageHeaderBack href="#archive" aria-label="返回档案" />
          </template>
        </PageHeader>
        <PageHeader title="路由库的链接：传 as">
          <template #back>
            <PageHeaderBack :as="DemoLink" to="#archive" aria-label="返回档案" />
          </template>
        </PageHeader>
        <PageHeader title="禁用：没有上一页可回">
          <template #back><PageHeaderBack disabled /></template>
        </PageHeader>
        <PageHeader title="带字的 back 按钮">
          <template #back>
            <Button variant="back" href="#archive">档案</Button>
          </template>
        </PageHeader>
      </div>
    </section>

    <section>
      <h3>吸顶</h3>
      <div
        class="frame"
        data-scroller
        tabindex="0"
        role="region"
        aria-label="正文"
      >
        <PageHeader sticky title="十月第二批">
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
      <div class="entrance" :key="run">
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
        <Button size="sm" @click="run += 1">重播</Button>
        <p class="note">微文字行 → 标题 → 说明，各自从左边淡入归位；返回和按钮不动。</p>
      </div>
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
/* 返回的几种写法：参考故事用 gap-8（32px），比“各格可有可无”的 40px 紧一档 */
.back-list { display: grid; gap: 2rem; }
/* 入场区：参考故事是 gap-6（24px），页头与重播按钮之间留得比默认紧；
   justify-items 左对齐，按钮不会撑满整行（对应参考的 flex-col items-start） */
.entrance { display: grid; gap: 1.5rem; justify-items: start; }
.entrance .ef-page-header { width: 100%; }
.tag-inline { margin-left: 0.75rem; vertical-align: middle; }
.stats { display: flex; flex-wrap: wrap; column-gap: 3rem; row-gap: 1.5rem; }
.narrow { max-width: 36rem; }
.tiny { width: 16rem; border: 1px dashed var(--ef-line-strong); padding: 0.75rem; }
.frame { height: 20rem; overflow: auto; border: 1px solid var(--ef-line); padding-inline: 1rem; }
.frame:focus-visible { outline: 2px solid var(--ef-focus); outline-offset: -2px; }
.body-copy { display: grid; gap: 1rem; padding-block: 1.5rem; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
