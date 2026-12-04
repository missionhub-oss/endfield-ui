<script setup lang="ts">
/*
 * Schedule 演示：默认轴、自己指定日期锚、跨月、同轨重叠、链接与换色竖轨、窄容器。
 * 文案与日期全部虚构；垫图是原创的灰阶渐变占位。
 */
import Schedule from "./Schedule.vue";
import ScheduleTrack from "./ScheduleTrack.vue";
import ScheduleItem from "./ScheduleItem.vue";
import { Crosshair } from "../../icons/Crosshair";
import { Menu } from "../../icons/Menu";
import { TriangleRight } from "../../icons/TriangleRight";

const TODAY = "2026-10-09";

const month = { label: "十月排期", start: "2026-10-01", end: "2026-10-31", today: TODAY };
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认（第一天和每月 1 号是日期锚）</h3>
      <Schedule v-bind="month">
        <ScheduleTrack label="测绘">
          <template #icon><Crosshair /></template>
          <ScheduleItem start="2026-10-01" end="2026-10-12" title="管廊北段测绘" type="限时">
            <template #media><div class="media media--0" /></template>
          </ScheduleItem>
          <ScheduleItem start="2026-10-10" end="2026-10-24" title="第三岩层复测" type="常驻">
            <template #media><div class="media media--1" /></template>
          </ScheduleItem>
          <ScheduleItem start="2026-10-26" end="2026-10-31" title="旧输料口" type="限时">
            <template #media><div class="media media--2" /></template>
          </ScheduleItem>
        </ScheduleTrack>
        <ScheduleTrack label="补给">
          <template #icon><TriangleRight /></template>
          <ScheduleItem start="2026-10-05" end="2026-10-11" title="南岸补给周" type="双倍" />
          <ScheduleItem start="2026-10-19" end="2026-10-25" title="北区补给周" type="双倍" />
        </ScheduleTrack>
        <ScheduleTrack label="系统">
          <template #icon><Menu /></template>
          <ScheduleItem variant="system" start="2026-10-01" end="2026-10-31" title="每日巡检签到" />
          <ScheduleItem variant="system" start="2026-10-14" end="2026-10-16" title="例行检修" />
        </ScheduleTrack>
      </Schedule>
    </section>

    <section>
      <h3>自己指定日期锚</h3>
      <Schedule
        v-bind="month"
        :anchors="['2026-10-01', '2026-10-10', '2026-10-19', '2026-10-26']"
      >
        <ScheduleTrack label="测绘">
          <template #icon><Crosshair /></template>
          <ScheduleItem start="2026-10-03" end="2026-10-12" title="管廊北段测绘" type="限时" />
          <ScheduleItem start="2026-10-14" end="2026-10-22" title="第三岩层复测" type="常驻" />
        </ScheduleTrack>
        <ScheduleTrack label="系统">
          <template #icon><Menu /></template>
          <ScheduleItem variant="system" start="2026-10-01" end="2026-10-31" title="每日巡检签到" />
        </ScheduleTrack>
      </Schedule>
    </section>

    <section>
      <h3>跨月（两头超出范围的条目被裁掉）</h3>
      <Schedule label="十月下旬到十一月上旬" start="2026-10-20" end="2026-11-12">
        <ScheduleTrack label="测绘">
          <template #icon><Crosshair /></template>
          <ScheduleItem start="2026-10-10" end="2026-10-24" title="第三岩层复测" type="常驻">
            <template #media><div class="media media--1" /></template>
          </ScheduleItem>
          <ScheduleItem start="2026-10-26" end="2026-11-08" title="旧输料口" type="限时">
            <template #media><div class="media media--2" /></template>
          </ScheduleItem>
        </ScheduleTrack>
        <ScheduleTrack label="系统">
          <template #icon><Menu /></template>
          <ScheduleItem variant="system" start="2026-11-01" end="2026-11-30" title="十一月巡检签到" />
        </ScheduleTrack>
      </Schedule>
    </section>

    <section>
      <h3>同一条轨里重叠</h3>
      <Schedule label="两周" start="2026-10-05" end="2026-10-18">
        <ScheduleTrack label="测绘">
          <template #icon><Crosshair /></template>
          <ScheduleItem start="2026-10-05" end="2026-10-10" title="北段" />
          <ScheduleItem start="2026-10-08" end="2026-10-14" title="中段" />
          <ScheduleItem start="2026-10-09" end="2026-10-11" title="复核" />
          <ScheduleItem start="2026-10-12" end="2026-10-18" title="南段" />
          <ScheduleItem start="2026-10-16" end="2026-10-18" title="收尾" />
        </ScheduleTrack>
      </Schedule>
    </section>

    <section>
      <h3>链接与换色的竖轨</h3>
      <Schedule label="一周" start="2026-10-05" end="2026-10-18" :today="TODAY">
        <ScheduleTrack
          label="测绘"
          :style="{ '--track-color': 'var(--ef-action)', '--track-ink': 'var(--ef-ink)' }"
        >
          <template #icon><Crosshair /></template>
          <ScheduleItem
            start="2026-10-05"
            end="2026-10-11"
            title="管廊北段"
            type="限时"
            href="#schedule-north"
          >
            <template #media><div class="media media--0" /></template>
          </ScheduleItem>
          <ScheduleItem
            start="2026-10-12"
            end="2026-10-18"
            title="管廊南段"
            type="限时"
            href="#schedule-south"
          >
            <template #media><div class="media media--2" /></template>
          </ScheduleItem>
        </ScheduleTrack>
        <ScheduleTrack label="系统">
          <template #icon><Menu /></template>
          <ScheduleItem variant="system" start="2026-10-05" end="2026-10-18" title="每日巡检签到" href="#schedule-sign" />
        </ScheduleTrack>
      </Schedule>
    </section>

    <section>
      <h3>窄容器：横向滚动并冻结竖轨</h3>
      <div class="narrow">
        <Schedule v-bind="month" :day-width="40">
          <ScheduleTrack label="测绘">
            <template #icon><Crosshair /></template>
            <ScheduleItem start="2026-10-03" end="2026-10-12" title="管廊北段测绘" type="限时" />
            <ScheduleItem start="2026-10-14" end="2026-10-22" title="第三岩层复测" type="常驻" />
          </ScheduleTrack>
          <ScheduleTrack label="补给">
            <template #icon><TriangleRight /></template>
            <ScheduleItem start="2026-10-05" end="2026-10-11" title="南岸补给周" type="双倍" />
          </ScheduleTrack>
        </Schedule>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2.25rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.narrow { max-width: 24rem; }
.media { width: 100%; height: 100%; }
.media--0 {
  background: linear-gradient(135deg, var(--ef-neutral-300), var(--ef-neutral-700));
}
.media--1 {
  background: linear-gradient(160deg, var(--ef-neutral-200), var(--ef-neutral-600));
}
.media--2 {
  background: linear-gradient(120deg, var(--ef-neutral-400), var(--ef-neutral-900));
}
</style>
