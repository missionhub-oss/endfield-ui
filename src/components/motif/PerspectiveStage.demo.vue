<script setup lang="ts">
/*
 * PerspectiveStage 演示：单点透视五面 3D 展厅容器，含主墙焦点内容与地板印记。
 */
import PerspectiveStage from "./PerspectiveStage.vue";
</script>

<template>
  <div class="demo">
    <PerspectiveStage
      left-code="SECTOR // W-01"
      right-code="SECTOR // E-04"
      motto="持续精进 · 共建生态"
      style="--ef-stage-height: 28rem"
    >
      <div class="wall">
        <span class="tag">ENDFIELD // HALL</span>
        <h3>三维透视主墙</h3>
        <p>默认插槽贴合在纵深远景墙面，外框自动构筑顶棚、左右侧墙与地坪。</p>
      </div>
    </PerspectiveStage>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
}
.wall {
  margin: auto;
  display: grid;
  gap: 0.75rem;
  padding: 2rem;
  text-align: center;
}
.tag {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.14em;
  color: var(--ef-accent-ink);
}
h3 {
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  color: var(--ef-ink);
}
p {
  max-width: 28rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
</style>
