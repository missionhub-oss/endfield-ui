<script setup lang="ts">
/*
 * List 演示：静态行、可选中的行、链接与禁用、紧凑行高、完成态、深色行带，
 * 以及 Panel / ScrollArea / Drawer 里的组合用法。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Drawer from "../overlay/Drawer.vue";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
import Panel from "./Panel.vue";
import PanelHeader from "./PanelHeader.vue";
import ScrollArea from "./ScrollArea.vue";
import Tag from "./Tag.vue";

const samples = [
  { id: "a", name: "管廊北段", depth: "42.5 m", day: "10.08", description: "// 采样　2026.10.08" },
  { id: "b", name: "第三岩层", depth: "118.0 m", day: "10.05", description: "// 采样　2026.10.05" },
  { id: "c", name: "旧输料口", depth: "9.2 m", day: "09.28", description: "// 采样　2026.09.28" },
  { id: "d", name: "沉降观测点", depth: "0.6 m", day: "09.21", description: "// 采样　2026.09.21" },
];

const current = ref("b");
const bandCurrent = ref("b");

function select(id: string) {
  current.value = id;
}

function selectBand(id: string) {
  bandCurrent.value = id;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>静态行</h3>
      <List class="narrow">
        <ListRow v-for="sample in samples" :key="sample.id" :end="sample.depth">
          <template #default>{{ sample.name }}</template>
        </ListRow>
      </List>
    </section>

    <section>
      <h3>可选中的行</h3>
      <List aria-label="采样点" class="narrow">
        <ListRow
          v-for="sample in samples"
          :key="sample.id"
          :selected="current === sample.id"
          :end="sample.depth"
          :description="sample.description"
          @click="select(sample.id)"
        >
          <template #start>
            <Tag variant="inverse" size="sm" numeric>{{ sample.day }}</Tag>
          </template>
          {{ sample.name }}
        </ListRow>
      </List>
    </section>

    <section>
      <h3>链接行与禁用</h3>
      <List class="narrow">
        <ListRow href="#north" end="42.5 m">管廊北段</ListRow>
        <ListRow href="#layer" end="118.0 m" selected>第三岩层</ListRow>
        <ListRow href="#inlet" end="—" disabled description="尚未开放">
          旧输料口
        </ListRow>
      </List>
    </section>

    <section>
      <h3>紧凑行高</h3>
      <List class="narrow">
        <ListRow
          v-for="sample in samples"
          :key="sample.id"
          size="sm"
          :end="sample.depth"
        >
          <template #default>{{ sample.name }}</template>
        </ListRow>
      </List>
    </section>

    <section>
      <h3>完成态</h3>
      <List class="narrow">
        <ListRow completed end="2026.10.05">校准传感器</ListRow>
        <ListRow completed end="2026.10.06" description="// 第二班">
          更换滤芯
        </ListRow>
        <ListRow end="进行中" selected>复核采样记录</ListRow>
        <ListRow end="未开始">归档</ListRow>
        <ListRow completed :completed-word="null" size="sm" end="2026.10.02">
          不带描边词的小号行
        </ListRow>
      </List>
    </section>

    <section>
      <h3>深色行带：选中行反转成白底</h3>
      <List variant="band" aria-label="行带采样点" class="narrow">
        <ListRow
          v-for="sample in samples"
          :key="sample.id"
          :selected="bandCurrent === sample.id"
          :end="sample.depth"
          :description="sample.description"
          @click="selectBand(sample.id)"
        >
          <template #start>
            <Tag variant="inverse" size="sm" numeric>{{ sample.day }}</Tag>
          </template>
          {{ sample.name }}
        </ListRow>
      </List>
    </section>

    <section>
      <h3>深色行带：链接、禁用、完成与紧凑</h3>
      <List variant="band" class="narrow">
        <ListRow href="#north" end="42.5 m">管廊北段</ListRow>
        <ListRow href="#layer" end="118.0 m" disabled>第三岩层（封闭中）</ListRow>
        <ListRow completed end="9.2 m">旧输料口</ListRow>
        <ListRow size="sm" end="0.6 m">沉降观测点</ListRow>
      </List>
    </section>

    <section>
      <h3>窄容器里截断</h3>
      <div class="narrow-box">
        <List>
          <ListRow end="118.0 m" description="// 采样　2026.10.05">
            第三岩层东侧的补充采样点
          </ListRow>
          <ListRow end="9.2 m">旧输料口</ListRow>
        </List>
      </div>
    </section>

    <section>
      <h3>组合：面板里的长列表（自己滚，不撑高面板）</h3>
      <Panel class="combo-panel">
        <PanelHeader extra="08">站点</PanelHeader>
        <ScrollArea aria-label="站点列表" class="combo-scroll">
          <List aria-label="站点列表">
            <ListRow href="#N-01" end="N-01">北区仓储站</ListRow>
            <ListRow href="#N-07" end="N-07">三号管廊中继</ListRow>
            <ListRow href="#E-02" end="E-02">东线补给点</ListRow>
            <ListRow href="#E-05" end="E-05">第三岩层营地</ListRow>
            <ListRow href="#S-03" end="S-03">南口检修站</ListRow>
            <ListRow href="#S-08" end="S-08">气象观测点</ListRow>
            <ListRow href="#W-04" end="W-04">西线转运场</ListRow>
            <ListRow href="#W-09" end="W-09">备用电源站</ListRow>
          </List>
        </ScrollArea>
      </Panel>
    </section>

    <section>
      <h3>组合：抽屉导航（单个 class 负外边距铺满）</h3>
      <div class="row">
        <Drawer side="left" size="sm" title="导航">
          <template #trigger><Button variant="light">打开导航</Button></template>
          <List class="list-bleed" aria-label="导航">
            <ListRow href="#terminal" selected>终端</ListRow>
            <ListRow href="#depot">仓库</ListRow>
            <ListRow href="#survey">测绘</ListRow>
            <ListRow href="#settings">设置</ListRow>
          </List>
        </Drawer>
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
.narrow { max-width: 28rem; }
.narrow-box { width: 13rem; border: 1px dashed var(--ef-line-strong); }

/* 组合演示：面板不限高，滚动交给内部 ScrollArea；画布演示抽屉正文的 1rem 内边距 */
.combo-panel { max-width: 20rem; }
.combo-scroll { max-height: 14rem; }
.row { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.list-bleed { margin-inline: -1rem; }
</style>
