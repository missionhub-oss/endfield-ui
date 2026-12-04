<script setup lang="ts">
/*
 * ButtonGroup 演示：横排/竖排、三种对齐、两种间距。
 */
import Button from "./Button.vue";
import ButtonGroup from "./ButtonGroup.vue";
</script>

<template>
  <div class="demo">
    <ButtonGroup aria-label="表单操作">
      <Button variant="light">取消</Button>
      <Button>保存草稿</Button>
      <Button variant="action">发布</Button>
    </ButtonGroup>

    <ButtonGroup align="between" aria-label="向导步骤">
      <Button variant="back">上一页</Button>
      <Button>下一页</Button>
    </ButtonGroup>

    <ButtonGroup align="start" gap="sm" aria-label="领取数量">
      <Button variant="light">领取 ×1</Button>
      <Button variant="action">领取 ×10</Button>
    </ButtonGroup>

    <ButtonGroup
      orientation="vertical"
      aria-label="窄栏里的操作"
      class="demo-narrow"
    >
      <Button variant="light">以后再说</Button>
      <Button>继续前进</Button>
    </ButtonGroup>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 22rem; }
/* 对照参考的 max-w-56：竖排演示放在 14rem 窄栏里。 */
.demo-narrow { max-width: 14rem; }
</style>
