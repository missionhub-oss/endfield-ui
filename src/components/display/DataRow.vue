<script lang="ts">
import type { HTMLAttributes, PropType, VNodeChild } from "vue";

export type DataRowTone = "neutral" | "info" | "accent" | "danger";

/*
 * 组件自己的 props。内容位收 VNodeChild，TSX / h() 里可以直接给节点，和参考
 * 的 ReactNode 同宽；模板用户照旧写字符串。
 *
 * 用法：<DataRow name="钢材" value="+128" tone="info" reference="+140" />，
 * 放在 DataRowList 里；完整示例见 <script setup> 顶部的注释。
 */
type DataRowOwnProps = {
  /** 这一行的名称；#name 优先。 */
  name?: VNodeChild;
  /** 左缘的类目色条：一个 CSS 颜色值，通常传令牌变量。 */
  categoryColor?: string;
  /** 收藏。只给它是静态标记；要按钮看 onFavoriteChange / favoriteInteractive。 */
  favorite?: boolean;
  /** 收藏切换的回调；也可以监听 favorite-change 事件。 */
  onFavoriteChange?: (favorite: boolean) => void;
  /**
   * 收藏是否可点。Vue 里默认由 onFavoriteChange 决定；原生元素无法反查
   * addEventListener，所以要用这个属性明确开启按钮。原生无值属性是空字符串，
   * 显式写 "false" 才是关闭（和 Panel 的布尔属性同一约定）。
   */
  favoriteInteractive?: boolean | "" | "true" | "false";
  /** 收藏按钮的可访问名称，默认“收藏”。 */
  favoriteLabel?: string;
  /** 走势：一串数值，画成行内的小型面积图。 */
  series?: readonly number[];
  /** 当前值。正负号连同数值一起传：颜色之外还要有符号。 */
  value?: VNodeChild;
  /** 当前值的含义：info 产出、accent 消耗、danger 异常、neutral 不表态。 */
  tone?: DataRowTone;
  /** 参考值（理论值、上限）。 */
  reference?: VNodeChild;
};

/*
 * 原生 div 属性面只参与类型，不进运行时 props：@vue-ignore 让它们继续经
 * $attrs 落到行根，公开的 DataRowProps（$props）因此也带上 id / aria-* /
 * data-* / 事件。
 */
type DataRowNativeProps = Omit<HTMLAttributes, keyof DataRowOwnProps> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

/*
 * 按 Input.vue 的两层写法：自有字段单独成对象，原生面被 @vue-ignore 跳过。
 * 不要写成 interface extends 导入类型再补自有字段，编译器会丢掉整份运行时 props。
 */
type DataRowDefineProps = DataRowOwnProps & /* @vue-ignore */ DataRowNativeProps;
</script>

<script setup lang="ts">
/*
 * 数据行带里的一行：名称、走势、当前值、参考值。
 *
 * 用法：
 *   <DataRow name="钢材" :series="[42, 58, 51, 77]" value="+128"
 *     tone="info" reference="+140" category-color="var(--ef-special)" />
 *   <DataRow name="滤芯" value="−212" tone="danger"
 *     :favorite="on" @favorite-change="toggle" />
 *
 * 每一行是一个局部暗色主题；收藏在 Vue 里传 onFavoriteChange 才是按钮（favorite
 * 决定按下状态），只传 favorite 是静态标记。
 *
 * 原生自定义元素看不到宿主上的 addEventListener 监听器，所以不能靠“有没有监听”
 * 判断交互：只给 favorite 属性就是静态标记；要按钮就加 favorite-interactive，
 * 点击派发 favorite-change 的 CustomEvent，detail 是 [favorite]；也可以设置
 * 元素的 onFavoriteChange 属性，组件会直接调用它。
 */
import { computed, defineComponent, getCurrentInstance, inject } from "vue";
import Sparkline from "./Sparkline.vue";
import {
  dataRowLayoutKey,
  type DataRowLayout,
} from "./DataRowList.vue";

const props = withDefaults(defineProps<DataRowDefineProps>(), {
  /* 显式 undefined：没传 favorite 时连静态收藏标记都不画 */
  favorite: undefined,
  /* 三态：undefined 走 onFavoriteChange 判断，true/false 由使用方定死 */
  favoriteInteractive: undefined,
  favoriteLabel: "收藏",
  tone: "neutral",
});

/*
 * name / value / reference 收 VNodeChild，模板里不能直接插值节点：
 * 用一层只负责渲染的组件，把节点原样画出来（和 Field 的 FieldContent 同一做法）。
 */
