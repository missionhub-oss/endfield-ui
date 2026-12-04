<script setup lang="ts">
/*
 * Badge 演示：数量、上限、零值、圆点、读屏说明、贴在被标记控件上。
 */
import Badge from "./Badge.vue";
import IconButton from "../action/IconButton.vue";
import { Crosshair } from "../../icons/Crosshair";
</script>

<template>
  <div class="demo">
    <div class="row">
      <Badge :count="3" />
      <Badge :count="120" />
      <Badge :count="120" :max="9" />
      <Badge :count="0" />
      <Badge :count="0" show-zero />
      <Badge dot />
    </div>

    <div class="row">
      <Badge :count="12" label="12 条未读">
        <IconButton aria-label="通知"><Crosshair /></IconButton>
      </Badge>
      <Badge dot label="有新内容">
        <IconButton aria-label="档案"><Crosshair /></IconButton>
      </Badge>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
</style>
