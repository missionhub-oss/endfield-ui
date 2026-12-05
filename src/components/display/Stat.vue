<script lang="ts">
import type { HTMLAttributes } from "vue";

export type StatSize = "md" | "lg";
export type StatTrend = "up" | "down";

export interface StatOwnProps {
  /** 微标，说明这是什么数。前面的 // 由组件加；只用 #label 插槽时可省略。 */
  label?: string;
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
 * 空槽位始终渲染容器，由 :empty 收掉，动态插入的插槽不会漏；
 * 显式传空字符串时保留容器，和参考只排除 undefined / null 一致。
 */
import { computed } from "vue";
import Tag from "./Tag.vue";

const props = withDefaults(defineProps<StatProps>(), {
  label: "",
  trend: "up",
  size: "md",
});

/*
 * 参考用 `!== undefined && !== null` 判断有没有值：空字符串也算有，
 * 会留下空单位与 20px 高的空增益签。给空值容器打 data-blank 标记，
 * 让 :empty 只收掉真正没内容的占位，晚到的插槽和空字符串占位不会互相误伤。
 */
function isBlank(value: string | number | null | undefined) {
  return value !== undefined && value !== null && String(value) === "";
}
const unitBlank = computed(() => isBlank(props.unit));
const deltaBlank = computed(() => isBlank(props.delta));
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

      <span
        class="ef-stat__unit"
        :data-blank="unitBlank ? '' : undefined"
      >
        <slot name="unit">{{ unit }}</slot>
      </span>

      <span
        v-if="trend === 'down'"
        class="ef-stat__delta-down"
        data-trend="down"
        :data-blank="deltaBlank ? '' : undefined"
      >
        <slot name="delta">{{ delta }}</slot>
      </span>
      <Tag
        v-else
        variant="gain"
        size="sm"
        numeric
        data-trend="up"
        :data-blank="deltaBlank ? '' : undefined"
      >
        <slot name="delta">{{ delta }}</slot>
      </Tag>
    </p>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 不装卡片，只用左缘一条 4px 的墨线。
   根规则用 div:where(.ef-stat)：类型选择器 (0,0,1) 压过构建产物里后置的
   reset `* { border: 0 solid }`，又低于使用方单个 class (0,1,0)，
   border-0 / pl-0 / text-* 能像参考的 tailwind-merge 一样盖掉内建值。
   边框拆成长属性：jsdom 不解析简写里的 var()，单测才验得到 4px 宽。 */
:global(div:where(.ef-stat)) {
  line-height: 1.25;
  min-width: 0;
  border-left-width: 4px;
  border-left-style: solid;
  border-left-color: var(--ef-ink);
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

/* 空槽位不占位：插槽晚到后内容出现，容器自动恢复；
   显式传空字符串（data-blank）时保留，和参考只排除 undefined / null 一致 */
.ef-stat__unit:empty:not([data-blank]),
.ef-stat__delta-down:empty:not([data-blank]),
.ef-stat__figure > .ef-tag:empty:not([data-blank]) {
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