const RowContent = defineComponent({
  name: "DataRowContent",
  props: {
    node: {
      type: null as unknown as PropType<VNodeChild>,
      required: false,
    },
  },
  setup(contentProps) {
    return () => contentProps.node;
  },
});

const emit = defineEmits<{
  /** 收藏切换了；原生自定义元素里对应 favorite-change 的 CustomEvent。 */
  "favorite-change": [favorite: boolean];
}>();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const instance = getCurrentInstance() as unknown as {
  isCE?: boolean;
} | null;
const layout = inject(
  dataRowLayoutKey,
  computed<DataRowLayout>(() => ({ trend: false, reference: false })),
);

const hasFavorite = computed(
  () =>
    props.favorite !== undefined ||
    props.onFavoriteChange !== undefined ||
    props.favoriteInteractive !== undefined,
);
/*
 * 按钮开关用显式三态：favoriteInteractive 优先，其次看 onFavoriteChange。
 * 原生元素额外给 favorite-interactive 才可点，只给 favorite 仍是静态圆点，
 * 避免出现“看起来能点、其实没监听器”的死按钮。原生布尔属性和 HTML 一样，
 * 写 "false" 仍是字符串，这里按面板的约定当作关闭。
 */
const favoriteIsButton = computed(() => {
  if (props.favoriteInteractive !== undefined) {
    const flag = props.favoriteInteractive;
    /* 无值属性是空字符串，和 true / "true" 一样算开启；false / "false" 关闭 */
    return flag === "" || flag === true || flag === "true";
  }
  return props.onFavoriteChange !== undefined;
});
const categoryStyle = computed<Record<string, string> | undefined>(() =>
  props.categoryColor ? { "--data-row-category": props.categoryColor } : undefined,
);

/*
 * tone 色放在数值单元格上（参考把 text-info 等写在单元格），根上的
 * data-tone 只留作外部钩子：消费方手改 data-tone 不会连带改数值颜色，
 * 走势仍按 tone prop，两处不会走岔。
 */
const TONE_CLASS: Record<DataRowTone, string> = {
  neutral: "is-neutral",
  info: "is-info",
  accent: "is-accent",
  danger: "is-danger",
};
const valueToneClass = computed(() => TONE_CLASS[props.tone]);

/* 走势交给 Sparkline：它自己负责进入视口时的擦入和色调 */
const trendSeries = computed<readonly number[]>(() => props.series ?? []);
const hasTrend = computed(() => trendSeries.value.length > 1);

function toggleFavorite() {
  const next = !(props.favorite ?? false);
  emit("favorite-change", next);
  /* 原生自定义元素把 emit 换成了派发 CustomEvent，属性回调不会被 Vue 自己调 */
  if (instance?.isCE) props.onFavoriteChange?.(next);
}
</script>

<template>
  <div
    class="ef-data-row"
    role="row"
    data-theme="dark"
    :data-tone="tone"
    :data-favorite="favorite ? '' : undefined"
    :style="categoryStyle"
  >
    <span
      v-if="categoryColor"
      class="ef-data-row__category"
      data-category=""
      aria-hidden="true"
    />

    <div class="ef-data-row__name" role="rowheader">
      <button
        v-if="favoriteIsButton"
        type="button"
        class="ef-data-row__favorite"
        :aria-label="favoriteLabel"
        :aria-pressed="favorite ?? false"
        @click="toggleFavorite"
      >
        <span
          class="ef-data-row__dot"
          :class="favorite ? 'is-on' : 'is-off'"
        />
      </button>
      <span
        v-else-if="hasFavorite"
        class="ef-data-row__dot"
        :class="favorite ? 'is-on' : 'is-off'"
        aria-hidden="true"
      />
      <span class="ef-data-row__name-text">
        <slot name="name"><RowContent :node="name" /></slot>
        <span v-if="favorite && !favoriteIsButton" class="ef-data-row__spoken">
          （已收藏）
        </span>
      </span>
    </div>

    <div v-if="layout.trend" class="ef-data-row__trend" role="cell">
      <Sparkline
        v-if="hasTrend"
        class="ef-data-row__spark"
        :data="trendSeries"
        :tone="tone === 'danger' ? 'danger' : 'info'"
      />
    </div>

    <div
      class="ef-data-row__value"
      :class="valueToneClass"
      role="cell"
    >
      <slot name="value"><RowContent :node="value" /></slot>
    </div>

    <div v-if="layout.reference" class="ef-data-row__reference" role="cell">
      <slot name="reference"><RowContent :node="reference" /></slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 原生自定义元素直连时（没装 web-host 的宿主样式），宿主默认是 inline，
 * 会把行挤出表格网格。宿主是结构件，应不生成盒子：display: contents 让内层
 * 行根直接成为表格的网格项。这条是 0 特异性兜底；web-host 注入的
 * `ef-data-row { display: contents }`（0,0,1）永远压过它，使用方也能覆盖。
 */
