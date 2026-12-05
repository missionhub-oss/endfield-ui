<script lang="ts">
/* 公开类型：尺寸与属性。 */
import type { HTMLAttributes } from "vue";

export type PaginationSize = "md" | "lg";

/** 组件自己的 props；原生 nav 属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type PaginationOwnProps = {
  /** 受控的当前页，从 1 起。 */
  page?: number;
  /** 非受控时的初始页，默认 1。 */
  defaultPage?: number;
  /** 总页数。 */
  pageCount: number;
  /** 页码处换成输入框：输入页码后回车或失焦跳页，Esc 还原。 */
  jump?: boolean;
  /** 条高 48 或 56px。 */
  size?: PaginationSize;
  prevLabel?: string;
  nextLabel?: string;
  /** 跳页输入框的可访问名称。 */
  jumpLabel?: string;
  /** 读屏听到的当前位置，默认“第 1 页，共 12 页”。 */
  pageLabel?: (page: number, pageCount: number) => string;
};

/*
 * 公开类型：连同原生 <nav> 的属性一起接受，id / class / style / aria-* / 事件都有补全。
 * data-* 不在 Vue 的 HTMLAttributes 里，单独补一个模板字符串索引。
 */
export type PaginationProps = PaginationOwnProps &
  Omit<HTMLAttributes, "children" | "onChange"> & {
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 分页条：浅灰斜纹条，两端是方钮，中间是 `01 / 12`。
 *
 * 用法：
 *   <Pagination :page-count="12" v-model:page="page" />
 *   <Pagination :page-count="128" jump v-model:page="page" />
 *   <Pagination :page-count="12" size="lg" default-page="3" />
 *
 * 不列一长串数字按钮；要跳页就打开 jump，在页码处直接输入。
 * 页码至少两位、补零，总页数上百时位数跟着加。
 */
import { computed, ref, useAttrs } from "vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { useControllableState } from "../../composables/useControllableState";
import IconButton from "../action/IconButton.vue";

const props = withDefaults(defineProps<PaginationOwnProps>(), {
  defaultPage: 1,
  jump: false,
  size: "md",
  prevLabel: "上一页",
  nextLabel: "下一页",
  jumpLabel: "跳到第几页",
});

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();
/*
 * 原生自定义元素的 _setAttr 会把 aria-label 驼峰化成 ariaLabel；
 * 两种写法都认，外层宿主属性到不了内层 nav 时至少还能改名。
 */
const label = computed(
  () =>
    ((attrs["aria-label"] ?? attrs.ariaLabel) as string | undefined) ?? "分页",
);

/*
 * class 单独合并到根节点最后；其余原生属性直接透传。
 * 驼峰化的 ariaLabel 要从透传里摘掉，否则会写成非法的 arialabel 属性。
 */
const rootAttrs = computed(() => {
  const {
    class: _class,
    ["aria-label"]: _label,
    ariaLabel: _ceLabel,
    ...rest
  } = attrs;
  return rest;
});

const emit = defineEmits<{
  "update:page": [page: number];
  change: [page: number];
}>();

const total = computed(() => Math.max(1, Math.floor(props.pageCount)));

const [inner, setPage] = useControllableState<number>({
  value: () => props.page,
  defaultValue: props.defaultPage,
  onChange: (next) => {
    emit("update:page", next);
    emit("change", next);
  },
});

/* 传进来的页码可能越界，显示和翻页都先夹回 1..total */
const current = computed(() =>
  Math.min(Math.max(inner.value, 1), total.value),
);

const clamp = (next: number) => Math.min(Math.max(next, 1), total.value);

/*
 * 值没变就不发事件：翻到头时连点按钮不该刷一串相同页码。
 * 比的是未夹取的内部值：99 显示成 04 时提交 4，仍要把内部值归一化并通知父级。
 */
function go(next: number) {
  const target = clamp(next);
  if (target === inner.value) return;
  setPage(target);
}

/* 至少两位，补零；总页数上百时跟着加宽 */
const digits = computed(() => Math.max(2, String(total.value).length));
const pad = (value: number) => String(value).padStart(digits.value, "0");

const pageText = computed(() => {
  /*
   * 原生入口的 page-label 只能写成字符串属性，函数 prop 到不了这里；
   * 直接调用会抛 TypeError 让整条分页消失，所以只认函数，其余回退默认文案。
   * 函数本身仍可用 el.pageLabel = fn 从 JS 设置。
   */
  const format = props.pageLabel;
  return typeof format === "function"
    ? format(current.value, total.value)
    : `第 ${current.value} 页，共 ${total.value} 页`;
});

/* 输入到一半的页码：不为 null 时输入框显示它 */
const draft = ref<string | null>(null);
const displayValue = computed(() => draft.value ?? pad(current.value));

function commitDraft() {
  if (draft.value === null) return;
  const typed = Number.parseInt(draft.value, 10);
  draft.value = null;
  if (Number.isFinite(typed)) go(typed);
}

function handleInput(event: Event) {
  const input = event.target as HTMLInputElement;
  // 只收数字；允许比位数多一位，越界交给 commit 夹回去
  const value = input.value.replace(/\D/g, "").slice(0, digits.value + 1);
  // 清理结果可能和旧 draft 相同，Vue 不会重渲染；手动回写，非法字符不会残留在框里
  if (input.value !== value) input.value = value;
  draft.value = value;
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Enter") {
    event.preventDefault();
    commitDraft();
  } else if (event.key === "Escape") {
    draft.value = null;
  }
}

