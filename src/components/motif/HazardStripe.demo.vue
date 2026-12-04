<script setup lang="ts">
/*
 * HazardStripe 演示：两档条高、危险操作区的顶边。
 * 演示页会自动发现这个文件，不需要登记。
 */
import Button from "../action/Button.vue";
import ButtonGroup from "../action/ButtonGroup.vue";
import HazardStripe from "./HazardStripe.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>两档条高</h3>
      <div class="stripes">
        <HazardStripe size="sm" />
        <HazardStripe />
      </div>
    </section>

    <section>
      <h3>危险操作区的顶边</h3>
      <div class="danger">
        <HazardStripe size="sm" />
        <div class="danger__body">
          <h4>清空全部记录</h4>
          <p>清空后无法恢复。条纹只是提醒，危险的含义写在这两行字里。</p>
          <ButtonGroup aria-label="清空记录">
            <Button variant="light">取消</Button>
            <Button variant="danger">清空记录</Button>
          </ButtonGroup>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 28rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stripes { display: grid; gap: 1rem; }
.danger { border: 1px solid var(--ef-line); background: var(--ef-surface); }
.danger__body { display: grid; gap: 0.5rem; padding: 1rem; }
.danger__body h4 { margin: 0; font-size: var(--ef-text-base); font-weight: 500; }
.danger__body p { margin: 0 0 0.5rem; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
