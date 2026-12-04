<script lang="ts">
/*
 * 公开类型：朝向与 rule 之外，原生 div 属性（id、aria-*、data-*、事件）
 * 以及 Vue 的 class / style / key / ref 都在类型里；
 * 运行时它们经 $attrs 直接落到根节点。
 */
import type { HTMLAttributes, VNodeProps } from "vue";

/* 公开类型：朝向。 */
export type RegistrationStripOrientation = "horizontal" | "vertical";

/* 组件自己的 props；原生属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type RegistrationStripOwnProps = {
  /** 横条默认；竖条贴标签组末尾。 */
  orientation?: RegistrationStripOrientation;
  /** 横条后面接一段灰线、撑满容器，用作名称下方的分隔线。 */
  rule?: boolean;
};

/* 参考的原生 div 类型也接受任意 data-*；Vue 的 HTMLAttributes 默认不含它。 */
type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

export type RegistrationStripProps = RegistrationStripOwnProps &
  Omit<HTMLAttributes, "children"> &
  VNodeProps &
  DataAttributes;
</script>

<script setup lang="ts">
/*
 * 注册色条：品红、青、黄三段的微条，印刷品语气的点缀。
 * 纯装饰，不承担任何数据或状态含义；一个版块最多一处，离图表远一点。
 *
 * 用法：
 *   <RegistrationStrip />
 *   <RegistrationStrip orientation="vertical" />
 *   <RegistrationStrip rule />  横条后面接一条撑满容器的灰线
 *
 * 横条高 3px、每段 64px；竖条是三段 6 × 14px 叠放。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<RegistrationStripOwnProps>(), {
  orientation: "horizontal",
  rule: false,
});

const vertical = computed(() => props.orientation === "vertical");
const classes = computed(() => [
  "ef-registration-strip",
  `ef-registration-strip--${props.orientation}`,
  { "ef-registration-strip--rule": props.rule && !vertical.value },
]);
</script>

<template>
  <div
    :class="classes"
    :data-orientation="orientation"
    aria-hidden="true"
  >
    <span class="ef-registration-strip__segment ef-registration-strip__segment--magenta" />
    <span class="ef-registration-strip__segment ef-registration-strip__segment--cyan" />
    <span class="ef-registration-strip__segment ef-registration-strip__segment--yellow" />
    <!-- 横条才接灰线：竖条没有可延展的方向。 -->
    <span
      v-if="rule && !vertical"
      class="ef-registration-strip__rule"
    />
  </div>
</template>

<style scoped lang="scss">
/* 横条：三段固定宽，整体不超出容器。 */
.ef-registration-strip {
  display: flex;
  height: 3px;
  max-width: 100%;
  /* 纯装饰：不挡操作、不可选中。 */
  pointer-events: none;
  user-select: none;

  &--rule {
    width: 100%;
  }

  /* 竖条：三段上下叠放，宽度由每段给。 */
  &--vertical {
    display: inline-flex;
    flex-direction: column;
    height: auto;
    max-width: none;

    .ef-registration-strip__segment {
      width: 0.375rem;
      height: 0.875rem;
      flex-shrink: 0;
    }
  }

  &__segment {
    width: 4rem;
    min-width: 0;
    flex-shrink: 1;
  }

  &__segment--magenta { background: var(--ef-reg-magenta); }
  &__segment--cyan { background: var(--ef-reg-cyan); }
  &__segment--yellow { background: var(--ef-reg-yellow); }

  &__rule {
    min-width: 0;
    flex: 1;
    background: var(--ef-line);
  }

  /* 装饰层在高对比与打印下整个去掉。 */
  @media (forced-colors: active), print {
    display: none;
  }
}
</style>
