<script lang="ts">
import type { HTMLAttributes, VNodeChild } from "vue";

/* 公开类型：尺寸、条目内容与属性。 */
export type NavigatorSize = "sm" | "md";

/* 组件自己的 props；运行时只声明这些，其余原生 div 属性继续走 attrs 透传。 */
type NavigatorOwnProps = {
  /** 各条目的名称，按顺序；可以是字符串、数字或任意 VNode。 */
  items: VNodeChild[];
  /** 受控的当前条目，从 0 起。 */
  index?: number;
  /** 非受控时的初始条目，默认 0。 */
  defaultIndex?: number;
  /** 首尾相接：到最后一项再往后回到第一项。默认到头时按钮禁用。 */
  loop?: boolean;
  /** 40 或 56px 高。 */
  size?: NavigatorSize;
  prevLabel?: string;
  nextLabel?: string;
  /** 读屏听到的当前位置，默认“第 1 项，共 4 项”。 */
  positionLabel?: (position: number, count: number) => string;
};

/*
 * 公开类型：连同原生 <div> 的属性一起接受，aria-label / title / data-* / class / style 都有补全。
 * change 由组件自己发出，从原生属性里去掉，避免和 onChange 混淆。
 */
export interface NavigatorProps
  extends NavigatorOwnProps,
    /* @vue-ignore */ Omit<HTMLAttributes, "onChange"> {}
</script>

<script setup lang="ts">
/*
 * 胶囊导航器：在少量条目间前后切换，并显示当前条目的名称。
 *
 * 用法：
 *   <Navigator aria-label="勘探区" :items="['谷地', '荒原']" />
 *   <Navigator aria-label="勘探区" :items="zones" v-model:index="index" loop />
 *
 * 用 aria-label 说明翻的是什么。两端是白色圆钮，中间是黄色计数 + 条目名；
 * 所有名称叠在同一格里，按最宽的那个定宽，翻动时按钮不跑位。
 */
import { computed, defineComponent, type PropType } from "vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { useControllableState } from "../../composables/useControllableState";
import IconButton from "../action/IconButton.vue";

const props = withDefaults(defineProps<NavigatorProps>(), {
  defaultIndex: 0,
  loop: false,
  size: "md",
  prevLabel: "上一项",
  nextLabel: "下一项",
});

const emit = defineEmits<{
  "update:index": [index: number];
  change: [index: number];
}>();

/* 名称既可能是字符串也可能是 VNode；交给一层渲染组件，避免插值把节点转成字符串 */
const ItemContent = defineComponent({
  name: "EfNavigatorItemContent",
  props: {
    item: {
      type: null as unknown as PropType<VNodeChild>,
      required: true,
    },
  },
  setup(itemProps) {
    return () => itemProps.item;
  },
});

const count = computed(() => props.items.length);

const [inner, setIndex] = useControllableState<number>({
  value: () => props.index,
  defaultValue: props.defaultIndex,
  onChange: (next) => {
    emit("update:index", next);
    emit("change", next);
  },
});

/* 传进来的位置可能越界，先夹回 0..count-1；空列表时停在 0 */
const current = computed(() =>
  Math.min(Math.max(inner.value, 0), Math.max(count.value - 1, 0)),
);

const single = computed(() => count.value <= 1);

function go(next: number) {
  if (count.value === 0) return;
  const target = props.loop
    ? (next + count.value) % count.value
    : Math.min(Math.max(next, 0), count.value - 1);
  if (target === current.value) return;
  setIndex(target);
}

const positionText = computed(() => {
  const label = props.positionLabel;
  return label
    ? label(current.value + 1, count.value)
    : `第 ${current.value + 1} 项，共 ${count.value} 项`;
});

const classes = computed(() => [
  "ef-navigator",
  `ef-navigator--${props.size}`,
]);
</script>

<template>
  <div
    role="group"
    :class="classes"
    :data-size="size"
  >
    <IconButton
      variant="floating"
      :size="size === 'sm' ? 'sm' : 'md'"
      class="ef-navigator__prev"
      :aria-label="prevLabel"
      :disabled="single || (!loop && current === 0)"
      @click="go(current - 1)"
    >
      <ChevronLeft />
      <span class="ef-navigator__sr">{{ prevLabel }}</span>
    </IconButton>

    <div class="ef-navigator__stage" aria-live="polite" aria-atomic="true">
      <span class="ef-navigator__count">
        <span aria-hidden="true">{{ count === 0 ? 0 : current + 1 }}/{{ count }}</span>
        <span class="ef-navigator__position">{{ positionText }}</span>
      </span>

      <!-- 所有名称叠在同一格里，按最宽的定宽：翻动时两端的按钮不跑位 -->
      <span class="ef-navigator__names">
        <span
          v-for="(item, position) in items"
          :key="position"
          class="ef-navigator__name"
          :data-current="position === current ? '' : undefined"
          :class="{ 'is-hidden': position !== current }"
        >
          <ItemContent :item="item" />
        </span>
      </span>
    </div>

    <IconButton
      variant="floating"
      :size="size === 'sm' ? 'sm' : 'md'"
      class="ef-navigator__next"
      :aria-label="nextLabel"
      :disabled="single || (!loop && current === count - 1)"
      @click="go(current + 1)"
    >
      <ChevronRight />
      <span class="ef-navigator__sr">{{ nextLabel }}</span>
    </IconButton>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 根节点和尺寸规则用 :where() 归零特异性：使用方的 .flex / .h-10 / .text-lg
   才能像参考的 tailwind-merge 一样覆盖内建布局与尺寸 */
:where(.ef-navigator) {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  border-radius: 9999px;
  background: var(--ef-surface-muted);
  color: var(--ef-ink);
}

/* 行高跟参考的 text-sm / text-base 走，不继承 reset 的 1.5 */
:where(.ef-navigator--sm) {
  height: 2.5rem;
  gap: 0.25rem;
  padding: 0.25rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
}

:where(.ef-navigator--md) {
  height: 3.5rem;
  gap: 0.5rem;
  padding: 0.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
}

.ef-navigator__stage {
  display: flex;
  flex: 1;
  align-items: baseline;
  justify-content: center;
  gap: 0.5rem;
  min-width: 0;
  padding-inline: 0.5rem;
}

.ef-navigator__count {
  flex-shrink: 0;
  color: var(--ef-accent-ink);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  font-weight: 700;
  @include tabular;
}

.ef-navigator__position {
  @include sr-only;
}

/* 按钮名称放在内容里，IconButton 的图标本身对读屏隐藏 */
.ef-navigator__sr {
  @include sr-only;
}

.ef-navigator__names {
  display: grid;
  min-width: 0;
}

.ef-navigator__name {
  grid-area: 1 / 1;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-navigator__name.is-hidden {
  visibility: hidden;
}

/* 高对比模式下胶囊底和圆钮底都被系统换掉，补一条外线把整组圈起来 */
@media (forced-colors: active) {
  .ef-navigator {
    outline: 1px solid CanvasText;
    outline-offset: -1px;
  }
}
</style>
