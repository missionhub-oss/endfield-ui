<script lang="ts">
/*
 * 菜单里的一组选项，可以带一个小标题。
 *
 * 用法：
 *   <DropdownMenuGroup label="条目">
 *     <DropdownMenuItem>复制一份</DropdownMenuItem>
 *     <DropdownMenuItem>锁定</DropdownMenuItem>
 *   </DropdownMenuGroup>
 */
export type DropdownMenuGroupProps = {
  /** 分组的小标题 */
  label?: string;
};
</script>

<script setup lang="ts">
import { useId, useSlots } from "vue";
import { Primitive } from "reka-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps<DropdownMenuGroupProps>();
const slots = useSlots();

/* 参考只在标题非空时渲染 GroupLabel：空字符串不占位，也不给组留一个空名字 */
function hasLabel() {
  return Boolean(props.label) || Boolean(slots.label);
}

/* 组名指向可见标题；标题自身隐藏，避免组名被读两遍。没有标题就不写 aria-labelledby */
const labelId = useId();
</script>

<template>
  <Primitive
    role="group"
    :aria-labelledby="hasLabel() ? labelId : undefined"
    v-bind="$attrs"
  >
    <Primitive
      v-if="hasLabel()"
      :id="labelId"
      as="div"
      aria-hidden="true"
      class="ef-menu-group__label"
    >
      <slot name="label">{{ label }}</slot>
    </Primitive>
    <slot />
  </Primitive>
</template>

<style scoped lang="scss">
.ef-menu-group__label {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
}

@media (forced-colors: active) {
  .ef-menu-group__label {
    color: CanvasText;
  }
}
</style>
