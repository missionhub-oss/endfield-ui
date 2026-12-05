<script lang="ts">
/*
 * PanelRow 的属性面：自有字段和原生 div 属性拆成两层。
 *
 * 运行时只注册 PanelRowOwnProps；id、role、aria-*、data-*、style、事件继续经
 * $attrs 落到根节点。接口体里不能直接放自有字段再 extends 导入类型：
 * compiler-sfc 会把整份运行时 props 丢掉，label 永远读到 undefined。
 * 所以自有字段单独一层，公开接口的接口体只留 data-* 索引签名。
 * 公开类型 PanelRowProps 由 src/types/props.ts 从组件的 $props 生成。
 */
import type { HTMLAttributes } from "vue";

/** 组件自己的 props；运行时只声明这一层。 */
interface PanelRowOwnProps {
  /** 属性名；#label 插槽优先。 */
  label?: string;
}

/* 根节点是普通 div；children 由默认插槽承担，公开类型不重复声明 */
interface PanelRowProps
  extends PanelRowOwnProps,
    /* @vue-ignore */ Omit<HTMLAttributes, "children"> {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 一条属性行：左边属性名，右边属性值。
 *
 * 用法：
 *   <PanelRow label="生命值">5,495</PanelRow>
 *   <PanelRow>
 *     <template #label><span>攻击力</span></template>
 *     312
 *   </PanelRow>
 *
 * 输出 <div><dt>属性名</dt><dd>属性值</dd></div>；PanelRows 提供外层的 <dl>。
 * 标签优先用 #label 插槽，其次用 label 属性。
 * class / style / 原生属性直接落到这个 div 上。
 */
withDefaults(defineProps<PanelRowProps>(), { label: "" });
</script>

<template>
  <div class="ef-panel-row">
    <dt class="ef-panel-row__label">
      <slot name="label">{{ label }}</slot>
    </dt>
    <dd class="ef-panel-row__value">
      <slot />
    </dd>
  </div>
</template>

<style scoped lang="scss">
/*
 * 布局与间距放进 :where，特异性为 0：使用方给 PanelRow 一个普通 class
 * 就能像参考的 tailwind-merge 一样直接换掉 gap 和纵向内边距，
 * 不受样式表加载顺序影响。默认值仍是参考的 16px / 10px。
 */
:where(.ef-panel-row) {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.625rem;
}

/*
 * 分隔线是这一行唯一的分层手段，不能放进 :where：构建产物里 reset 的
 * `* { border: 0 solid }` 晚于组件样式，0 特异性的边框会被清掉。
 * 保留单类 (0,1,0)：压得过 reset，也和使用方单个 class 同档；
 * 想与加载顺序无关地去掉整组分隔线，用 --ef-panel-row-border: 0。
 */
:global(.ef-panel-row) {
  border-bottom: var(--ef-panel-row-border, 1px solid var(--ef-line));
}

/* 最后一条不再画线：面板的底边已经结束这一组 */
:global(.ef-panel-row:last-child) {
  border-bottom: 0;
}

/*
 * 原生入口的每一行都被 <ef-panel-row> 宿主包着，宿主内的根 div 永远是自己
 * 的 :last-child，上面的末行规则会把每一行都判成末行。这里按宿主在容器里的
 * 实际位置补回行间分隔线；只认 ef-panel-row 宿主，Vue 入口不会命中。
 * 特异性 (0,2,1) 压过上面的 (0,2,0)；宿主前缀可配置，通用的宿主策略
 * 仍归 src/web.ts 的原生入口专项。
 */
:global(ef-panel-row:not(:last-child) > .ef-panel-row) {
  border-bottom: var(--ef-panel-row-border, 1px solid var(--ef-line));
}

/* 属性名：次一档的墨色，行高按参考 text-sm 的 1.4，避免全局 1.5 撑松行盒 */
:where(.ef-panel-row__label) {
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

/* 属性值：右对齐、tech 字体、等宽数字，和参考的 font-tech + bold 一致 */
:where(.ef-panel-row__value) {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--ef-ink);
}

/*
 * 不经过 web-host 宿主样式、直接 defineCustomElement 时，<ef-panel-row>
 * 默认是 inline，根 div 会被塞进行盒。这里用 0 特异性的元素选择器兜底：
 * web-host 的 `ef-panel-row { display: block }` 和任何消费方规则都压得过它。
 */
:global(:where(ef-panel-row)) {
  display: block;
}
</style>
