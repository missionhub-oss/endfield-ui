<script setup lang="ts">
/*
 * Tag / TagPair / Kbd 演示：六种标签、两档尺寸、数字标签、标记、日期块、名值对、键帽。
 */
import Tag from "./Tag.vue";
import TagPair from "./TagPair.vue";
import Kbd from "./Kbd.vue";
</script>

<template>
  <div class="demo">
    <!-- 变体：md / sm 两行，accent 按参考 Story 用外部单类覆盖字体与字重 -->
    <div class="row">
      <Tag>PV</Tag>
      <Tag variant="outline">限时活动</Tag>
      <Tag variant="inverse">档案</Tag>
      <Tag variant="muted">已归档</Tag>
      <Tag variant="accent" class="demo-tech demo-bold">NEW</Tag>
    </div>
    <div class="row">
      <Tag size="sm">PV</Tag>
      <Tag size="sm" variant="outline">限时活动</Tag>
      <Tag size="sm" variant="inverse">档案</Tag>
      <Tag size="sm" variant="muted">已归档</Tag>
      <Tag size="sm" variant="accent" class="demo-tech demo-bold">NEW</Tag>
    </div>

    <!-- 日期块：inverse + numeric，需要留意的那一个加 marked 红角 -->
    <div class="line">
      <Tag variant="inverse" numeric>10.08</Tag>
      <span class="note">// 新闻　2026.10.08</span>
    </div>
    <div class="line">
      <Tag variant="inverse" numeric marked>10.21</Tag>
      <span class="note">// 维护　2026.10.21　小红角标出需要留意的日期</span>
    </div>

    <!-- 增益签：上升用 gain，下降用危险色文字 -->
    <div class="row">
      <Tag variant="gain" numeric>+6%</Tag>
      <Tag variant="gain" size="sm" numeric>+128</Tag>
      <span class="danger">−2%</span>
      <span class="note">上升用增益签；下降用危险色文字加负号。</span>
    </div>

    <div class="row">
      <Tag numeric>2026.12.04</Tag>
      <Tag marked>需要留意</Tag>
      <Tag variant="outline" marked numeric>第 042 号</Tag>
    </div>

    <div class="pair-row">
      <TagPair name="所属" value="第七勘探队" />
      <TagPair name="职能" value="地质测绘" />
      <TagPair name="记录员" value="示例姓名" emphasis />
    </div>
    <div class="pair-row">
      <TagPair size="sm" name="所属" value="第七勘探队" />
      <TagPair size="sm" name="职能" value="地质测绘" />
      <TagPair size="sm" name="记录员" value="示例姓名" emphasis />
    </div>

    <div class="row">
      <span>打开命令面板</span>
      <span><Kbd>Ctrl</Kbd> + <Kbd>K</Kbd></span>
      <span><Kbd size="md">Enter</Kbd></span>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.line { display: flex; align-items: center; gap: 0.75rem; }
.pair-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
/* 演示参考 Story 的外部单类：能盖过 Tag 内建的 500 字重 */
.demo-tech { font-family: var(--ef-font-tech); }
.demo-bold { font-weight: 700; }
.note {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  font-variant-numeric: tabular-nums;
}
.danger {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-weight: 700;
  color: var(--ef-danger);
  font-variant-numeric: tabular-nums;
}
</style>
