<script lang="ts">
/* 公开类型：三种画法。 */
export type GhostTextVariant = "hatch" | "outline" | "solid";
</script>

<script setup lang="ts">
/*
 * 镂空巨字：版面背景层里的一个词或一个编号，不是标题。
 * 它只管长相与隐藏：放在哪、被谁裁切由使用方定——通常是绝对定位在一个
 * relative + overflow-clip 的版块里。字号默认是巨字档，用 class 换。
 *
 * 用法：
 *   <GhostText>//Archive</GhostText>
 *   <GhostText variant="outline">Section 03</GhostText>
 *   <GhostText variant="solid" style="font-size: 4rem">//Record</GhostText>
 *
 * 内容要短，写与版块相关的真实词语；一个版块一个；窄屏上往往直接去掉更好。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /**
     * hatch 字形透明、细斜纹填充，版块分隔与背景；
     * outline 字形透明、只有浅色描边，章节编号与完成态；
     * solid 纯墨色，越过容器边界被截断。
     */
    variant?: GhostTextVariant;
  }>(),
  { variant: "hatch" },
);

const classes = computed(() => ["ef-ghost-text", `ef-ghost-text--${props.variant}`]);
</script>

<template>
  <span
    :class="classes"
    :data-variant="variant"
    aria-hidden="true"
  ><slot /></span>
</template>

<style scoped lang="scss">
/* 巨字是版面里最大的一层字，字重与字宽都取 Display 的设定。 */
/* 用 :where 压低选择器权重，使用方的字号工具类才能覆盖默认值。 */
:where(.ef-ghost-text) {
  display: block;
  font-family: var(--ef-font-display);
  font-size: clamp(5rem, 10.4vw, 12.5rem);
  font-variation-settings: "wdth" 125;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}

.ef-ghost-text {
  /* 斜纹镂空：文字颜色透明，斜纹只从字形里透出来。 */
  &--hatch {
    color: transparent;
    background-image: repeating-linear-gradient(
      -45deg,
      var(--ghost-ink, var(--ef-ink)) 0 0.75px,
      transparent 0 calc(var(--ef-hatch-size) * 0.7071)
    );
    -webkit-background-clip: text;
    background-clip: text;
    opacity: 0.6;
  }

  /* 描边镂空：只有一圈 1.5px 的浅色线，不填色。 */
  &--outline {
    color: transparent;
    -webkit-text-stroke: 1.5px
      var(--ghost-ink, color-mix(in srgb, var(--ef-ink) 22%, transparent));
  }

  /* 实心：纯墨色，靠容器截断。 */
  &--solid {
    color: var(--ef-ink);
  }

  /* 装饰层在高对比与打印下整个去掉。 */
  @media (forced-colors: active), print {
    display: none;
  }
}
</style>
