<script setup lang="ts">
/*
 * Timeline 演示：四种状态、不带日期、长文字、虚线轴、限高滚动。
 */
import Timeline from "./Timeline.vue";
import TimelineItem from "./TimelineItem.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>已过 · 当前 · 未到 · 危险</h3>
      <div class="frame">
        <Timeline aria-label="勘探日程">
          <TimelineItem date="2026.09.21" title="路线勘定">
            北段管廊的三条备选路线已完成比对。
          </TimelineItem>
          <TimelineItem date="2026.10.02" title="首批测绘数据归档" />
          <TimelineItem status="current" date="2026.10.08" title="补给站扩建">
            第二阶段施工中，预计持续两周。
          </TimelineItem>
          <TimelineItem status="danger" date="2026.10.14" title="终端供电异常">
            备用电源切换失败，现场已按预案停机。
          </TimelineItem>
          <TimelineItem status="upcoming" date="2026.10.21" title="终端停机维护">
            凌晨 2 点至 6 点，期间无法提交记录。
          </TimelineItem>
          <TimelineItem status="upcoming" date="2026.11.03" title="秋季计划收尾" />
        </Timeline>
      </div>
    </section>

    <section>
      <h3>不带日期</h3>
      <div class="frame">
        <Timeline aria-label="提交流程">
          <TimelineItem title="填写采样记录" />
          <TimelineItem title="上传现场照片" />
          <TimelineItem status="current" title="等待复核" />
          <TimelineItem status="upcoming" title="归档" />
        </Timeline>
      </div>
    </section>

    <section>
      <h3>长文字折行</h3>
      <div class="frame">
        <Timeline aria-label="记录">
          <TimelineItem
            date="2026.10.05 14:32"
            title="第三岩层的采样点在连续降雨后出现渗水，取样工作顺延到排水完成之后"
          >
            Samplingpostponeduntildrainagecompletes：英文长串也要能折行，不能把版面撑破。
          </TimelineItem>
          <TimelineItem status="current" date="2026.10.08 09:00" title="排水中" />
        </Timeline>
      </div>
    </section>

    <section>
      <h3>虚线轴</h3>
      <div class="frame">
        <Timeline aria-label="备用计划" line="dashed">
          <TimelineItem date="D-01" title="集结" status="past" />
          <TimelineItem date="D-02" title="沿旧管廊推进" status="current" />
          <TimelineItem date="D-03" title="建立临时中继" status="upcoming" />
        </Timeline>
      </div>
    </section>

    <section>
      <h3>限高滚动</h3>
      <div class="frame">
        <Timeline aria-label="值守日志" :max-height="220">
          <TimelineItem
            v-for="day in 8"
            :key="day"
            :date="`10.${String(day + 1).padStart(2, '0')}`"
            :title="`第 ${day} 天：例行巡检完成`"
            :status="day < 3 ? 'past' : day === 3 ? 'current' : 'upcoming'"
          >
            <template v-if="day === 3">当前值班段的记录仍在汇总。</template>
          </TimelineItem>
        </Timeline>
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
.frame { max-width: 24rem; }
</style>
