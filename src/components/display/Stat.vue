<script lang="ts">
export type StatSize = "md" | "lg";
export type StatTrend = "up" | "down";
</script>

<script setup lang="ts">
/*
 * 统计块：不装进卡片，只用左缘一条墨色竖线。
 *
 * 用法：
 *   <Stat label="TOTAL" value="1,280" unit="件" delta="+6%" />
 *   <Stat label="RESERVE" value="342" unit="箱" delta="−2%" trend="down" />
 *   <Stat label="SAMPLE" :value="128" size="lg">
 *     <template #value><RollingNumber :value="128" /></template>
 *   </Stat>
 *
 * 槽位：label / value / unit / delta，优先于同名属性。
 */
import { computed, useSlots } from "vue";
import Tag from "./Tag.vue";

const props = withDefaults(
  defineProps<{
    /** 微标，说明这是什么数。前面的 // 由组件加。 */
    label?: string;
    /** 主角：一个需要被一眼看到的数字。 */
    value?: string | number;
    /** 单位，小一号、与数字基线对齐。 */
    unit?: string | number;
    /** 增量，连同正负号一起传，如 +6%、−2%。 */
    delta?: string | number;
    /** up 渲染为增益签（默认）；down 渲染为危险色文字。 */
    trend?: StatTrend;
    /** 并排几个时，让最重要的那个用 lg。 */
    size?: StatSize;
  }>(),
  { trend: "up", size: "md" },
);

const slots = useSlots();
const hasUnit = computed(
  () => props.unit !== undefined || !!slots.unit,
);
const hasDelta = computed(
  () => props.delta !== undefined || !!slots.delta,
);
</script>

<template>
  <div class="ef-stat" :data-size="size">
    <p class="ef-stat__label">
      <span aria-hidden="true">// </span>
      <slot name="label">{{ label }}</slot>
    </p>

    <p class="ef-stat__figure">
      <span class="ef-stat__value">
        <slot name="value">{{ value }}</slot>
      </span>

      <span v-if="hasUnit" class="ef-stat__unit">
        <slot name="unit">{{ unit }}</slot>
      </span>

      <template v-if="hasDelta">
        <span v-if="trend === 'down'" class="ef-stat__delta-down" data-trend="down">
          <slot name="delta">{{ delta }}</slot>
        </span>
        <Tag v-else variant="gain" size="sm" numeric data-trend="up">
          <slot name="delta">{{ delta }}</slot>
        </Tag>
      </template>
    </p>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 不装卡片，只用左缘一条 4px 的墨线 */
.ef-stat {
  line-height: 1.25;
  min-width: 0;
  border-left: 4px solid var(--ef-ink);
  padding-left: 1rem;
  color: var(--ef-ink);
}

.ef-stat__label {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  color: var(--ef-ink-secondary);
}

.ef-stat__figure {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  margin: 0.5rem 0 0;
  column-gap: 0.5rem;
  row-gap: 0.25rem;
}

/* 大号等宽数字；容器窄时允许在任意位置折行，不撑破版面 */
.ef-stat__value {
  min-width: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-4xl);
  font-weight: 500;
  line-height: 1;
  overflow-wrap: anywhere;
  @include tabular;
}

.ef-stat[data-size="lg"] .ef-stat__value {
  font-size: var(--ef-text-5xl);
}

.ef-stat__unit {
  line-height: 1.4;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

/* 下降不是增益签，是危险色文字 */
.ef-stat__delta-down {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-weight: 700;
  color: var(--ef-danger);
  @include tabular;
}
</style>
