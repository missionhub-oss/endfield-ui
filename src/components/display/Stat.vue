<script lang="ts">
import type { HTMLAttributes } from "vue";

export type StatSize = "md" | "lg";
export type StatTrend = "up" | "down";

export interface StatOwnProps {
  /** 微标，说明这是什么数。前面的 // 由组件加。 */
  label: string;
  /** 主角：一个需要被一眼看到的数字；纯插槽写法可省略。 */
  value?: string | number;
  /** 单位，小一号、与数字基线对齐。 */
  unit?: string | number | null;
  /** 增量，连同正负号一起传，如 +6%、−2%。 */
  delta?: string | number | null;
  /** up 渲染为增益签（默认）；down 渲染为危险色文字。 */
  trend?: StatTrend;
  /** 并排几个时，让最重要的那个用 lg。 */
  size?: StatSize;
}

/* 根节点原生属性（id、class、aria-* 等）只用于类型提示，运行时照旧走 attrs 透传 */
export interface StatProps
  extends StatOwnProps,
    /* @vue-ignore */ HTMLAttributes {}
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
 * 空槽位始终渲染容器，由 :empty 收掉，动态插入的插槽不会漏。
 */
import Tag from "./Tag.vue";

withDefaults(defineProps<StatProps>(), { trend: "up", size: "md" });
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

      <span class="ef-stat__unit">
        <slot name="unit">{{ unit }}</slot>
      </span>

      <span v-if="trend === 'down'" class="ef-stat__delta-down" data-trend="down">
        <slot name="delta">{{ delta }}</slot>
      </span>
      <Tag v-else variant="gain" size="sm" numeric data-trend="up">
        <slot name="delta">{{ delta }}</slot>
      </Tag>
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
  @include tabular;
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

/* 空槽位不占位：插槽晚到后内容出现，容器自动恢复 */
.ef-stat__unit:empty,
.ef-stat__delta-down:empty,
.ef-stat__figure > .ef-tag:empty {
  display: none;
}

/* 下降不是增益签，是危险色文字 */
.ef-stat__delta-down {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 700;
  color: var(--ef-danger);
  @include tabular;
}
</style>
