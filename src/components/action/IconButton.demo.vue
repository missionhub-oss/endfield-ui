<script setup lang="ts">
/*
 * IconButton 演示：四种变体、三种尺寸、按下与禁用。
 */
import IconButton from "./IconButton.vue";
import { Close } from "../../icons/Close";
import { Plus } from "../../icons/Plus";
</script>

<template>
  <div class="demo">
    <div class="row">
      <IconButton aria-label="关闭"><Close /></IconButton>
      <IconButton aria-label="关闭" variant="floating"><Close /></IconButton>
      <IconButton aria-label="关闭" variant="accent"><Close /></IconButton>
      <IconButton aria-label="关闭" variant="inverse"><Close /></IconButton>
    </div>

    <div class="row">
      <IconButton aria-label="新增" size="sm"><Plus /></IconButton>
      <IconButton aria-label="新增" size="md"><Plus /></IconButton>
      <IconButton aria-label="新增" size="lg"><Plus /></IconButton>
    </div>

    <div class="row">
      <IconButton aria-label="加粗" pressed>B</IconButton>
      <IconButton aria-label="斜体">I</IconButton>
      <IconButton aria-label="删除" disabled><Close /></IconButton>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
</style>
