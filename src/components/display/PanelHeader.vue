<script lang="ts">
/*
 * PanelHeader 的属性面：自有字段和原生 div 属性拆成两层。
 *
 * 运行时只注册 PanelHeaderOwnProps；id、role、aria-*、data-*、style、事件继续经
 * $attrs 落到根节点。接口体里不能直接放自有字段再 extends 导入类型：
 * compiler-sfc 会把整份运行时 props 丢掉，variant / level 永远读到 undefined。
 * 所以自有字段单独一层，公开接口的接口体只留 data-* 索引签名。
 * 公开类型 PanelHeaderProps 由 src/types/props.ts 从组件的 $props 生成。
 */
import type { HTMLAttributes, VNodeChild } from "vue";

/** band 反转标题带（默认）；line 只有一条细线，更轻。同一个界面选一种。 */
export type PanelHeaderVariant = "band" | "line";
/** 标题层级；按它在页面里的位置给，不要为了字号跳级。 */
export type PanelHeaderLevel = 2 | 3 | 4 | 5 | 6;

/** 组件自己的 props；运行时只声明这一层。 */
interface PanelHeaderOwnProps {
  variant?: PanelHeaderVariant;
  /** 标题右侧的计数或一个小操作；文本、数字或任意节点；#extra 插槽优先。 */
  extra?: VNodeChild;
  /** 标题层级，默认 3。 */
  level?: PanelHeaderLevel;
}

/* 根节点是普通 div；children 走默认插槽，title 对标题组件没有意义，一并去掉 */
interface PanelHeaderProps
  extends PanelHeaderOwnProps,
    /* @vue-ignore */ Omit<HTMLAttributes, "children" | "title"> {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 面板标题。
 *
 * 用法：
 *   <PanelHeader>测绘进度</PanelHeader>
 *   <PanelHeader variant="line">勘探说明</PanelHeader>
 *   <PanelHeader :level="2" extra="04">测绘进度</PanelHeader>
 *   <PanelHeader :extra="h(Tag, { size: 'sm' }, () => '草稿')">测绘进度</PanelHeader>
 *   <PanelHeader>
 *     测绘进度
 *     <template #extra><span class="mono">04</span></template>
 *   </PanelHeader>
 *
 * band 会把整条切成 data-theme="inverse" 的局部主题：里面的文字、按钮、
 * 焦点环都按这条带子的底色取值，使用方不用另做反色处理。
 */
import { computed } from "vue";
import { useSlotTextFallback } from "../../composables/useSlotTextFallback";

const props = withDefaults(defineProps<PanelHeaderProps>(), {
  variant: "band",
  level: 3,
});

/* 标题带和页面相反：只有 band 需要整条反转，line 留在页面主题里 */
const isBand = computed(() => props.variant === "band");
const heading = computed(() => `h${props.level}`);

/*
 * 原生入口的标题回退：<ef-panel-header title="x"></ef-panel-header> 没有
 * 默认插槽内容时，用 title 属性当标题文字（Vue 入口插槽优先，不受影响）。
 */
const titleFallback = useSlotTextFallback();

/* 没有插槽时才用 extra；空字符串和 false 不占位 */
const hasExtra = computed(
  () =>
    props.extra !== undefined &&
    props.extra !== null &&
    props.extra !== "" &&
    props.extra !== false,
);

/* extra 允许直接传节点；用函数组件原样渲染，避免对象被插值成文本 */
const ExtraContent = () => props.extra;
</script>

<template>
  <div
    :class="['ef-panel-header', `ef-panel-header--${variant}`]"
    :data-theme="isBand ? 'inverse' : undefined"
    :data-variant="variant"
  >
    <!-- 亮色页面上是黄条压墨底，暗色页面上是深黄条压近白底 -->
    <span
      v-if="isBand"
      class="ef-panel-header__tick"
      aria-hidden="true"
    />

    <component :is="heading" class="ef-panel-header__title">
      <slot>
        <!-- 原生属性回退：插槽空时用 title 文字；Vue 入口插槽优先，不走到这 -->
        <template v-if="titleFallback">{{ titleFallback }}</template>
      </slot>
    </component>

    <div class="ef-panel-header__extra">
      <slot name="extra">
        <ExtraContent v-if="hasExtra" />
      </slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
/*
 * 排版与内边距放进 :where，特异性为 0：使用方给 PanelHeader 一个普通 class
 * 就能像参考的 tailwind-merge 一样直接换掉 padding、gap 和高度，
 * 不受样式表加载顺序影响。默认值仍是参考的 16px / 12px / 14px。
 */
:where(.ef-panel-header) {
  line-height: 1.4;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-inline: 1rem;
  font-size: var(--ef-text-sm);
  font-weight: 500;
  color: var(--ef-ink);
}

/* 标题带：2rem 高，底和页面相反。变量给需要与加载顺序无关的覆盖入口 */
:where(.ef-panel-header--band) {
  min-height: 2rem;
  background: var(--ef-panel-header-bg, var(--ef-surface));
}

/* 细线标题：比 band 松一档 */
:where(.ef-panel-header--line) {
  min-height: 2.5rem;
}

/*
 * 下边线不能放进 :where：构建产物里 reset 的 `* { border: 0 solid }` 晚于
 * 组件样式，0 特异性会被清掉。保留单类 (0,1,0)：压得过 reset，也和消费方
 * 单个 class 同档，后加载即可覆盖；需要与顺序无关时用 --ef-panel-header-border。
 */
:global(.ef-panel-header--line) {
  border-bottom: var(--ef-panel-header-border, 1px solid var(--ef-line));
}

/* 左端的短竖条；在反转主题里自动取强调色 */
:where(.ef-panel-header__tick) {
  position: absolute;
  top: 50%;
  left: 0;
  width: 0.25rem;
  height: 1rem;
  background: var(--ef-accent-ink);
  translate: 0 -50%;
}

/* 标题：继承根的字号字重，单行省略；min-width:0 让它在 flex 里能被压窄 */
:where(.ef-panel-header__title) {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 计数、标签、小操作：不参与标题文字，也不收缩 */
:where(.ef-panel-header__extra) {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
}

/* 空槽不占位；同样 0 特异性，靠后出现压过上面的 display: flex */
:where(.ef-panel-header__extra:empty) {
  display: none;
}

/* 反色标题带靠底色分层；高对比模式下补一条线和一个可见的竖条 */
@media (forced-colors: active) {
  :global(.ef-panel-header--band) {
    border-bottom: 1px solid ButtonText;
  }

  :global(.ef-panel-header__tick) {
    background: ButtonText;
  }
}

/*
 * 不经过 web-host 宿主样式、直接 defineCustomElement 时，<ef-panel-header>
 * 默认是 inline，整条会被塞进行盒。这里用 0 特异性的元素选择器兜底：
 * web-host 的 `ef-panel-header { display: block }` 和任何消费方规则都压得过它。
 */
:global(:where(ef-panel-header)) {
  display: block;
}
</style>
