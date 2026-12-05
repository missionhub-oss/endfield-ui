<script lang="ts">
import type { ButtonHTMLAttributes } from "vue";

/** 28 / 32px 高。 */
export type FilterChipSize = "sm" | "md";

/*
 * 原生 HTML 的布尔属性只能表达“有/无”：disabled="false" 仍然是字符串真值。
 * 组件自己接受这几种写法并归一，Vue 与自定义元素两条入口不必依赖属性转换层。
 */
export type FilterChipBooleanish = boolean | "" | "true" | "false";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
export type FilterChipOwnProps = {
  /** 受控的选中状态。 */
  selected?: FilterChipBooleanish;
  /** 非受控时的初始状态。 */
  defaultSelected?: FilterChipBooleanish;
  size?: FilterChipSize;
  disabled?: FilterChipBooleanish;
  type?: "button" | "submit" | "reset";
};

/*
 * 公开类型：连同原生 <button> 的属性一起接受，form / name / value / aria-* 都有补全。
 * aria-pressed 由组件根据 selected 输出，disabled 由组件归一字符串写法，
 * 两者都从原生属性里去掉，避免和自有声明交叉成更窄的类型。
 * onSelectedChange 与参考同名：TSX / h() 里写回调不必再拼 kebab-case。
 */
export type FilterChipProps = FilterChipOwnProps &
  Omit<ButtonHTMLAttributes, "aria-pressed" | "disabled"> & {
    /** 选中状态变化，与 update:selected 一起发出。 */
    onSelectedChange?: (selected: boolean) => void;
  };

/*
 * defineProps 的类型：自有字段放在 FilterChipOwnProps 里，原生属性用 Vue 的
 * 忽略注释排除在运行时声明之外。不能把自有字段直接写进 extends 导入类型的
 * 接口体——@vue/compiler-sfc 会整段丢掉运行时 props。
 * 组件的 $props 因此同时带 form / name / value / aria-* 与 emit 回调。
 */
interface FilterChipRuntimeProps
  extends FilterChipOwnProps,
    /* @vue-ignore */ Omit<
      ButtonHTMLAttributes,
      "aria-pressed" | "disabled" | "type"
    > {
  /** 原生 data-* 属性透传到按钮。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 筛选胶囊：一个可以独立开关的条件，几个并排就是多选筛选。
 *
 * 用法：
 *   <FilterChip v-model:selected="onlyNews">新闻</FilterChip>
 *   <FilterChip :selected="has('维护')" @selected-change="toggle('维护')">维护</FilterChip>
 *   <FilterChip size="sm" default-selected>公告</FilterChip>
 *
 * 几项里只能选一项时用 Tabs 的 capsule 变体或单选。
 */
import { computed, useAttrs } from "vue";
import { useControllableState } from "../../composables/useControllableState";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FilterChipRuntimeProps>(), {
  selected: undefined,
  defaultSelected: false,
  size: "md",
  disabled: false,
  type: "button",
});

const emit = defineEmits<{
  "update:selected": [selected: boolean];
  selectedChange: [selected: boolean];
}>();

const attrs = useAttrs();
const buttonAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

/*
 * 字符串 "false" 不是布尔 false：这里统一换算，undefined 原样返回，
 * 因为“没传 selected”才是非受控。
 */
function asBoolean(value: FilterChipBooleanish | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  return value === "" || value === "true" || value === true;
}

const isDisabled = computed(() => asBoolean(props.disabled) ?? false);

const [on, setOn] = useControllableState<boolean>({
  value: () => asBoolean(props.selected),
  defaultValue: asBoolean(props.defaultSelected) ?? false,
  onChange: (next) => {
    emit("update:selected", next);
    emit("selectedChange", next);
  },
});

/*
 * 先让使用方自己的 click 跑（它可能 preventDefault），再决定要不要翻转。
 * buttonAttrs 里的 onClick 与模板的 @click 会被 Vue 合成一个数组，顺序是前者先。
 */
function onClick(event: MouseEvent) {
  if (event.defaultPrevented) return;
  setOn(!on.value);
}
</script>

<template>
  <button
    v-bind="buttonAttrs"
    :type="type"
    class="ef-chip"
    :class="[
      `ef-chip--${size}`,
      {
        'is-selected': on,
        'is-disabled': isDisabled,
      },
      $attrs.class,
    ]"
    :style="$attrs.style"
    :disabled="isDisabled"
    :aria-pressed="on"
    :data-selected="on ? '' : undefined"
    @click="onClick"
  >
    <slot />
  </button>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 可开关的胶囊：细边，选中时反转为墨底；圆角在这里是必要的。
 * 不写 cursor: pointer——参考没有 cursor 工具类，Tailwind v4 的 preflight
 * 让按钮保持系统箭头；本库 reset 给 button 的也是 default，和参考一致。
 */
.ef-chip {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  border: 1px solid var(--ef-line-strong);
  border-radius: 9999px;
  background: transparent;
  color: var(--ef-ink);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}

.ef-chip--sm {
  height: 1.75rem;
  padding-inline: 0.75rem;
  font-size: var(--ef-text-xs);
}
.ef-chip--md {
  height: 2rem;
  padding-inline: 1rem;
  font-size: var(--ef-text-sm);
}

/* 悬停底色只给真正能悬停的设备：触屏点按后不会留下粘住的 5% 墨底 */
@media (hover: hover) {
  .ef-chip:not(.is-selected):not(:disabled):hover {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  }
}

.ef-chip.is-selected {
  border-color: transparent;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
}

.ef-chip:disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}
.ef-chip.is-selected:disabled {
  border-color: transparent;
  background: var(--ef-disabled);
  color: var(--ef-on-disabled);
}

@media (forced-colors: active) {
  /* 选中的胶囊改用系统“选中”色，并拦住系统再改它的字色 */
  .ef-chip.is-selected {
    forced-color-adjust: none;
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
  }
  .ef-chip.is-selected:focus-visible {
    outline-color: Highlight;
  }
  .ef-chip.is-selected:disabled {
    border-color: GrayText;
    background: GrayText;
    color: Canvas;
  }
  .ef-chip:disabled:not(.is-selected) {
    color: GrayText;
  }
}
</style>
