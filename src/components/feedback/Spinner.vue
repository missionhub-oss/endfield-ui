<script lang="ts">
/*
 * 公开类型：两档尺寸命名导出，方便业务侧复用；原生 <span> 属性
 * （id、aria-*、data-*、事件等）也在公开 Props 类型里，运行时经 $attrs 落到根节点。
 *
 * 运行时用的 SpinnerOwnProps 独立写在普通块里，并且不 extends 任何导入类型：
 * defineProps 引用“extends 导入类型”的接口时，@vue/compiler-sfc 会把整份运行时
 * props 丢掉，size / label 永远读到 undefined，默认值也一起失效。
 */
import type { HTMLAttributes } from "vue";

/** 12px 或 16px。 */
export type SpinnerSize = "sm" | "md";

/** 组件自己的 props；运行时只注册这些，原生属性继续走 $attrs。 */
export type SpinnerOwnProps = {
  /** 12px 或 16px。 */
  size?: SpinnerSize;
  /** 读屏文案；传 null（或空串）表示纯装饰。 */
  label?: string | null;
};

/** 公开类型：自有 props + 原生 span 属性 + data-* 钩子。 */
export type SpinnerProps = SpinnerOwnProps &
  Omit<HTMLAttributes, "children"> & {
    /** 主题覆盖和测试常用的原生 data-* 钩子。 */
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 行内加载指示：一个匀速旋转的小方块，颜色继承文字。
 *
 * 用法：
 *   <Spinner />                       读屏会听到“加载中”
 *   <Spinner label="正在同步" />       换一句读屏文案
 *   <Spinner :label="null" />         旁边已有说明文字时，纯装饰；空串同义
 *   <Spinner size="sm" />             12px；默认 16px
 *   <Spinner class="my-spinner" />    纯装饰时可直接用 class / style 改尺寸或方块底色
 *
 * 圆环用 ProgressRing；整块内容加载用 Skeleton。
 */
import { computed, getCurrentInstance, useAttrs } from "vue";
import type { ComponentInternalInstance } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SpinnerOwnProps>(), {
  size: "md",
  label: "加载中",
});

/* 参考只在 label === null 时退回装饰态；空串是这边原有的装饰写法，一起保留 */
const decorative = computed(() => props.label === null || props.label === "");
/*
 * 纯装饰时根元素就是方块本身，使用方的 class / style 能直接改尺寸和底色。
 * 模板顶层不能留注释，否则组件变多根 Fragment，role/class 契约和 attrs 继承都会断；
 * 固定 role / aria-hidden 写在 $attrs 之后（后写者胜），调用方传同名属性也改不掉语义。
 */
const className = computed(() => `ef-spinner ef-spinner--${props.size}`);

/*
 * 原生 <ef-spinner> 是 light DOM：宿主自己就带着 id 和原始 data-*。
 * 根再写一份会撞 id，而 Vue 把宿主属性 camelize 后传下来，
 * data-test 到根上会变成非法的 datatest——这两类整条让给宿主。
 * 只读一次「是不是自定义元素」：宿主在挂载前就由 Vue 写进 instance.ce。
 */
const instance = getCurrentInstance() as
  | (ComponentInternalInstance & { ce?: HTMLElement | null })
  | null;
const inCustomElement = Boolean(instance?.ce);

const attrs = useAttrs();

/* Vue 入口原样透传；原生入口剔掉会和宿主重复的 id 与 camelize 后的 data-* */
const rootAttrs = computed(() => {
  if (!inCustomElement) return attrs;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "id" || /^data[A-Z]/.test(key)) continue;
    clean[key] = value;
  }
  return clean;
});
</script>

<template>
  <span
    v-if="decorative"
    v-bind="rootAttrs"
    :class="[className, 'ef-spinner--bare', 'ef-spinner__box']"
    aria-hidden="true"
  />
  <span v-else v-bind="rootAttrs" :class="className" role="status">
    <span class="ef-spinner__box" aria-hidden="true" />
    <span class="ef-spinner__label">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 内建样式放在 :where 里（零特异性）：参考把 className 合并在内建类之后，
 * 使用方写 size-2 / bg-action 这类自己的类时，能真的盖过默认尺寸和底色。
 */
:where(.ef-spinner) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  vertical-align: middle;
  width: 1rem;
  height: 1rem;
}

:where(.ef-spinner--sm) { width: 0.75rem; height: 0.75rem; }
:where(.ef-spinner--md) { width: 1rem; height: 1rem; }

@mixin spinner-square {
  background: currentColor;
  animation: ef-spin 1s linear infinite;
}

/* 旋转方块：有读屏文字时是外层里的子元素，纯装饰时外层自己带这个类 */
:where(.ef-spinner__box) {
  display: block;
  @include spinner-square;
}

/* 只有作为子元素时才填满外层；装饰态根元素的尺寸由 size 类给 */
:where(.ef-spinner:not(.ef-spinner--bare) .ef-spinner__box) {
  width: 100%;
  height: 100%;
}

/* 装饰态的外层就是方块：参考这里是 inline-block，不是 inline-flex */
:where(.ef-spinner--bare) {
  display: inline-block;
}

/* 高对比模式用正常优先级：使用方另上了底色时，方块也不能被系统换成页面色后消失 */
@media (forced-colors: active) {
  .ef-spinner__box {
    background: CanvasText;
  }
}

/* 减少动态效果：停成 45° 的菱形，形状仍然表示“正在进行” */
@media (prefers-reduced-motion: reduce) {
  .ef-spinner__box {
    rotate: 45deg;
    animation: none;
  }
}

.ef-spinner__label { @include sr-only; }
</style>
