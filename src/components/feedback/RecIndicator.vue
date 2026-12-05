<script lang="ts">
/*
 * 公开契约：组件自己的 props 之外，原生 span 属性
 * （aria-label、id、data-*、事件等）也在类型里。
 *
 * 这里刻意不导出 RecIndicatorProps：库入口的同名类型由
 * scripts/build-proptypes.mjs 从 $props 生成，再导出一次会撞名。
 * `@vue-ignore` 让这些原生属性只留在类型里，运行时继续走 $attrs。
 */
import type { HTMLAttributes } from "vue";

type RecIndicatorOwnProps = {
  /** 方括号里的字，默认 `REC`；直播、实时数据可以写 `LIVE`。 */
  label?: string;
  /** 红点硬切明灭，默认开。关掉后红点常亮。 */
  blink?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 录制指示：一个红点 + `[ REC ]`。
 *
 * 用法：
 *   <RecIndicator />
 *   <RecIndicator label="LIVE" />
 *   <RecIndicator :blink="false" />          红点常亮
 *   <RecIndicator aria-label="正在录制" />    原生属性落到根 span
 *
 * 原生 <ef-rec-indicator> 关明灭要写 JS 属性：el.blink = false；
 * HTML 的 blink="false" 是字符串，仍会被当成真值（共享入口层待修）。
 *
 * 只在确有“进行中”的语义时用（正在录制、直播中、实时数据），不要当氛围装饰——
 * 红色在这套语言里是危险与紧急。
 */
withDefaults(
  defineProps<
    RecIndicatorOwnProps &
      /* @vue-ignore */ Omit<HTMLAttributes, "children"> & {
        /** 主题覆盖和测试常用的原生 data-* 钩子。 */
        [key: `data-${string}`]: unknown;
      }
  >(),
  { label: "REC", blink: true },
);
</script>

<template>
  <span class="ef-rec-indicator">
    <!-- 有意不随主题变：角色色里的“危险”红，作填充用 -->
    <span
      aria-hidden="true"
      :class="['ef-rec-indicator__dot', { 'is-blinking': blink }]"
    />
    <span aria-hidden="true" class="ef-rec-indicator__bracket">[</span>
    <span class="ef-rec-indicator__label"><slot>{{ label }}</slot></span>
    <span aria-hidden="true" class="ef-rec-indicator__bracket">]</span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 根级默认值全部放进 :where()：编译后特异性为 0，
 * 调用方单个工具类（如 text-danger、text-sm）就能覆盖，
 * 与参考用 cn() 合并 className 的效果一致。
 */
:where(.ef-rec-indicator) {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  text-transform: uppercase;
  color: var(--ef-ink);
  @include tabular; // `font-tech` 自带 tnum：含数字的 label 才不会左右跳
}

.ef-rec-indicator__dot {
  width: 0.5rem;
  height: 0.5rem;
  margin-right: 0.125rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: var(--ef-alert);
}

/* 硬切，不渐变：1s 里一半时间亮着 */
.ef-rec-indicator__dot.is-blinking {
  animation: ef-blink 1s step-end infinite;
}

.ef-rec-indicator__bracket { color: var(--ef-ink-tertiary); }

@media (forced-colors: active) {
  .ef-rec-indicator__dot { background: CanvasText; }
  .ef-rec-indicator__bracket { color: GrayText; }
}
</style>
