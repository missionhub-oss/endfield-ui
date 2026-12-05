<script setup lang="ts">
/*
 * ButtonGroup 演示：一比一复刻参考的 Group 故事——
 * 默认靠右 / 两端对齐 / 起点对齐小间距 / 竖排等宽 / 组外通宽按钮。
 */
import Button from "./Button.vue";
import ButtonGroup from "./ButtonGroup.vue";
</script>

<template>
  <div class="demo">
    <ButtonGroup aria-label="表单操作">
      <Button variant="light">取消</Button>
      <Button>确认</Button>
    </ButtonGroup>

    <ButtonGroup align="between" aria-label="向导步骤">
      <Button variant="back">上一步</Button>
      <Button>下一步</Button>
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
      <Button variant="light">稍后再说</Button>
      <Button>立即前往</Button>
    </ButtonGroup>

    <Button block size="lg">通宽按钮</Button>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 28rem; }
/* 对照参考的 max-w-56：竖排演示放在 14rem 窄栏里，按钮靠 items-stretch 等宽。 */
.demo-narrow { max-width: 14rem; }
</style>
