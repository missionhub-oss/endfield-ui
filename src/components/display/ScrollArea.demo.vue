<script setup lang="ts">
/*
 * ScrollArea 演示：纵向、限高、横向、双向、面板里的长列表、窄容器、配合回到顶部、
 * 交出滚动元素。外框几何按参考故事逐块给：只有需要边框/内边距的场景才加。
 * 组合用本库自己的组件，不画假标签、假时间线。
 */
import { ref } from "vue";
import ScrollArea from "./ScrollArea.vue";
import BackToTop from "../navigation/BackToTop.vue";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
import Panel from "./Panel.vue";
import PanelHeader from "./PanelHeader.vue";
import Tag from "./Tag.vue";
import Texture from "../motif/Texture.vue";
import Timeline from "./Timeline.vue";
import TimelineItem from "./TimelineItem.vue";

const entries = [
  "三号管廊北段复测完成",
  "补给车 TR-2041 到站",
  "信标 B-12 电量低，已更换",
  "第三岩层采样 6 处",
  "终端例行自检通过",
  "夜班交接，无遗留",
  "二号线限行解除",
  "滤芯入库 12 件",
  "测绘图第 14 幅归档",
  "气象站读数回传中断 4 分钟",
  "备用电源切换演练",
  "管廊南口照明检修",
  "早班交接，遗留 1 项",
  "补给申请已提交",
  "第七勘探区巡检",
  "通信中继重启",
];

const stations = [
  ["N-01", "北区仓储站"],
  ["N-07", "三号管廊中继"],
  ["E-02", "东线补给点"],
  ["E-05", "第三岩层营地"],
  ["S-03", "南口检修站"],
  ["S-08", "气象观测点"],
  ["W-04", "西线转运场"],
  ["W-09", "备用电源站"],
] as const;

const viewport = ref<HTMLDivElement | null>(null);

function onViewport(element: HTMLDivElement | null) {
  viewport.value = element;
}

const backTopViewport = ref<HTMLDivElement | null>(null);

