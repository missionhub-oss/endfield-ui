<script lang="ts">
import type { ButtonHTMLAttributes } from "vue";

/** 28 / 32px 高。 */
export type FilterChipSize = "sm" | "md";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type FilterChipOwnProps = {
  /** 受控的选中状态。 */
  selected?: boolean;
  /** 非受控时的初始状态。 */
  defaultSelected?: boolean;
  size?: FilterChipSize;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
};

/*
 * 公开类型：连同原生 <button> 的属性一起接受，form / name / value / aria-* 都有补全。
 * aria-pressed 由组件根据 selected 输出，所以从原生属性里去掉。
 */
export type FilterChipProps = FilterChipOwnProps &
  Omit<ButtonHTMLAttributes, "aria-pressed">;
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

const props = withDefaults(defineProps<FilterChipOwnProps>(), {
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

const [on, setOn] = useControllableState<boolean>({
  value: () => props.selected,
  defaultValue: props.defaultSelected,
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
        'is-disabled': disabled,
      },
      $attrs.class,
    ]"
    :style="$attrs.style"
    :disabled="disabled"
    :aria-pressed="on"
    :data-selected="on ? '' : undefined"
    @click="onClick"
  >
    <slot />
  </button>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 可开关的胶囊：细边，选中时反转为墨底；圆角在这里是必要的 */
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
  cursor: pointer;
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

.ef-chip:not(.is-selected):not(:disabled):hover {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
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
