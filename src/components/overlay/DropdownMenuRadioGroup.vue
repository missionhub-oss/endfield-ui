<script lang="ts">
/*
 * 菜单里的一组单选：只有一个“当前项”，比如语言、排序方式。
 *
 * 用法：
 *   <DropdownMenuRadioGroup v-model="sort" label="排序方式">
 *     <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
 *     <DropdownMenuRadioItem value="name">按名称</DropdownMenuRadioItem>
 *   </DropdownMenuRadioGroup>
 */
export type DropdownMenuRadioGroupProps = {
  /** 受控的当前值，可 v-model */
  modelValue?: string;
  /** 非受控时的初始值 */
  defaultValue?: string;
  /** 这一组的小标题 */
  label?: string;
  /** 整组禁用 */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import { computed, provide, useAttrs } from "vue";
import {
  DropdownMenuGroup as RekaDropdownMenuGroup,
  DropdownMenuLabel as RekaDropdownMenuLabel,
  DropdownMenuRadioGroup as RekaDropdownMenuRadioGroup,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { MENU_RADIO_DISABLED_KEY } from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuRadioGroupProps>(), {
  disabled: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const attrs = useAttrs();

/* 内层 RadioGroup 也是 Reka 的 MenuGroup，没有自己的 Label 时会留一个悬空 id；
   消费者传了 aria-labelledby 就照用，否则显式置空，去掉这个引用 */
const ariaLabelledBy = computed(() => {
  const provided = attrs["aria-labelledby"];
  return typeof provided === "string" ? provided : undefined;
});

const [value, setValue] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? "",
  onChange: (next) => emit("update:modelValue", next),
});

/* Reka 的单选组本身没有 disabled；组根带上状态，子项由注入拿到禁用 */
provide(MENU_RADIO_DISABLED_KEY, computed(() => props.disabled));

function onValueChange(next: unknown) {
  setValue(String(next));
}
</script>

<template>
  <RekaDropdownMenuGroup v-if="label || $slots.label" v-bind="$attrs">
    <RekaDropdownMenuLabel class="ef-menu-group__label">
      <slot name="label">{{ label }}</slot>
    </RekaDropdownMenuLabel>
    <RekaDropdownMenuRadioGroup
      :model-value="value"
      :aria-labelledby="ariaLabelledBy"
      :aria-disabled="disabled || undefined"
      :data-disabled="disabled ? '' : undefined"
      @update:model-value="onValueChange"
    >
      <slot />
    </RekaDropdownMenuRadioGroup>
  </RekaDropdownMenuGroup>

  <RekaDropdownMenuRadioGroup
    v-else
    v-bind="$attrs"
    :model-value="value"
    :aria-labelledby="ariaLabelledBy"
    :aria-disabled="disabled || undefined"
    :data-disabled="disabled ? '' : undefined"
    @update:model-value="onValueChange"
  >
    <slot />
  </RekaDropdownMenuRadioGroup>
</template>

<style scoped lang="scss">
.ef-menu-group__label {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;

  /* 标题插槽没有留下内容时，不要撑出一块空白 */
  &:empty {
    display: none;
  }
}

@media (forced-colors: active) {
  .ef-menu-group__label {
    color: CanvasText;
  }
}
</style>