function onBackTopViewport(element: HTMLDivElement | null) {
  backTopViewport.value = element;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>纵向</h3>
      <ScrollArea aria-label="值守日志" class="area area--vertical">
        <ol class="log">
          <li v-for="(entry, index) in entries" :key="entry" class="log__row">
            <span class="log__time">
              {{ `${String(6 + Math.floor(index / 2)).padStart(2, "0")}:${index % 2 === 0 ? "10" : "40"}` }}
            </span>
            <span class="log__text">{{ entry }}</span>
          </li>
        </ol>
      </ScrollArea>
    </section>

    <section>
      <h3>高度上限：内容短就跟着矮</h3>
      <div class="row row--start">
        <ScrollArea aria-label="今天的日志" class="area area--max-height">
          <ol class="log">
            <li v-for="entry in entries.slice(0, 3)" :key="entry" class="log__row">
              <span class="log__text">{{ entry }}</span>
            </li>
          </ol>
        </ScrollArea>
        <ScrollArea aria-label="本周的日志" class="area area--max-height">
          <ol class="log">
            <li v-for="entry in entries" :key="entry" class="log__row">
              <span class="log__text">{{ entry }}</span>
            </li>
          </ol>
        </ScrollArea>
      </div>
    </section>

    <section>
      <h3>横向</h3>
      <ScrollArea aria-label="站点" orientation="horizontal" class="area area--horizontal">
        <ul class="stations">
          <li v-for="[code, name] in stations" :key="code" class="station">
            <Tag size="sm" numeric>{{ code }}</Tag>
            <span class="station__name">{{ name }}</span>
          </li>
        </ul>
      </ScrollArea>
    </section>

    <section>
      <h3>两个方向</h3>
      <ScrollArea aria-label="测绘图" orientation="both" class="area area--both">
        <div class="map">
          <Texture variant="grid" />
          <span
            v-for="([code], index) in stations"
            :key="code"
            class="map__pin"
            :style="{
              left: `${8 + ((index * 23) % 80)}%`,
              top: `${10 + ((index * 37) % 75)}%`,
            }"
          >
            + {{ code }}
          </span>
        </div>
      </ScrollArea>
    </section>

    <section>
      <h3>面板里的长列表</h3>
      <Panel class="panel">
        <PanelHeader>
          站点
          <template #extra><span class="tech">08</span></template>
        </PanelHeader>
        <ScrollArea aria-label="站点" class="area area--in-panel">
          <List aria-label="站点">
            <ListRow
              v-for="[code, name] in stations"
              :key="code"
              :href="`#${code}`"
              :end="code"
            >
              {{ name }}
            </ListRow>
          </List>
        </ScrollArea>
      </Panel>
    </section>

    <section>
      <h3>窄容器</h3>
      <div class="narrow">
        <ScrollArea aria-label="值守日志" class="area area--narrow">
          <ol class="log">
            <li v-for="entry in entries" :key="entry" class="log__row">
              <span class="log__text">{{ entry }}</span>
            </li>
          </ol>
        </ScrollArea>
      </div>
    </section>

    <section>
      <h3>配合回到顶部</h3>
      <div class="backtop">
        <ScrollArea
          aria-label="日程"
          class="area area--backtop"
          :viewport-ref="onBackTopViewport"
        >
          <Timeline aria-label="日程">
            <TimelineItem
              v-for="(entry, index) in entries.slice(0, 10)"
              :key="entry"
              :date="`10.${String(index + 2).padStart(2, '0')}`"
              :title="entry"
              :status="index < 3 ? 'past' : index === 3 ? 'current' : 'upcoming'"
            />
          </Timeline>
        </ScrollArea>
        <BackToTop
          :target="backTopViewport"
          :threshold="80"
          size="sm"
          aria-label="回到日程顶部"
          class="backtop__button"
        />
      </div>
    </section>

    <section>
      <h3>交出真正在滚的元素</h3>
      <ScrollArea
        aria-label="巡检记录"
        class="area area--ref"
        :viewport-ref="onViewport"
      >
        <ol class="log">
          <li v-for="(entry, index) in entries.slice(0, 10)" :key="entry" class="log__row">
            <span class="log__time">{{ `10.${String(index + 2).padStart(2, "0")}` }}</span>
            <span class="log__text">{{ entry }}</span>
          </li>
        </ol>
      </ScrollArea>
      <p class="readout">
        {{ viewport ? "viewportRef 已拿到滚动元素" : "等待挂载…" }}
      </p>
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
.row { display: flex; flex-wrap: wrap; gap: 2rem; }
.row--start { align-items: flex-start; }

/* 各块按参考故事给几何，不再套统一的边框与内边距 */
.area--vertical { block-size: 14rem; inline-size: 18rem; }
.area--max-height {
  max-block-size: 12rem;
  inline-size: 16rem;
  border: 1px solid var(--ef-line);
  padding-inline: 0.75rem;
}
.area--horizontal { max-inline-size: 36rem; }
.area--both {
  block-size: 16rem;
  max-inline-size: 36rem;
  border: 1px solid var(--ef-line);
}
.area--in-panel { max-block-size: 14rem; }
.area--narrow { block-size: 10rem; }
.area--backtop {
  block-size: 16rem;
  border: 1px solid var(--ef-line);
  padding-inline: 0.75rem;
  padding-block: 0.5rem;
}
.area--ref { block-size: 14rem; inline-size: 18rem; }

.panel { max-inline-size: 24rem; }

.backtop { position: relative; inline-size: 18rem; }
.backtop__button { position: absolute; right: 1.25rem; bottom: 0.75rem; }

.narrow {
  inline-size: 14rem;
  padding: 0.75rem;
  border: 1px dashed var(--ef-line-strong);
}

.log { display: flex; flex-direction: column; font-size: var(--ef-text-sm); }
.log__row {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding-block: 0.5rem;
  border-block-end: 1px solid var(--ef-line);
}
.log__row:last-child { border-block-end: 0; }
.log__time {
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  font-variant-numeric: tabular-nums;
}
.log__text { min-inline-size: 0; overflow-wrap: anywhere; }

.stations { display: flex; gap: 0.75rem; }
.station {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 0.5rem;
  inline-size: 10rem;
  padding: 0.75rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}
.station__name { font-size: var(--ef-text-sm); font-weight: 500; }

.map {
  position: relative;
  inline-size: 56rem;
  block-size: 32rem;
  background-color: var(--ef-surface-sunken);
}
.map__pin {
  position: absolute;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.tech {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}

.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
