<script setup lang="ts">
/*
 * Kbd 演示：单个键、组合键、两种尺寸。
 */
import Kbd from "./Kbd.vue";
</script>

<template>
  <div class="demo">
    <div class="row">
      <Kbd>Ctrl</Kbd><span>+</span><Kbd>K</Kbd>
      <span>打开命令面板</span>
    </div>
    <div class="row">
      <Kbd size="md">Enter</Kbd>
      <Kbd size="md">Shift</Kbd><span>+</span><Kbd size="md">Tab</Kbd>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.25rem; }
.row { display: flex; align-items: center; gap: 0.5rem; font-size: var(--ef-text-sm); }
</style>
