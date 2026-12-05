<script lang="ts">
/*
 * PageHeader 的公开类型。
 */
import type { HTMLAttributes, VNodeChild } from "vue";

export type PageHeaderLevel = 1 | 2 | 3;

/** 标题三行的内容类型：字符串、数字或节点（参考里是 ReactNode）。 */
export type PageHeaderContent = VNodeChild;

/*
 * 原生 header 属性单独一层：本地别名，不直接把导入类型写进接口的 extends。
 * 这样编译器只需解析本地名字，运行时只保留接口体里的自有字段。
 * title 由组件自己接管（用作标题内容），从原生属性里去掉。
 * 注意：说明注释里不能出现编译器的忽略指令字样，否则整个接口会被跳过、props 全丢。
 */
type PageHeaderNativeProps = Omit<HTMLAttributes, "title"> & {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};

/*
 * 布尔属性同时接受 HTML 的字符串写法：原生页面只能写 attribute，
 * 空的 attribute 按 HTML 语义视为开启，"false" 才表示关闭。
 * 与 Panel 的 bordered 同一套约定。
 */
export type PageHeaderBoolean = boolean | "" | "true" | "false";

/*
 * 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs 透传。
 * 标题三行都接受节点：参考里它们是 ReactNode，模板用户仍然可以直接写字符串。
 */
export interface PageHeaderOwnProps {
  /** 页面的标题，可以是字符串或节点。也可以用 #title 插槽。 */
  title?: PageHeaderContent;
  /** 标题的层级，默认 1（<h1>）。页头用在抽屉、分栏里时改小。 */
  level?: PageHeaderLevel;
  /** 标题上面的微文字行，如 `// ARCHIVE　共 128 条`。 */
  meta?: PageHeaderContent;
  /** 标题下面的一段说明。 */
  description?: PageHeaderContent;
  /** 最上面的层级路径；纯文本快捷方式，富内容用 #breadcrumb 插槽。 */
  breadcrumb?: PageHeaderContent;
  /** 底下加一条分隔线。 */
  divider?: PageHeaderBoolean;
  /** 吸在滚动容器的顶上，带实底和底下那条线。 */
  sticky?: PageHeaderBoolean;
  /** 挂上时播放一次入场；sticky 时不播。 */
  animate?: PageHeaderBoolean;
}

/** 公开类型：自有 props + 原生 header 属性，方便 TSX / h() 使用。 */
export type PageHeaderProps = PageHeaderOwnProps & PageHeaderNativeProps;
</script>

<script setup lang="ts">
/*
 * 页头：这是哪一页、怎么回去、在这一页能做什么。一页一个。
 *
 * 用法：
 *   <PageHeader
 *     meta="// ARCHIVE　共 128 条"
 *     title="档案"
 *     description="按站点和月份归档的现场记录。"
 *   >
 *     <template #breadcrumb><nav aria-label="面包屑">…</nav></template>
 *     <template #actions><Button variant="action">新建记录</Button></template>
 *   </PageHeader>
 *
 * 槽位：
 *   #breadcrumb  最上面的层级路径（本库不在这里 import 面包屑）；纯文本也可以用 breadcrumb 属性
 *   #meta / #title / #description  对应三行字，插槽优先；属性也可以直接传节点
 *   #back        标题左边的返回，通常放 PageHeaderBack
 *   #actions     右边的行动区
 *   #default     标题下面的一行：页签、统计块
 */
import {
  computed,
  defineComponent,
  type PropType,
} from "vue";

/* 运行时只声明自有字段；原生属性留在 $attrs 里，模板里手动铺到 header 上 */
const props = withDefaults(defineProps<PageHeaderOwnProps>(), {
  level: 1,
  divider: false,
  sticky: false,
  animate: true,
});

/*
 * class / style / id / aria-* 要按“调用方优先”的顺序合并：
 * 参考把 data-sticky 写在 {...props} 之后，同名 attribute 盖不掉它；
 * 这里关掉自动透传，在模板里先铺 $attrs，再写组件自己的固定值。
 */
defineOptions({ inheritAttrs: false });

/*
 * 归一布尔属性：false / "false" 关，true / 空字符串（裸 attribute）/ "true" 开。
 * 默认值由 withDefaults 给，这里只处理运行时形状。
 */
function isOn(value: PageHeaderBoolean | undefined): boolean {
  return value !== false && value !== "false";
}