:global(:where(ef-data-row)) {
  display: contents;
}

.ef-data-row {
  position: relative;
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  column-gap: 1rem;
}

/*
 * 行高不写：参考的行没有自己的 line-height，跟随页面默认（reset 的 1.5）。
 * 画布也不再固定行高，多行 #name / #value 插槽才能按父级行高排版。
 *
 * 背景、内边距、最小高和文字色放 :where（零特异性）：使用方的 p-* / bg-* /
 * text-* 单类直接生效，和参考的 cn / tailwind-merge 语义一致。
 * 边线单独留 :global 的单类（0,1,0）：:where 是 0 特异性，会被 reset 的
 * `* { border: 0 solid }` 按加载顺序抹掉；单类与使用方 class 同档，后加载者胜。
 */
:where(.ef-data-row) {
  min-height: 2.75rem;
  padding-left: 1rem;
  padding-right: 0.75rem;
  background: var(--ef-surface);
  color: var(--ef-ink);
}

:global(.ef-data-row) {
  border: var(--ef-data-row-border, 1px solid var(--ef-line));
}

.ef-data-row__category {
  position: absolute;
  inset-block: 0;
  left: 0;
  width: 0.25rem;
  background: var(--data-row-category);
}

.ef-data-row__name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.625rem;
}

.ef-data-row__name-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-data-row__favorite {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 9999px;
  @include focus-ring;

  /* 圆只有 16px，点击区用伪元素向外补到 36px */
  &::after {
    content: "";
    position: absolute;
    inset: -0.625rem;
  }
}

.ef-data-row__dot {
  display: block;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  border-radius: 9999px;
}

/* 未收藏是一个空心的圆环：形状也不同，不只靠颜色 */
.ef-data-row__dot.is-off { border: 2px solid var(--ef-ink-tertiary); }
.ef-data-row__dot.is-on { background: var(--ef-action); }

.ef-data-row__trend {
  display: none;
  height: 2rem;
}

.ef-data-row__spark {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* 参考的擦入是 ease-out；Sparkline 默认 ease，这里只把行内这一处曲线校准 */
.ef-data-row__trend :deep(.ef-sparkline--playing) {
  animation-timing-function: var(--ef-ease-exit);
}

.ef-data-row__value,
.ef-data-row__reference {
  text-align: right;
  font-family: var(--ef-font-tech);
  white-space: nowrap;
  @include tabular;
}

/*
 * 零特异性：使用方的 text-* 单类能直接覆盖数值/参考值颜色，
 * 和参考里可被 className 替换的 text-ink / text-ink-secondary 等价。
 * 通过变量取值，tone 只改变量、不抢 color 的特异性。
 */
:where(.ef-data-row__value) {
  font-weight: 700;
  color: var(--ef-data-row-value-ink, var(--ef-ink));
}

:where(.ef-data-row__reference) {
  color: var(--ef-data-row-reference-ink, var(--ef-ink-secondary));
}

/* 数值的含义按 tone 上色；色只看 tone prop，根上的 data-tone 只是外部钩子 */
:where(.ef-data-row__value.is-info) { --ef-data-row-value-ink: var(--ef-info); }
:where(.ef-data-row__value.is-accent) { --ef-data-row-value-ink: var(--ef-accent-ink); }
:where(.ef-data-row__value.is-danger) { --ef-data-row-value-ink: var(--ef-danger); }

.ef-data-row__reference { display: none; }

@container (min-width: 24rem) {
  .ef-data-row__reference { display: block; }
}

@container (min-width: 32rem) {
  .ef-data-row__trend { display: block; }
}

.ef-data-row__spoken { @include sr-only; }

@media (forced-colors: active) {
  /* 实心圆在高对比模式下底色会被系统换掉，改用系统的“选中”色 */
  .ef-data-row__dot.is-on { background: Highlight; }

  /* 数值的 tone 色在高对比模式下统一交给系统文字色 */
  .ef-data-row__value.is-info,
  .ef-data-row__value.is-accent,
  .ef-data-row__value.is-danger { color: CanvasText; }
}
</style>
