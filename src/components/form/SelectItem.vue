<script lang="ts">
/*
 * SelectItem 的上下文键与公开类型。
 *
 * 面板里的选项要知道两件事：这个下拉是不是多选、面板用的是哪种画法。
 * 两个键都由 Select.vue 提供；单独用 SelectItem 时拿到的是默认值。
 */
import type { ComputedRef, InjectionKey } from "vue";
import type { SelectPanelVariant } from "./Select.vue";

export const SELECT_MULTIPLE_KEY: InjectionKey<ComputedRef<boolean>> =
  Symbol("ef-select-multiple");
export const SELECT_PANEL_KEY: InjectionKey<ComputedRef<SelectPanelVariant>> =
  Symbol("ef-select-panel");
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
import { computed, inject } from "vue";
import { SelectItem as RekaSelectItem, SelectItemText } from "reka-ui";
import { Check } from "../../icons/Check";

withDefaults(
  defineProps<{
    /** 提交的值，也是和 items 对应的键。 */
    value: string;
    /** 这一项不可选。 */
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const multiple = inject(SELECT_MULTIPLE_KEY, computed(() => false));
const panel = inject(SELECT_PANEL_KEY, computed(() => "plain" as const));
</script>

<template>
  <RekaSelectItem
    v-slot="{ selected }"
    :value="value"
    :disabled="disabled"
    class="ef-select__item"
    :class="{ 'is-multiple': multiple, 'is-strong': panel === 'strong' }"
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

    <SelectItemText class="ef-select__item-text"><slot /></SelectItemText>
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

  /* 指针经过或键盘走到：5% 墨底；多选的已选项也要保留这个反馈 */
  &[data-highlighted] {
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
