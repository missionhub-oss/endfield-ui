<script lang="ts">
/*
 * SelectItem 的上下文键与公开类型。
 *
 * 面板里的选项要知道两件事：这个下拉是不是多选、面板用的是哪种画法。
 * 两个键都由 Select.vue 提供；单独用 SelectItem 时拿到的是默认值。
 *
 * 原生 div 属性（aria-*、data-*、事件等）用 @vue-ignore 标出来：只进类型，
 * 不进运行时 props，继续经 $attrs 落到选项节点。运行时 props 单独放在
 * SelectItemOwnProps 里，且不 extends 任何导入类型——编译器曾对
 * “extends 导入类型的接口 + 自有字段”整份丢掉运行时声明（见 props-contract 测试）。
 */
import type { ComputedRef, HTMLAttributes, InjectionKey } from "vue";
import type { SelectPanelVariant } from "./Select.vue";

export const SELECT_MULTIPLE_KEY: InjectionKey<ComputedRef<boolean>> =
  Symbol("ef-select-multiple");
export const SELECT_PANEL_KEY: InjectionKey<ComputedRef<SelectPanelVariant>> =
  Symbol("ef-select-panel");

/** 组件自己的 props；运行时只注册这些。 */
type SelectItemOwnProps = {
  /** 提交的值，也是和 items 对应的键。 */
  value: string;
  /** 这一项不可选。 */
  disabled?: boolean;
};

/** defineProps 的完整类型面：自有 props + 原生 div 属性 + data-* 钩子。 */
type SelectItemDefineProps = SelectItemOwnProps &
  /* @vue-ignore */ Omit<HTMLAttributes, "value" | "id" | "style"> & {
    /** 测试与埋点常用的原生 data-* 钩子；Vue 的 HTMLAttributes 不含它们。 */
    [key: `data-${string}`]: unknown;
  };
</script>

<script setup lang="ts">
/*
 * 下拉面板里的一个选项。只在自定义面板内容（SelectGroup、SelectSeparator）时用；
 * 只传 items 的简单下拉由 Select 自动生成。
 *
 * 用法：
 *   <SelectItem value="ridge">北岭</SelectItem>
 *   <SelectItem value="delta" disabled>三角洲</SelectItem>
 *
 * 多选时行首出现一个小方格；单选时当前项整行浅底、左缘一条墨线。
 */
import { computed, inject, ref } from "vue";
import { SelectItem as RekaSelectItem, SelectItemText } from "reka-ui";
import { Check } from "../../icons/Check";

const props = withDefaults(defineProps<SelectItemDefineProps>(), {
  disabled: false,
});

const multiple = inject(SELECT_MULTIPLE_KEY, computed(() => false));
const panel = inject(SELECT_PANEL_KEY, computed(() => "plain" as const));

/* 禁用项没有 data-highlighted，指针经过的 5% 提亮自己补 */
const hovered = ref(false);
</script>

<template>
  <!--
    as-child：选项根节点由我们画。Reka 对禁用项不输出 tabindex，
    方向键 / Home / End 会直接跳过；这里统一给 -1，禁用项也能被键盘走到
    并由读屏播报“不可用”，选择动作仍由 Reka 的 disabled 拦住。
  -->
  <RekaSelectItem
    v-slot="{ selected }"
    as-child
    :value="value"
    :disabled="disabled"
  >
    <div
      :data-selected="selected ? '' : undefined"
      :data-hover="hovered ? '' : undefined"
      tabindex="-1"
      class="ef-select__item"
      :class="{ 'is-multiple': multiple, 'is-strong': panel === 'strong' }"
      @pointerenter="hovered = true"
      @pointerleave="hovered = false"
    >
      <!-- 多选不铺整行底色：哪些选了由行首的小方格说 -->
      <span
        v-if="multiple"
        class="ef-select__check"
        :data-checked="selected ? '' : undefined"
        aria-hidden="true"
      >
        <span class="ef-select__check-box">
          <Check v-if="selected" :size="10" :stroke-width="4" />
        </span>
      </span>

      <!-- 参考的 ItemText 是 div：允许块级内容，消费方的 div 选择器也能命中 -->
      <SelectItemText as="div" class="ef-select__item-text">
        <slot />
      </SelectItemText>
    </div>
  </RekaSelectItem>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一行：至少 36px，左右 12px，图标与文字之间 8px */
