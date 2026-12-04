<script lang="ts">
/*
 * 进度短横的公开类型。
 */
import type { HTMLAttributes } from "vue";

/* 组件自己的 props；运行时只声明这些，其余原生 span 属性继续走 attrs。 */
type DashIndicatorOwnProps = {
  /** 一共几项。 */
  count: number;
  /** 当前是第几项，从 0 起。 */
  index: number;
};

/*
 * 公开类型：连同原生 <span> 的属性一起接受，title / data-* / aria-* / role 都有补全。
 * 默认 role 是 img，和参考一样可以在使用处覆盖。
 */
export type DashIndicatorProps = DashIndicatorOwnProps & HTMLAttributes;
</script>

<script setup lang="ts">
/*
 * 进度短横：一排短横线表示"共几项、在第几项"。
 *
 * 用法：
 *   <DashIndicator :count="5" :index="1" />
 *   <DashIndicator :count="zones.length" :index="active" aria-hidden="true" />
 *
 * 只做指示，不可点击；要能翻动，旁边配一个 Navigator 或一对翻页钮。
 */
import { computed, useAttrs } from "vue";

const props = defineProps<DashIndicatorOwnProps>();

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const total = computed(() => Math.max(0, Math.floor(props.count)));
const current = computed(() =>
  Math.min(Math.max(Math.floor(props.index), 0), total.value - 1),
);

const defaultLabel = computed(
  () => `第 ${current.value + 1} 项，共 ${total.value} 项`,
);

/* 名称可以换掉；旁边已经有导航器播报位置时，给它加 aria-hidden */
const label = computed(
  () => (attrs["aria-label"] as string | undefined) ?? defaultLabel.value,
);
</script>

<template>
  <span
    class="ef-dash-indicator"
    role="img"
    :aria-label="label"
    v-bind="attrs"
  >
    <span
      v-for="position in total"
      :key="position"
      :class="[
        'ef-dash-indicator__dash',
        { 'is-current': position - 1 === current },
      ]"
      :data-current="position - 1 === current ? '' : undefined"
    />
  </span>
</template>

<style scoped lang="scss">
/* :where 把特异性让给使用方：外部 class / inline style 能覆盖这里的布局与尺寸 */
:where(.ef-dash-indicator) {
  /* 放不下时各根等比收窄：短横本来就能收，卡住的是这一层自己的最小宽度 */
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  align-items: center;
  gap: 0.25rem;
}

:where(.ef-dash-indicator__dash) {
  width: 1rem;
  height: 0.125rem;
  flex-shrink: 1;
  background: var(--ef-line-strong);
  transition:
    width var(--ef-duration-base) var(--ef-ease-standard),
    background-color var(--ef-duration-base) var(--ef-ease-standard);
}

/* 当前一根除了换色还加长一倍，不只靠颜色 */
:where(.ef-dash-indicator__dash.is-current) {
  width: 2rem;
  background: var(--ef-accent-ink);
}

/* --- 高对比模式：底色被系统换掉，整排会不见 ------------------------ */

@media (forced-colors: active) {
  .ef-dash-indicator__dash {
    background: CanvasText;
  }

  .ef-dash-indicator__dash.is-current {
    background: Highlight;
  }
}
</style>
