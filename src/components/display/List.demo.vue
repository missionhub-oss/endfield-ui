<script setup lang="ts">
/*
 * List 演示：静态行、可选中的行、链接与禁用、紧凑行高、完成态、深色行带。
 */
import { ref } from "vue";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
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
</style>
