<script setup lang="ts">
/*
 * HazardStripe 演示：两档条高、危险操作区的顶边。
 * 演示页会自动发现这个文件，不需要登记。
 */
import Button from "../action/Button.vue";
import ButtonGroup from "../action/ButtonGroup.vue";
import Panel from "../display/Panel.vue";
import PanelBody from "../display/PanelBody.vue";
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
      <Panel>
        <HazardStripe size="sm" />
        <PanelBody>
          <h3 class="danger__title">清空全部记录</h3>
          <p class="danger__copy">
            清空后无法恢复。条纹只是提醒，危险的含义写在这两行字里。
          </p>
          <ButtonGroup class="danger__actions" aria-label="清空记录">
            <Button variant="light">取消</Button>
            <Button variant="danger">清空记录</Button>
          </ButtonGroup>
        </PanelBody>
      </Panel>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 28rem; }
section { display: grid; gap: 0.75rem; }
section > h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stripes { display: grid; gap: 1rem; }
.danger__title { margin: 0; font-size: var(--ef-text-base); font-weight: 500; }
/* 参考 text-sm 同时给 1.4 行高；不要把正文留给 html 的 1.5 */
.danger__copy {
  margin: 0.25rem 0 0;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}
.danger__actions { margin-top: 1rem; }
</style>