const isDivider = computed(() => isOn(props.divider));
const isSticky = computed(() => isOn(props.sticky));
const isAnimated = computed(() => isOn(props.animate));

const headingTag = computed(() => `h${props.level}` as const);

/* 入场只动这三行字；面包屑、返回、行动区是能点的，位置在动的东西不好点 */
const reveal = computed(() => isAnimated.value && !isSticky.value);

/*
 * 三拍延迟（0 / 100 / 200ms）写在样式里，用 :has 按微文字行实际有没有内容判断：
 * 空插槽、空字符串都不会推后标题和说明，和参考的 `meta ? 1 : 0` 一致；
 * 原生入口的 light-DOM 命名插槽也同样算得准。
 */
const enterClass = computed(() => ({
  "ef-page-header__enter": reveal.value,
}));

/*
 * 属性值里的节点从这里渲染：直接插值会把 VNode 变成 [object Object]。
 * 内容作为 prop 传进来，响应式依赖仍然挂在父级。
 * 空字符串按“没有内容”处理：让外壳保持 :empty，延迟与隐藏都按实际内容算。
 */
const HeaderContent = defineComponent({
  name: "EfPageHeaderContent",
  props: {
    content: {
      type: null as unknown as PropType<VNodeChild | undefined>,
      default: undefined,
    },
  },
  setup(contentProps) {
    return () =>
      contentProps.content === "" ? null : (contentProps.content ?? null);
  },
});
</script>

<template>
  <header
    v-bind="$attrs"
    :class="[
      'ef-page-header',
      {
        'ef-page-header--divider': isDivider && !isSticky,
        'ef-page-header--sticky': isSticky,
      },
    ]"
    :data-sticky="isSticky ? '' : undefined"
  >
    <slot name="breadcrumb">
      <HeaderContent v-if="breadcrumb !== undefined" :content="breadcrumb" />
    </slot>

    <div class="ef-page-header__content">
      <p :class="['ef-page-header__meta', enterClass]"><slot name="meta"><HeaderContent v-if="meta !== undefined" :content="meta" /></slot></p>

      <div class="ef-page-header__row">
        <!-- 标题这一组至少留 16rem：行动区挤不进来就整块折下去 -->
        <div class="ef-page-header__lead">
          <div class="ef-page-header__back"><slot name="back" /></div>

          <div class="ef-page-header__text">
            <component :is="headingTag" :class="['ef-page-header__title', enterClass]">
              <slot name="title"><HeaderContent v-if="title !== undefined" :content="title" /></slot>
            </component>
            <p :class="['ef-page-header__description', enterClass]"><slot name="description"><HeaderContent v-if="description !== undefined" :content="description" /></slot></p>
          </div>
        </div>

        <div data-actions class="ef-page-header__actions"><slot name="actions" /></div>
      </div>
    </div>

    <slot />
  </header>
</template>

<style scoped lang="scss">
/* --- 外壳：按自身宽度响应，不看视口 -------------------------------- */

/*
 * 根布局放进 @layer components 的 :where()：两层都把权重降到最低。
 * - Tailwind 把工具类放在更靠后的 @layer utilities，使用方写 class="gap-8" /
 *   "hidden" / "top-14" 不用提高特异性就能覆盖；
 * - 没有层叠层的项目里，未分层规则一律排在所有层之上，普通 class 同样能覆盖。
 * 和参考用 className 改 gap / padding / display / top 的用法对齐。
 */
@layer components {
  :where(.ef-page-header) {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    color: var(--ef-ink);
    container-type: inline-size;
  }

  /* 分隔线的内边距可被使用方的 pb-* 覆盖；线本身留在下面未分层的规则里 */
  :where(.ef-page-header--divider:not(.ef-page-header--sticky)) {
    padding-bottom: 1.5rem;
  }

  /* 吸顶时贴住滚动容器；top 默认 0，可以用 class 或 --ef-page-header-top 改 */
  :where(.ef-page-header--sticky) {
    position: sticky;
    top: var(--ef-page-header-top, 0);
    z-index: var(--ef-z-float);
    padding-block: 1rem;
    /* 实底也放在层里：Tailwind 的 bg-* 在更靠后的 utilities 层，能换掉它 */
    background: var(--ef-surface);
  }
}

