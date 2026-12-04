<script lang="ts">
/*
 * ToolbarToggleGroup 的上下文：开关钮要知道自己在哪一组里、这一组的值和禁用状态。
 */
import { inject, type Ref } from "vue";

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
 */
import { computed, provide, toRef, useAttrs } from "vue";
import { ToolbarToggleGroup as RekaToolbarToggleGroup } from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { useToolbarContext } from "./Toolbar.vue";

const props = withDefaults(
  defineProps<{
    /** 这一组管什么。必填，写成 aria-label。 */
    ariaLabel?: string;
    /** 受控：按下的那几个钮的 value。 */
    modelValue?: string[];
    /** 非受控时的初始值。 */
    defaultValue?: string[];
    /** 可以同时按下几个；默认按下这个，那个就弹起来。 */
    multiple?: boolean;
    /** 整组禁用。 */
    disabled?: boolean;
  }>(),
  { defaultValue: () => [], multiple: false, disabled: false },
);

const attrs = useAttrs();
const ariaLabel = computed(
  () => props.ariaLabel ?? (attrs["aria-label"] as string | undefined),
);

const emit = defineEmits<{
  "update:modelValue": [value: string[]];
}>();

const toolbar = useToolbarContext();
const [current, setCurrent] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => emit("update:modelValue", next),
});

const isDisabled = computed(() => props.disabled || toolbar.disabled.value);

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
  disabled: isDisabled,
  toggle,
});
</script>

<template>
  <RekaToolbarToggleGroup
    :aria-label="ariaLabel"
    :data-disabled="isDisabled ? '' : undefined"
    :class="[
      'ef-toolbar-toggle-group',
      `ef-toolbar-toggle-group--${toolbar.orientation.value}`,
    ]"
  >
    <slot />
  </RekaToolbarToggleGroup>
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
</style>
