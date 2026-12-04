<script lang="ts">
/*
 * ToolbarToggleGroup 的上下文：开关钮要知道自己在哪一组里、这一组的值和禁用状态。
 */
import { computed, inject, provide, toRef, useAttrs, type Ref } from "vue";

export type ToolbarToggleGroupContext = {
  value: Readonly<Ref<string[]>>;
  multiple: Readonly<Ref<boolean>>;
  disabled: Readonly<Ref<boolean>>;
  /** 按一下：单选组换人，多选组加减；再按一次可以弹起来。 */
  toggle: (value: string) => void;
};

export const TOOLBAR_TOGGLE_GROUP_CONTEXT = Symbol(
  "ef-toolbar-toggle-group",
);

export function useToolbarToggleGroupContext(): ToolbarToggleGroupContext | null {
  return inject(TOOLBAR_TOGGLE_GROUP_CONTEXT, null);
}

/* 公开类型：组的名称必填，漏传在编译期就会被拦下。 */
export type ToolbarToggleGroupProps = {
  /** 这一组管什么。必填，写成 aria-label。 */
  "aria-label": string;
  /** 受控：按下的那几个钮的 value。 */
  modelValue?: string[];
  /** 非受控时的初始值。 */
  defaultValue?: string[];
  /** 可以同时按下几个；默认按下这个，那个就弹起来。 */
  multiple?: boolean;
  /** 整组禁用。 */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
/*
 * 一组开关钮。
 *
 * 用法：
 *   <ToolbarToggleGroup v-model="density" aria-label="行高">
 *     <ToolbarToggle value="md">标准</ToolbarToggle>
 *     <ToolbarToggle value="sm">紧凑</ToolbarToggle>
 *   </ToolbarToggleGroup>
 *
 *   <ToolbarToggleGroup v-model="layers" aria-label="图层" multiple>
 *     <ToolbarToggle value="route">路线</ToolbarToggle>
 *     <ToolbarToggle value="beacon">信标</ToolbarToggle>
 *   </ToolbarToggleGroup>
 *
 * 值是数组：一个都没按下就是空数组。默认同时只按下一个；multiple 可以按几个。
 * 不放在 Toolbar 里也能用：这时组自己负责 roving focus 和 Home / End。
 */
import { ToggleGroupRoot } from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import {
  TOOLBAR_CONTEXT,
  TOOLBAR_GROUP_DISABLED,
  useToolbarContext,
} from "./Toolbar.vue";

const props = withDefaults(defineProps<ToolbarToggleGroupProps>(), {
  defaultValue: () => [],
  multiple: false,
  disabled: false,
});

const attrs = useAttrs();

/* Vue 运行时把带连字符的 prop 归一成 ariaLabel；类型里仍保留设计规范的写法 */
const ariaLabel = computed(
  () =>
    (props as unknown as { ariaLabel?: string }).ariaLabel ??
    (attrs["aria-label"] as string | undefined),
);

const emit = defineEmits<{
  "update:modelValue": [value: string[]];
}>();

const toolbar = useToolbarContext();

/* 没有 Toolbar 祖先时组自己提供 roving focus，不再依赖 Reka 的 Toolbar 上下文 */
const hasToolbar = inject(TOOLBAR_CONTEXT, null) !== null;

/* 外层 ToolbarGroup 的禁用也并进组状态，根上要能读到 */
const groupDisabled = inject(TOOLBAR_GROUP_DISABLED, null);

const [current, setCurrent] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => emit("update:modelValue", next),
});

const isDisabled = computed(
  () =>
    props.disabled ||
    toolbar.disabled.value ||
    (groupDisabled?.value ?? false),
);

function toggle(value: string) {
  if (isDisabled.value) return;
  const has = current.value.includes(value);
  if (props.multiple) {
    setCurrent(
      has
        ? current.value.filter((item) => item !== value)
        : [...current.value, value],
    );
    return;
  }
  /* 单选组再按一次就弹起来，所以允许一个都不按 */
  setCurrent(has ? [] : [value]);
}

provide(TOOLBAR_TOGGLE_GROUP_CONTEXT, {
  value: current,
  multiple: toRef(props, "multiple"),
  /* 组禁用沿上下文下传；ToolbarButton 把它落成原生 disabled，退出 roving 序列。
     单项自身的 disabled 不走这里，仍保留可聚焦性 */
  disabled: isDisabled,
  toggle,
});
</script>

<template>
  <ToggleGroupRoot
    :aria-label="ariaLabel"
    :orientation="toolbar.orientation.value"
    :roving-focus="!hasToolbar"
    :loop="true"
    :disabled="isDisabled"
    :data-orientation="toolbar.orientation.value"
    :data-multiple="multiple ? '' : undefined"
    :data-disabled="isDisabled ? '' : undefined"
    :class="[
      'ef-toolbar-toggle-group',
      `ef-toolbar-toggle-group--${toolbar.orientation.value}`,
    ]"
  >
    <slot />
  </ToggleGroupRoot>
</template>

<style scoped lang="scss">
.ef-toolbar-toggle-group {
  display: flex;
  gap: 0.125rem;
}

.ef-toolbar-toggle-group--horizontal {
  flex-wrap: wrap;
  align-items: center;
}

.ef-toolbar-toggle-group--vertical {
  flex-direction: column;
}

/*
 * 按下的开关钮在悬停 / 按住时仍是反转填充。
 * 基础钮的 hover / active 特异性更高，组里用更长的选择器把按下态盖回来。
 */
.ef-toolbar-toggle-group
  :deep(.ef-toolbar-toggle[data-pressed]:is(:hover, :active):not([data-disabled])) {
  color: var(--ef-ink-inverse);
  background: var(--ef-surface-inverse);
}

/*
 * 高对比模式：基础钮的 forced-color-adjust: none 会让图标逃过系统换色，
 * 这里按参考补上按下 / 禁用按下的图标色；常态不画 1px 边框，键盘聚焦时保留 2px 环。
 */
@media (forced-colors: active) {
  .ef-toolbar-toggle-group
    :deep(.ef-toolbar-toggle[data-pressed]:is(:hover, :active):not([data-disabled])) {
    color: HighlightText;
    background: Highlight;
  }

  .ef-toolbar-toggle-group
    :deep(.ef-toolbar-toggle[data-pressed] .ef-toolbar-button__icon) {
    color: HighlightText;
  }

  .ef-toolbar-toggle-group
    :deep(
      .ef-toolbar-toggle[data-disabled][data-pressed] .ef-toolbar-button__icon
    ) {
    color: Canvas;
  }

  .ef-toolbar-toggle-group
    :deep(.ef-toolbar-toggle[data-pressed]:not(:focus-visible)) {
    outline: none;
  }

  .ef-toolbar-toggle-group
    :deep(.ef-toolbar-toggle[data-pressed]:focus-visible) {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}
</style>