/*
 * 线色留在未分层、单类特异性（0,1,0）：
 * 产物里未分层的 reset `* { border: 0 solid }` 会压过 @layer 里的同属性，
 * 所以这条不能进层；使用方后加载的单个 class（.border-0）仍能按顺序覆盖。
 * Tailwind 的 utilities 在层里压不过它，用 --ef-page-header-border 换成 0 或别的线。
 */
:global(.ef-page-header--divider),
:global(.ef-page-header--sticky) {
  border-bottom: var(--ef-page-header-border, 1px solid var(--ef-line));
}

/* --- 三行字与标题行 ------------------------------------------------ */

.ef-page-header__content {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-page-header__meta {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  /* 参考 text-xs 的行高 1.25；数字用等宽字形，条数变化时不抖 */
  line-height: 1.25;
  font-feature-settings: "tnum" 1;
  color: var(--ef-ink-secondary);
}

.ef-page-header__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  column-gap: 1.5rem;
  row-gap: 1rem;
}

.ef-page-header__lead {
  display: flex;
  min-width: 0;
  flex: 1 1 16rem;
  align-items: flex-start;
  gap: 1rem;
}

/* 返回和行动区各占与标题第一行同高的一格，所以对的是第一行 */
.ef-page-header__back {
  display: flex;
  height: 2.5rem;
  flex-shrink: 0;
  align-items: center;
}

.ef-page-header__text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-page-header__title {
  min-width: 0;
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 2.5rem;
  overflow-wrap: anywhere;
}

.ef-page-header__description {
  max-width: 65ch;
  font-size: var(--ef-text-sm);
  /* 参考 text-sm 的行高 1.4，多行说明比全局 1.5 紧一点 */
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

.ef-page-header__actions {
  display: flex;
  min-height: 2.5rem;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

/*
 * 槽位没给内容时，容器留在 DOM 里但不占位。
 * 原生自定义元素的初始 light-DOM 插槽不经过 useSlots()，靠这些壳接住；
 * 挂载后再追加的节点需要 web.ts 统一重投槽位，本组件管不到。
 */
.ef-page-header__meta:empty,
.ef-page-header__description:empty,
.ef-page-header__back:empty,
.ef-page-header__actions:empty {
  display: none;
}

/* --- 容器够宽时：标题大一档，返回格与行动区对齐 48px 的第一行 ----- */

@container (min-width: 28rem) {
  .ef-page-header__back {
    height: 3rem;
  }

  .ef-page-header__title {
    font-size: var(--ef-text-3xl);
    line-height: 3rem;
  }

  .ef-page-header__actions {
    min-height: 3rem;
  }
}

/* --- 入场：三行字各自从左 8px 淡入归位 ------------------------------ */

.ef-page-header__enter {
  animation: ef-shift-in var(--ef-duration-base) var(--ef-ease-exit) both;
  --shift-x: calc(var(--ef-motion-shift-lg) * -1);
}

/*
 * 微文字行 → 标题 → 说明，各晚 100ms；没有微文字行时从标题起。
 * 用 :has 看微文字行里实际有没有内容，而不是看插槽函数存不存在：
 * 条件渲染留下的注释节点和空字符串都不推后节奏（参考 `meta ? 1 : 0`）。
 */
.ef-page-header:has(.ef-page-header__meta:not(:empty)) .ef-page-header__title {
  animation-delay: 100ms;
}

.ef-page-header:has(.ef-page-header__meta:not(:empty)) .ef-page-header__description {
  animation-delay: 200ms;
}

.ef-page-header:not(:has(.ef-page-header__meta:not(:empty))) .ef-page-header__description {
  animation-delay: 100ms;
}

/* --- 高对比模式：分隔线是底色画的，换回系统的字色 ------------------ */

@media (forced-colors: active) {
  .ef-page-header--divider:not(.ef-page-header--sticky),
  .ef-page-header--sticky {
    border-bottom-color: CanvasText;
  }
}

/*
 * 原生入口的宿主 <ef-page-header> 默认是 inline：放进 flex/grid 应用壳后，
 * 吸顶的会是宿主而不是内层 <header>，滚动时整块页头滚走。
 * display:contents 让宿主不参与盒模型，内层 <header> 直接成为滚动容器的子项。
 * 根因是 src/web.ts 的统一宿主策略，这里先守住默认前缀（与 Panel / ItemGrid 同做法）；
 * 元素选择器 + :where 特异性为 0，使用方自己的宿主规则仍能覆盖。
 */
:global(:where(ef-page-header)) {
  display: contents;
}
</style>
