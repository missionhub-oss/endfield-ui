<script setup lang="ts">
/*
 * TagPair 演示：普通名值对与突出名值对。
 */
import TagPair from "./TagPair.vue";
</script>

<template>
  <div class="demo">
    <TagPair name="阵营" value="罗德岛" />
    <TagPair name="编号" value="A-042" emphasis />
    <TagPair name="状态" value="已归档" size="sm" />
    <TagPair name="地点" value="终末地工业区" />
  </div>
</template>

<style scoped>
.demo { display: flex; flex-wrap: wrap; gap: 0.5rem; }
</style>
