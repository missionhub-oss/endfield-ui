<script setup lang="ts">
/*
 * ThemeSwitch 演示：默认尺寸、不同变体与自定义双语文案。
 */
import ThemeSwitch from "./ThemeSwitch.vue";
</script>

<template>
  <div class="demo">
    <div class="row">
      <ThemeSwitch size="sm" />
      <ThemeSwitch size="md" />
      <ThemeSwitch size="lg" variant="accent" />
      <ThemeSwitch
        size="sm"
        light-label="Switch to light mode"
        dark-label="Switch to dark mode"
      />
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
</style>
