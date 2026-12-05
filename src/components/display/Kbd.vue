<script lang="ts">
/*
 * Kbd 的公开类型。
 *
 * 运行时 props 用单独一层的 KbdOwnProps，且不 extends 任何导入类型：
 * 项目里出现过 defineProps 的类型参数引用“extends 导入类型的接口”时整份运行时
 * props 被 @vue/compiler-sfc 丢掉的情况（size 永远 undefined、默认值失效）。
 * 按 Input.vue 的两层写法隔离，属性面用交叉类型拼。
 *
 * 原生 <kbd> 属性（title、aria-*、data-*、事件等）用 @vue-ignore 标出来：
 * 只进类型，不进运行时 props，继续经 $attrs 落到 <kbd>，与参考的
 * ComponentProps<"kbd"> 等价。src/props-contract.test.ts 守住运行时声明。
 *
 * 不在这里再导出 KbdProps：src/types/props.ts 会从默认导出的 $props 生成同名别名，
 * 两处同名会让 index.ts 的 `export *` 冲突。$props 已包含下面的原生属性面。
 */
import type { HTMLAttributes } from "vue";

/** 20px 或 24px 高。 */
export type KbdSize = "sm" | "md";

/** 组件自己的 props；运行时只注册这些。 */
type KbdOwnProps = {
  /** 20px 或 24px 高。 */
  size?: KbdSize;
};

/** defineProps 的完整类型面：自有 props + 原生 <kbd> 属性 + data-* 钩子。 */
type KbdProps = KbdOwnProps &
  /* @vue-ignore */ Omit<HTMLAttributes, "children"> & {
    /** 测试与埋点常用的原生 data-* 钩子；Vue 的 HTMLAttributes 不含它们。 */
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 键位提示：一颗小键帽，贴在对应的控件旁。
 *
 * 用法：
 *   <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
 *   <Kbd size="md">Enter</Kbd>
 *
 * 只用于真的支持键盘快捷键的地方；触屏界面和普通网页不要伪造键帽。
 */
import { computed } from "vue";

const props = withDefaults(defineProps<KbdProps>(), {
  size: "sm",
});

const classes = computed(() => ["ef-kbd", `ef-kbd--${props.size}`]);
</script>

<template>
  <kbd :class="classes"><slot /></kbd>
</template>

<style scoped lang="scss">
/*
 * 默认样式放在 :where 里（零特异性）：使用方要用 class 改高度、字号或底色时，
 * 自己的类总能盖过来，不用提高选择器权重。
 */
:where(.ef-kbd) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font-family: var(--ef-font-tech);
  font-weight: 500;
  font-feature-settings: "tnum" 1;
  line-height: 1;
  white-space: nowrap;
}

:where(.ef-kbd--sm) { height: 1.25rem; min-width: 1.25rem; padding-inline: 0.25rem; font-size: var(--ef-text-xs); }
:where(.ef-kbd--md) { height: 1.5rem; min-width: 1.5rem; padding-inline: 0.375rem; font-size: var(--ef-text-sm); }

/*
 * 原生入口的宿主 <ef-kbd> 默认是 inline：它会按页面行高撑出 24/32px 的行盒，
 * 把 20/24px 的键帽包在里面，父级 flex 行量到的高度也不再是键帽本身。
 * 让宿主也用 inline-flex 并禁止收缩，宿主盒就与内层键帽同高（Chromium 实测
 * 20/24px，与参考的单层 <kbd> 一致）；title 等只留在宿主上的属性也仍有盒子可挂。
 * 根因在 src/web.ts 的宿主盒策略，这里先守住本组件（与 List / Panel 同样的做法）。
 * 元素选择器 + :where 的特异性为 0，使用方自己的 class 仍然盖得住。
 */
:global(:where(ef-kbd)) {
  display: inline-flex;
  flex-shrink: 0;
}
</style>
