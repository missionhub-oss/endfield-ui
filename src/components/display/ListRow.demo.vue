<script setup lang="ts">
/*
 * ListRow 演示：静态、可选中、链接与禁用、紧凑行高、完成态（含节点完成词）、
 * 深色行带里的完成态，以及 ScrollArea 里的组合用法。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Tag from "./Tag.vue";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
import ScrollArea from "./ScrollArea.vue";

const samples = [
  { id: "a", name: "管廊北段", depth: "42.5 m", day: "10.08", description: "// 采样　2026.10.08" },
  { id: "b", name: "第三岩层", depth: "118.0 m", day: "10.05", description: "// 采样　2026.10.05" },
  { id: "c", name: "旧输料口", depth: "9.2 m", day: "09.28", description: "// 采样　2026.09.28" },
];

const current = ref("b");
const bandCurrent = ref("b");
const closeCount = ref(0);

function select(id: string) {
  current.value = id;
}

function selectBand(id: string) {
  bandCurrent.value = id;
}

function closeRow() {
  closeCount.value += 1;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>静态行与行首插槽</h3>
      <List>
        <ListRow
          v-for="sample in samples"
          :key="sample.id"
          :end="sample.depth"
        >
          {{ sample.name }}
        </ListRow>
        <ListRow size="sm" end="0.6 m">
          <template #start>
            <Tag variant="inverse" size="sm" numeric>09.21</Tag>
          </template>
          沉降观测点
        </ListRow>
      </List>
    </section>

    <section>
      <h3>可选中的行</h3>
      <List aria-label="采样点">
        <ListRow
          v-for="sample in samples"
          :key="sample.id"
          :selected="current === sample.id"
          :end="sample.depth"
          :description="sample.description"
          @click="select(sample.id)"
        >
          {{ sample.name }}
        </ListRow>
      </List>
    </section>

    <section>
      <h3>链接行与禁用</h3>
      <List>
        <ListRow href="#north" end="42.5 m">管廊北段</ListRow>
        <ListRow href="#layer" end="118.0 m" selected>第三岩层</ListRow>
        <ListRow href="#inlet" end="—" disabled description="尚未开放">
          旧输料口
        </ListRow>
      </List>
    </section>

    <section>
      <h3>完成态</h3>
      <List>
        <ListRow completed end="2026.10.05">校准传感器</ListRow>
        <ListRow completed end="2026.10.06" description="// 第二班">
          更换滤芯
        </ListRow>
        <ListRow completed end="2026.10.07">
          复核采样记录
          <template #completed-word>CLEAR</template>
        </ListRow>
        <ListRow completed end="2026.10.08">
          描边词换成节点
          <template #completed-word>
            <span class="word-strong">CLEAR</span>
          </template>
        </ListRow>
        <ListRow completed :completed-word="null" size="sm" end="2026.10.02">
          不带描边词的小号行
        </ListRow>
      </List>
    </section>

    <section>
      <h3>深色行带：选中行反转成白底；完成态保持主色</h3>
      <List variant="band" aria-label="行带采样点">
        <ListRow
          v-for="sample in samples"
          :key="sample.id"
          :selected="bandCurrent === sample.id"
          :end="sample.depth"
          :description="sample.description"
          @click="selectBand(sample.id)"
        >
          {{ sample.name }}
        </ListRow>
        <ListRow completed end="9.2 m">旧输料口（已完成）</ListRow>
        <ListRow href="#layer" end="118.0 m" disabled>第三岩层（封闭中）</ListRow>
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
      <h3>组合：滚动区里的长列表</h3>
      <ScrollArea aria-label="站点列表" class="scroll">
        <List aria-label="站点列表">
          <ListRow href="#N-01" end="N-01">北区仓储站</ListRow>
          <ListRow href="#N-07" end="N-07">三号管廊中继</ListRow>
          <ListRow href="#E-02" end="E-02">东线补给点</ListRow>
          <ListRow href="#E-05" end="E-05">第三岩层营地</ListRow>
          <ListRow href="#S-03" end="S-03">南口检修站</ListRow>
          <ListRow href="#S-08" end="S-08">气象观测点</ListRow>
        </List>
      </ScrollArea>
    </section>

    <section>
      <h3>整行按钮：control-attrs 给控件补可访问名</h3>
      <List>
        <ListRow
          end="Esc"
          :control-attrs="{ 'aria-label': '关闭当前记录' }"
          @click="closeRow"
        >
          关闭<span class="sr-only">（已点击 {{ closeCount }} 次）</span>
        </ListRow>
        <ListRow>
          <Button variant="light" size="sm">打开记录</Button>
        </ListRow>
      </List>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 34rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.narrow-box { width: 13rem; border: 1px dashed var(--ef-line-strong); }
.scroll { max-height: 12rem; }
/* 节点完成词：只加粗，不改 GhostText 的描边画法 */
.word-strong { font-weight: 700; }
</style>
