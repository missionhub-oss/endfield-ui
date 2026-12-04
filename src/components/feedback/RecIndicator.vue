<script setup lang="ts">
/*
 * 录制指示：一个红点 + `[ REC ]`。
 *
 * 用法：
 *   <RecIndicator />
 *   <RecIndicator label="LIVE" />
 *   <RecIndicator :blink="false" />          红点常亮
 *
 * 只在确有“进行中”的语义时用（正在录制、直播中、实时数据），不要当氛围装饰——
 * 红色在这套语言里是危险与紧急。
 */
withDefaults(
  defineProps<{
    /** 方括号里的字，默认 `REC`；直播、实时数据可以写 `LIVE`。 */
    label?: string;
    /** 红点硬切明灭，默认开。关掉后红点常亮。 */
    blink?: boolean;
  }>(),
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

.ef-rec-indicator {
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
