<script setup lang="ts">
/*
 * Tag / TagPair / Kbd 演示：六种标签、数字标签、标记、名值对、键帽。
 */
import Tag from "./Tag.vue";
import TagPair from "./TagPair.vue";
import Kbd from "./Kbd.vue";
</script>

<template>
  <div class="demo">
    <div class="row">
      <Tag>PV</Tag>
      <Tag variant="outline">活动</Tag>
      <Tag variant="inverse">2026.12.04</Tag>
      <Tag variant="muted">已完成</Tag>
      <Tag variant="accent">NEW</Tag>
      <Tag variant="gain">+6%</Tag>
    </div>

    <div class="row">
      <Tag size="sm">小号</Tag>
      <Tag size="md">中号</Tag>
      <Tag numeric>2026.12.04</Tag>
      <Tag marked>需要留意</Tag>
      <Tag variant="outline" marked numeric>第 042 号</Tag>
    </div>

    <div class="row">
      <TagPair name="阵营" value="罗德岛" />
      <TagPair name="编号" value="A-042" emphasis />
      <TagPair name="状态" value="已归档" size="sm" />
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.875rem; }
</style>