/* 聚焦时全选，直接输入就能替换当前页码 */
function selectAll(event: FocusEvent) {
  (event.target as HTMLInputElement).select();
}

const classes = computed(() => [
  "ef-pagination",
  "hatch",
  `ef-pagination--${props.size}`,
]);
</script>

<template>
  <nav
    v-bind="rootAttrs"
    :aria-label="label"
    :class="[...classes, attrs.class]"
    :data-size="size"
  >
    <IconButton
      variant="accent"
      :size="size === 'lg' ? 'lg' : 'md'"
      class="ef-pagination__square ef-pagination__prev"
      :aria-label="prevLabel"
      :disabled="current <= 1"
      @click="go(current - 1)"
    >
      <ChevronLeft />
    </IconButton>

    <!-- 很窄的容器里页码小一档，三位数的页码才放得下 -->
    <div class="ef-pagination__page">
      <!-- 看得见的 01 / 12 对读屏隐藏，换成一句完整的话，翻页时播报 -->
      <span class="ef-pagination__status" aria-live="polite">{{ pageText }}</span>

      <template v-if="jump">
        <input
          class="ef-pagination__input"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :aria-label="jumpLabel"
          :value="displayValue"
          :style="{ width: `calc(${digits}ch + 0.75rem)` }"
          @input="handleInput"
          @keydown="handleKeydown"
          @blur="commitDraft"
          @focus="selectAll"
        >
      </template>
      <span v-else class="ef-pagination__current" aria-hidden="true">
        {{ pad(current) }}
      </span>

      <span class="ef-pagination__total" aria-hidden="true">
        {{ `/ ${pad(total)}` }}
      </span>
    </div>

    <IconButton
      variant="accent"
      :size="size === 'lg' ? 'lg' : 'md'"
      class="ef-pagination__square ef-pagination__next"
      :aria-label="nextLabel"
      :disabled="current >= total"
      @click="go(current + 1)"
    >
      <ChevronRight />
    </IconButton>
  </nav>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* :where 把根规则降到零优先级，消费者传 class 才能覆盖条高、底色等 */
:where(.ef-pagination) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  container-type: inline-size;
  padding-inline: 0.25rem;
  background-color: var(--ef-surface-muted);
  color: var(--ef-ink);
  /* 斜纹走全局 .hatch 工具类：--hatch-color / --hatch-width 能被消费者覆盖 */
}

:where(.ef-pagination--md) {
  height: 3rem;
}

:where(.ef-pagination--lg) {
  height: 3.5rem;
}

@media (forced-colors: active) {
  /* 条底和斜纹都不画，看不出是一整条：补一圈线，画在内边距里 */
  .ef-pagination {
    outline: 1px solid ButtonText;
    outline-offset: -1px;
  }
}

/* 方钮比条高小 8px；默认的 surface-sunken 在暗色下像两个洞，换成抬起的纸 */
.ef-pagination__square {
  background: var(--ef-surface-raised);
  box-shadow: var(--ef-shadow-sm);
}

/* 禁用时也保持方片的底，只让箭头变灰 */
.ef-pagination__square.is-disabled {
  background: var(--ef-surface-raised);
  box-shadow: var(--ef-shadow-sm);
}

/*
 * 触摸屏没有真正的悬停，点按后 :hover 会一直粘着，方钮停在信号黄。
 * IconButton 的 accent hover 没有设备门控；这里只把 Pagination 自己的方钮
 * 收回静止态。按下瞬间仍让 :active 的按压色生效，和参考的触屏观感一致。
 */
@media (hover: none) {
  .ef-pagination__square:not(.is-disabled):hover:not(:active) {
    background: var(--ef-surface-raised);
    color: var(--ef-ink-secondary);
  }
}

.ef-pagination__page {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-family: var(--ef-font-display);
  /*
   * Archivo 是可变动字体，页码和输入框都按 125% 宽度轴拉伸；
   * 读主题令牌，消费者换 display 字体或改宽度轴时跟着走。
   */
  font-variation-settings: var(
    --ef-font-display--font-variation-settings,
    "wdth" 125
  );
  font-size: var(--ef-text-base);
  line-height: 1;
  white-space: nowrap;
  @include tabular;
}

/* 容器放得下时放大一档；看的是分页条自己的宽度，不是视口 */
@container (min-width: 18rem) {
  .ef-pagination__page {
    font-size: var(--ef-text-lg);
  }
}

.ef-pagination__status {
  @include sr-only;
}

.ef-pagination__current {
  font-weight: 700;
}

.ef-pagination__total {
  font-weight: 500;
  color: var(--ef-ink-secondary);
}

.ef-pagination__input {
  height: 2rem;
  /* 高对比模式下系统会保留这条底线；不补四周边框，参考也只有一条 2px 下划线 */
  border-bottom: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font-weight: 700;
  text-align: center;
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /*
   * 触摸屏上 :hover 会在点按后粘住，底线一直停在 hover 色；
   * 和参考的 hover: 变体一致，只在真有悬停能力的设备上生效。
   */
  @media (hover: hover) {
    &:hover:not(:focus) {
      border-bottom-color: var(--ef-ink-secondary);
    }
  }

  &:focus {
    border-bottom-color: var(--ef-ink);
  }
}
</style>
