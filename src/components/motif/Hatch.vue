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
 * 根元素同时带参考的工具类 hatch / hatch-mid / hatch-fine，外部样式可按它们挂钩。
 */
import { computed, useAttrs } from "vue";

/* aria-hidden 与 data-density 固定由组件写，调用方透传的同名属性不能覆盖。 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** bold 粗而淡、跟随主题；mid 比底色亮一档、给深色控件；fine 细而实、给留空格子。 */
    density?: HatchDensity;
  }>(),
  { density: "bold" },
);

/* 参考的密度映射：bold 只有 hatch，mid / fine 各带一个修饰类。 */
const DENSITY_CLASS: Record<string, string[]> = {
  bold: ["ef-hatch--bold", "hatch"],
  mid: ["ef-hatch--mid", "hatch", "hatch-mid"],
  fine: ["ef-hatch--fine", "hatch", "hatch-fine"],
};

const attrs = useAttrs();

/* aria-hidden 与 data-density 固定由组件写；class / style 单独合并。 */
const rootAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    "aria-hidden": _ariaHidden,
    "data-density": _dataDensity,
    ...rest
  } = attrs;
  return rest;
});

/* 未知密度和参考一致：不加 hatch，不画斜纹；基础 ef-hatch 只保留装饰语义。 */
const classes = computed(() => {
  const densityClasses = DENSITY_CLASS[props.density];
  return [
    "ef-hatch",
    /* 运行时可能收到 "toString" 这类原型键，只认真正的数组。 */
    ...(Array.isArray(densityClasses) ? densityClasses : []),
    attrs.class,
  ];
});
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="classes"
    :style="attrs.style"
    :data-density="density"
    aria-hidden="true"
  />
</template>

<style scoped lang="scss">
/* 斜带本身只画线，不带底色；要底色请使用方给。 */
.ef-hatch {
  /* 纯装饰：不挡点击，也不参与文本选择。 */
  pointer-events: none;
  user-select: none;

  /* 装饰层在高对比与打印下整个去掉；高对比用户不需要斜纹。 */
  @media (forced-colors: active), print {
    display: none;
  }
}

/*
 * 参考文档的 --hatch-size 优先；没有时 revert 回继承的 --ef-hatch-size 令牌，
 * 项目内部按 --ef- 前缀在容器上覆盖仍然有效。
 * :where 不增加优先级，使用方在元素上用普通类覆盖 --ef-hatch-size 也能命中。
 */
:where(.ef-hatch) {
  --ef-hatch-size: var(--hatch-size, revert-layer);
}

/*
 * 全局 .hatch 工具类在场时由它画条纹；这一段是没有引 utilities.css 时的兜底。
 * :where 让使用方的普通类按加载顺序覆盖背景。
 */
:where(.ef-hatch--bold, .ef-hatch--mid, .ef-hatch--fine) {
  background-image: repeating-linear-gradient(
    -45deg,
    var(--hatch-color, color-mix(in srgb, var(--ef-ink) 5%, transparent)) 0
      var(--hatch-width, 1.9px),
    transparent 0 calc(var(--ef-hatch-size, 6px) * 0.7071)
  );
}

/*
 * 颜色与线宽复用全局 .hatch-mid / .hatch-fine；:where 让使用方的同名类
 * 按加载顺序覆盖，而不是被 scoped 选择器锁死。工具类缺失时仍有同样的值。
 */
:where(.ef-hatch--mid) {
  --hatch-color: var(--ef-neutral-700);
  --hatch-width: 1.5px;
}

:where(.ef-hatch--fine) {
  --hatch-color: color-mix(in srgb, var(--ef-ink) 60%, transparent);
  --hatch-width: 0.75px;
}
</style>
