<script setup lang="ts">
/*
 * Spinner 演示：两种尺寸、带读屏文字与纯装饰。
 */
import Spinner from "./Spinner.vue";
import Button from "../action/Button.vue";
</script>

<template>
  <div class="demo">
    <div class="row">
      <Spinner />
      <Spinner size="sm" />
      <Spinner label="正在同步档案" />
      <Spinner label="" />
    </div>
    <div class="row">
      <Button loading loading-text="保存中">保存</Button>
      <Button variant="action" loading>提交</Button>
      <Button variant="light" loading>载入</Button>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
</style>
