<script setup lang="ts">
/*
 * Tabs 演示：block、capsule（宽窄不一 / 横向滚动）、尺寸与禁用（含选中且禁用）、
 * 溢出、受控、wedge。
 * 文案全部虚构。
 */
import { ref } from "vue";
import Tab from "./Tab.vue";
import TabList from "./TabList.vue";
import TabPanel from "./TabPanel.vue";
import Tabs from "./Tabs.vue";

const sections = [
  { value: "news", label: "新闻", body: "最近的新闻条目。" },
  { value: "notice", label: "公告", body: "维护与版本公告。" },
  { value: "event", label: "活动", body: "进行中的活动。" },
  { value: "media", label: "影像", body: "视频与图集。" },
] as const;

const depots = [
  { value: "supply", label: "物资", body: "消耗品与材料。" },
  { value: "gear", label: "装备", body: "可以装配的部件。" },
  { value: "archive", label: "图鉴", body: "见过的全部条目。" },
] as const;

const controlled = ref("notice");
</script>

<template>
  <div class="demo">
    <section>
      <h3>block 格子</h3>
      <Tabs default-value="news">
        <TabList aria-label="情报分类">
          <Tab v-for="section in sections" :key="section.value" :value="section.value">
            {{ section.label }}
          </Tab>
        </TabList>
        <TabPanel
          v-for="section in sections"
          :key="section.value"
          :value="section.value"
          class="panel"
        >
          {{ section.body }}
        </TabPanel>
      </Tabs>
    </section>

    <section>
      <h3>capsule 胶囊</h3>
      <Tabs default-value="all" variant="capsule">
        <TabList aria-label="物品类目">
          <Tab value="all">全部</Tab>
          <Tab value="weapon">武器</Tab>
          <Tab value="material">材料</Tab>
          <Tab value="locked" disabled>未解锁</Tab>
        </TabList>
        <TabPanel value="all" class="panel panel--plain">全部物品。</TabPanel>
        <TabPanel value="weapon" class="panel panel--plain">武器。</TabPanel>
        <TabPanel value="material" class="panel panel--plain">材料。</TabPanel>
      </Tabs>
    </section>

    <section>
      <h3>胶囊：宽窄不一、横向滚动</h3>
      <div class="narrow">
        <Tabs default-value="all" variant="capsule">
          <TabList aria-label="物资类目">
            <Tab value="all">全部</Tab>
            <Tab value="consumable">消耗品与补给</Tab>
            <Tab value="part">部件</Tab>
            <Tab value="blueprint">图纸与测绘记录</Tab>
            <Tab value="archive">归档</Tab>
            <Tab value="pending">待清点的物资</Tab>
          </TabList>
        </Tabs>
      </div>
    </section>

    <section>
      <h3>尺寸与禁用</h3>
      <div class="stack">
        <Tabs v-for="size in ['md', 'sm'] as const" :key="size" default-value="a" :size="size">
          <TabList :aria-label="`${size} 页签`">
            <Tab value="a">概览</Tab>
            <Tab value="b">明细</Tab>
            <Tab value="c" disabled>未开放</Tab>
          </TabList>
        </Tabs>
        <Tabs
          v-for="size in ['md', 'sm'] as const"
          :key="`capsule-${size}`"
          default-value="a"
          :size="size"
          variant="capsule"
        >
          <TabList :aria-label="`${size} 胶囊页签`">
            <Tab value="a">概览</Tab>
            <Tab value="b">明细</Tab>
            <Tab value="c" disabled>未开放</Tab>
          </TabList>
        </Tabs>
      </div>
    </section>

    <section>
      <h3>带数量</h3>
      <div class="stack">
        <Tabs
          v-for="variant in ['block', 'capsule', 'wedge'] as const"
          :key="variant"
          default-value="open"
          size="sm"
          :variant="variant"
        >
          <TabList :aria-label="`${variant} 带数量`">
            <Tab value="open" :count="102">待领取</Tab>
            <Tab value="active" :count="36">进行中</Tab>
            <Tab value="review" :count="0">待复核</Tab>
          </TabList>
        </Tabs>
      </div>
    </section>

    <section>
      <h3>选中且禁用</h3>
      <div class="stack">
        <Tabs default-value="locked">
          <TabList aria-label="格子：选中且禁用">
            <Tab value="open">开放</Tab>
            <Tab value="locked" disabled>封存</Tab>
          </TabList>
        </Tabs>
        <Tabs default-value="locked" variant="capsule">
          <TabList aria-label="胶囊：选中且禁用">
            <Tab value="open">开放</Tab>
            <Tab value="locked" disabled>封存</Tab>
          </TabList>
        </Tabs>
      </div>
    </section>

    <section>
      <h3>页签很多时横向滚动</h3>
      <div class="medium">
        <Tabs default-value="1">
          <TabList aria-label="区域">
            <Tab v-for="index in 9" :key="index" :value="String(index)">
              {{ `第 ${index} 区` }}
            </Tab>
          </TabList>
        </Tabs>
      </div>
    </section>

    <section>
      <h3>受控</h3>
      <Tabs v-model="controlled">
        <TabList aria-label="情报分类">
          <Tab v-for="section in sections" :key="section.value" :value="section.value">
            {{ section.label }}
          </Tab>
        </TabList>
      </Tabs>
      <p class="status">{{ `// value = ${controlled}` }}</p>
    </section>

    <section>
      <h3>楔形</h3>
      <div class="stack">
        <Tabs default-value="supply" variant="wedge">
          <TabList aria-label="仓库分类">
            <Tab v-for="depot in depots" :key="depot.value" :value="depot.value">
              {{ depot.label }}
            </Tab>
            <Tab value="sealed" disabled>封存</Tab>
          </TabList>
          <TabPanel v-for="depot in depots" :key="depot.value" :value="depot.value" class="panel--top">
            {{ depot.body }}
          </TabPanel>
        </Tabs>

        <Tabs default-value="gear" variant="wedge" size="sm">
          <TabList aria-label="仓库分类（小号）">
            <Tab v-for="depot in depots" :key="depot.value" :value="depot.value">
              {{ depot.label }}
            </Tab>
          </TabList>
        </Tabs>

        <p class="note">
          游戏风格界面的一级页签。一个界面里只放一组；二级的分类用格子式或胶囊。
        </p>
      </div>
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
.panel {
  border-top: 1px solid var(--ef-line);
  padding: 1rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
/* capsule 的面板没有顶边；参考 story 只有 p-4 text-sm text-ink-secondary */
.panel--plain {
  border-top: 0;
}
/* wedge 的面板只留上内边距，字色和字号沿用页面 */
.panel--top {
  padding-top: 1rem;
}
.narrow {
  max-width: 24rem;
}
.medium {
  max-width: 28rem;
}
.stack {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  align-items: flex-start;
}
.status {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.note {
  max-width: 34rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
</style>
