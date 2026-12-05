<script lang="ts">
/*
 * 公开类型：色调 + 原生 strong 的属性面（id、title、aria-*、data-*、事件）。
 * 原生属性只在类型层出现，不进运行时 props，继续经 $attrs 落到根节点。
 * 公开别名 TermProps 由 src/types/props.ts 从 $props 导出，这里不重复导出同名类型。
 */
import type { HTMLAttributes } from "vue";

/** 颜色代表的含义；同一个产品里“颜色 → 含义”的对应必须唯一，并写成一张表。 */
export type TermTone = "accent" | "info" | "success" | "warning" | "danger";

/*
 * 原生属性单独一层：本地别名，不直接把导入类型写进接口的 extends。
 * 这样编译器只需解析本地名字，运行时只保留接口体里的自有字段。
 * 注意：说明注释里不能出现编译器的忽略指令原文，否则整个接口会被当成忽略、props 全丢。
 */
type TermNativeProps = HTMLAttributes & {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};

/*
 * 分两层写：运行时 props 来自接口体里的 tone；原生 strong 属性放在上面那个
 * 本地别名里，靠编译器忽略注释转给类型层。这样 extend 里只有本地名字，
 * 运行时声明稳定保留。src/props-contract.test.ts 会抓 props 丢失。
 */
interface TermProps extends /* @vue-ignore */ TermNativeProps {
  /** 颜色代表的含义，默认 accent：数值与一般的强调。 */
  tone?: TermTone;
}
</script>

<script setup lang="ts">
/*
 * 正文里着色的机制词（技能、属性、数值）。
 *
 * 用法：
 *   <Term>120%</Term>
 *   <Term tone="danger">灼烧</Term>
 *   <Term tone="warning"><template #icon><StatusWarning /></template>燃料 30</Term>
 *   （图标从库入口导入：import { StatusWarning } from "endfield-ui"）
 *
 * 插槽文字要和 <template> 写在同一行：Vue 会把换行与缩进保留成空格，
 * 图标右侧会多出近一个字的空隙，中文标点前也会多一个空格。参考的 JSX 没有这段空白。
 *
 * 着色的同时加粗，不只靠颜色。
 * 用在页面表面上；反转块上这些颜色不够亮，不要用在那里。
 */
withDefaults(defineProps<TermProps>(), { tone: "accent" });
</script>

<template>
  <strong class="ef-term" :data-tone="tone">
    <span class="ef-term__icon" aria-hidden="true"><slot name="icon" /></span>
    <slot />
  </strong>
</template>

<style scoped lang="scss">
/*
 * 字重与颜色都放在 :global(.ef-term)（0,1,0）：
 * - 压得过排版重置里的 strong { font-weight/color }（0,0,1）；
 * - 和使用方单个 class 同分，后加载即覆盖，和参考 cn("font-bold", text-*) 的语义一致。
 * scoped 的 .ef-term 会带 data-v 变成 0,2,0，调用方的 font-normal 永远压不过，所以走 :global。
 * 色调只写 --ef-term-color，由上面这条 0,1,0 的规则消费。
 */
:global(.ef-term) {
  font-weight: 700;
  color: var(--ef-term-color);
}

:global(:where(.ef-term[data-tone="accent"])) { --ef-term-color: var(--ef-accent-ink); }
:global(:where(.ef-term[data-tone="info"])) { --ef-term-color: var(--ef-info); }
:global(:where(.ef-term[data-tone="success"])) { --ef-term-color: var(--ef-success); }
:global(:where(.ef-term[data-tone="warning"])) { --ef-term-color: var(--ef-warning); }
:global(:where(.ef-term[data-tone="danger"])) { --ef-term-color: var(--ef-danger); }

.ef-term__icon {
  display: inline-flex;
  margin-right: 0.2em;
  vertical-align: -0.125em;

  :deep(svg) {
    width: 1em;
    height: 1em;
  }
}

/* 没有图标时不占宽度 */
.ef-term__icon:empty { display: none; }

@media (forced-colors: active) {
  .ef-term[data-tone] { color: CanvasText; }
}
</style>