.ef-select__item {
  position: relative;
  display: flex;
  min-height: 2.25rem;
  cursor: default;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  user-select: none;
  @include focus-ring-inset;

  &[data-disabled] {
    color: var(--ef-ink-disabled);
  }

  /* 指针经过或键盘走到：5% 墨底；多选的已选项也要保留这个反馈。
     禁用项 Reka 不会给 data-highlighted，指针经过由 data-hover 补上 */
  &[data-highlighted],
  &[data-hover] {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  }

  /* 当前项（单选）：浅底 + 左缘 3px 墨线；多选不套这一套 */
  &:not(.is-multiple)[data-state="checked"] {
    background: var(--ef-surface-muted);
    font-weight: 500;

    &::before {
      content: "";
      position: absolute;
      inset-block: 0;
      left: 0;
      width: 3px;
      background: var(--ef-ink);
    }
  }

  /* 多选：选中只是加粗，行首的小方格说哪些选了；底色留给高亮 */
  &.is-multiple[data-state="checked"] {
    font-weight: 500;

    &::before {
      display: none;
    }
  }
}

.ef-select__item-text {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 小方格：16px，未选凹陷底 + 2px 线，选了反色 + 勾 */
.ef-select__check {
  display: flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.ef-select__check-box {
  display: flex;
  width: 1rem;
  height: 1rem;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  color: var(--ef-accent-ink-inverse);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-select__check[data-checked] .ef-select__check-box {
  border-color: var(--ef-surface-inverse);
  background: var(--ef-surface-inverse);
}

.ef-select__item[data-disabled] .ef-select__check-box {
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-disabled);
}

/* 菱形方案：方格缩到 12px 转 45°，已选只靠实心，不画对勾 */
[data-choice="diamond"] .ef-select__check-box {
  width: 0.75rem;
  height: 0.75rem;
  rotate: 45deg;
}

[data-choice="diamond"] .ef-select__check-box svg {
  display: none;
}

/* 菱形里“已选”只靠实心表达，禁用了也要保持实心 */
[data-choice="diamond"] .ef-select__item[data-disabled]
  .ef-select__check[data-checked] .ef-select__check-box {
  border-color: var(--ef-ink-disabled);
  background: var(--ef-ink-disabled);
}

/* strong 面板：悬停只提亮一档；当前项（单选）才铺整行黄底墨字 */
.ef-select__panel[data-variant="strong"] .ef-select__item[data-highlighted] {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

/* strong 面板：当前项整行黄底墨字，焦点环换成压得住黄底的颜色、往里收 */
.ef-select__panel[data-variant="strong"]
  .ef-select__item:not(.is-multiple)[data-state="checked"] {
  background: var(--ef-action);
  color: var(--ef-on-action);

  /* 当前值本身不可用时文字要变灰：黄底保留，但不再像能选的一项 */
  &[data-disabled] {
    color: var(--ef-ink-disabled);
  }

  &::before {
    display: none;
  }

  &:focus-visible {
    outline-color: var(--ef-on-action);
    outline-offset: -4px;
  }
}

.ef-select__panel[data-variant="strong"] .ef-select__item[data-disabled] {
  color: var(--ef-ink-disabled);
}

@media (forced-colors: active) {
  /* 底色会被系统换掉：单选的当前项改成左缘一条系统“选中”色竖条 */
  .ef-select__item:not(.is-multiple)[data-state="checked"]::before {
    display: block;
    background: Highlight;
  }

  /* strong 平时不画竖条，高对比下和 plain 一样补上 */
  .ef-select__panel[data-variant="strong"]
    .ef-select__item:not(.is-multiple)[data-state="checked"]::before {
    display: block;
    background: Highlight;
  }

  .ef-select__item[data-highlighted] {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }

  .ef-select__check[data-checked] .ef-select__check-box {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
  }

  /* 禁用优先：已选格也只取灰色，不再画成可用的“选中”色 */
  .ef-select__item[data-disabled] .ef-select__check[data-checked] .ef-select__check-box {
    border-color: GrayText;
    background: Canvas;
    color: GrayText;
  }

  /* 菱形已选在禁用时保持实心，用灰色表达 */
  [data-choice="diamond"] .ef-select__item[data-disabled]
    .ef-select__check[data-checked] .ef-select__check-box {
    border-color: GrayText;
    background: GrayText;
  }

  .ef-select__item[data-disabled] {
    color: GrayText;
  }
}
</style>
