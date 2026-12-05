<script setup lang="ts">
/*
 * TagPair 演示：普通名值对、突出名值对，以及带图标和局部强调的富内容。
 */
import { Lock } from "../../icons";
import TagPair from "./TagPair.vue";
</script>

<template>
  <div class="demo">
    <TagPair name="阵营" value="罗德岛" />
    <TagPair name="编号" value="A-042" emphasis />
    <TagPair name="状态" value="已归档" size="sm" />
    <TagPair name="地点" value="终末地工业区" />
    <TagPair name="批次" :value="42" />
    <TagPair>
      <template #name><span class="pair-icon"><Lock :size="16" />权限</span></template>
      <template #value>仅限<strong>内部</strong></template>
    </TagPair>
  </div>
</template>

<style scoped>
.demo { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.pair-icon { display: inline-flex; align-items: center; gap: 0.25rem; }
</style>
