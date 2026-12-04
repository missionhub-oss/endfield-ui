<script setup lang="ts">
/*
 * ButtonGroup 演示：横排/竖排、三种对齐、两种间距。
 */
import Button from "./Button.vue";
import ButtonGroup from "./ButtonGroup.vue";
</script>

<template>
  <div class="demo">
    <ButtonGroup>
      <Button variant="light">取消</Button>
      <Button>保存草稿</Button>
      <Button variant="action">发布</Button>
    </ButtonGroup>

    <ButtonGroup align="between">
      <Button variant="back">上一页</Button>
      <Button>下一页</Button>
    </ButtonGroup>

    <ButtonGroup align="start" gap="sm">
      <Button variant="light">领取 ×1</Button>
      <Button variant="action">领取 ×10</Button>
    </ButtonGroup>

    <ButtonGroup orientation="vertical">
      <Button variant="light">以后再说</Button>
      <Button>继续前进</Button>
    </ButtonGroup>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 22rem; }
</style>
