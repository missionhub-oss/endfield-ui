<script setup lang="ts">
/*
 * 一条属性行：左边属性名，右边属性值。
 *
 * 用法：
 *   <PanelRow label="生命值">5,495</PanelRow>
 *   <PanelRow>
 *     <template #label><span>攻击力</span></template>
 *     312
 *   </PanelRow>
 *
 * 输出 <div><dt>属性名</dt><dd>属性值</dd></div>；PanelRows 提供外层的 <dl>。
 * 标签优先用 #label 插槽，其次用 label 属性。
 */
withDefaults(
  defineProps<{
    /** 属性名；#label 插槽优先。 */
    label?: string;
  }>(),
  { label: "" },
);
</script>

<template>
  <div class="ef-panel-row">
    <dt class="ef-panel-row__label">
      <slot name="label">{{ label }}</slot>
    </dt>
    <dd class="ef-panel-row__value">
      <slot />
    </dd>
  </div>
</template>

<style scoped lang="scss">
.ef-panel-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.625rem;
  border-bottom: 1px solid var(--ef-line);
}

/* 最后一条不再画线：面板的底边已经结束这一组 */
.ef-panel-row:last-child {
  border-bottom: 0;
}

.ef-panel-row__label {
  font-size: var(--ef-text-sm);
  /* 参考 text-sm 的行高是 1.4，全局默认 1.5 会把行盒撑松 */
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

.ef-panel-row__value {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--ef-ink);
}
</style>
