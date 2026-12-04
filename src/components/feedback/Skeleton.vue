<script lang="ts">
/* 公开类型：大块 / 几行文字 / 圆形头像。 */
export type SkeletonVariant = "block" | "text" | "circle";
</script>

<script setup lang="ts">
/*
 * 骨架：只画大块，不画细节。
 *
 * 用法：
 *   <Skeleton class="h-32" />                   与内容等大的色块，尺寸由 class 给
 *   <Skeleton variant="text" :lines="4" />      四行文字，末行短一截
 *   <Skeleton variant="circle" />               头像、图标
 *   <Skeleton variant="text" pulse />           很轻的明度往返
 *
 * 自身固定对辅助技术隐藏，使用方传 aria-hidden="false" 也盖不掉；
 * “正在加载”由外层区域的 aria-busy="true" 表达。
 */
import { computed, useAttrs } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** block 默认；text 行高跟随所在位置的字号；circle 圆形。 */
    variant?: SkeletonVariant;
    /** text 的行数，默认 3。多于一行时末行短一截。 */
    lines?: number;
    /** 很轻的明度往返。默认不动。 */
    pulse?: boolean;
  }>(),
  { variant: "block", lines: 3, pulse: false },
);

const count = computed(() => Math.max(1, Math.floor(props.lines))); // 0 或负数也至少画一行
const lineList = computed(() => Array.from({ length: count.value }, (_, index) => index));

const attrs = useAttrs();

/* aria-hidden 固定为 true；class / style 单独合，其余属性照常透传 */
const rootAttrs = computed(() => {
  const { class: _class, style: _style, "aria-hidden": _ariaHidden, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span
    v-bind="rootAttrs"
    aria-hidden="true"
    :data-variant="variant"
    :class="[$attrs.class, 'ef-skeleton', `ef-skeleton--${variant}`, { 'is-pulse': pulse }]"
    :style="$attrs.style"
  >
    <template v-if="variant === 'text'">
      <span
        v-for="index in lineList"
        :key="index"
        :class="[
          'ef-skeleton__line',
          { 'is-short': count > 1 && index === count - 1 },
        ]"
      />
    </template>
  </span>
</template>

<style scoped lang="scss">
/*
 * 默认尺寸与底色用 :where 压到 0 优先级：使用方传一个 .h-32 / .w-40 / .bg-*
 * 就能覆盖，和参考 cn() 合并单个 class 的效果一致。
 */
:where(.ef-skeleton) {
  display: block;
  background: var(--ef-surface-muted);
}

/* 色块与内容等大：宽高可由使用方的 class 覆盖 */
:where(.ef-skeleton--block) {
  width: 100%;
  height: 4rem;
}

/* 几行文字：间距跟着字号走，字号变了行距一起变 */
:where(.ef-skeleton--text) {
  display: flex;
  flex-direction: column;
  gap: 0.6em;
  background: none;
}

:where(.ef-skeleton--circle) {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
}

.ef-skeleton__line {
  display: block;
  width: 100%;
  height: 0.9em;
  background: var(--ef-surface-muted);
}

.ef-skeleton__line.is-short { width: 60%; }

/* 很轻的明度往返，不是扫光 */
:where(.ef-skeleton.is-pulse) { animation: ef-pulse 2s ease-in-out infinite; }

/* 高对比模式：底色被系统换掉，色块就没了——剩一圈 1px 的灰字色轮廓 */
@media (forced-colors: active) {
  .ef-skeleton--block,
  .ef-skeleton--circle,
  .ef-skeleton__line {
    outline: 1px solid GrayText;
    outline-offset: -1px;
  }
}
</style>
