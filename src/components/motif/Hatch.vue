<script lang="ts">
/* 公开类型：三档斜纹。 */
export type HatchDensity = "fine" | "mid" | "bold";
</script>

<script setup lang="ts">
/*
 * 一块 45° 斜纹，纯装饰。尺寸、位置、底色都由使用方给。
 * 把它限制在条带和控件上：不要铺满整个页面，也不要压在正文下面。
 *
 * 用法：
 *   <Hatch class="strip" />
 *   <Hatch density="mid" class="strip strip--dark" />
 *   <Hatch density="fine" class="cell" />
 *
 * bold 跟随主题（墨色 5%）；mid 压在深色控件上，两个主题下相同；
 * fine 是墨色 60% 的细线，填未探索区域。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** bold 粗而淡、跟随主题；mid 比底色亮一档、给深色控件；fine 细而实、给留空格子。 */
    density?: HatchDensity;
  }>(),
  { density: "bold" },
);

const classes = computed(() => ["ef-hatch", `ef-hatch--${props.density}`]);
</script>

<template>
  <div :class="classes" :data-density="density" aria-hidden="true" />
</template>

<style scoped lang="scss">
/* 斜带本身只画线，不带底色；要底色请使用方给。 */
.ef-hatch {
  background-image: repeating-linear-gradient(
    -45deg,
    var(--hatch-color, color-mix(in srgb, var(--ef-ink) 5%, transparent)) 0
      var(--hatch-width, 1.9px),
    transparent 0 calc(var(--ef-hatch-size) * 0.7071)
  );
  pointer-events: none;
  user-select: none;

  /* 中档：深色控件上的亮一档斜带。 */
  &--mid {
    --hatch-color: var(--ef-neutral-700);
    --hatch-width: 1.5px;
  }

  /* 细档：细而实的墨线，用来填“留空”。 */
  &--fine {
    --hatch-color: color-mix(in srgb, var(--ef-ink) 60%, transparent);
    --hatch-width: 0.75px;
  }

  /* 装饰层在高对比与打印下整个去掉。 */
  @media (forced-colors: active), print {
    display: none;
  }
}
</style>
