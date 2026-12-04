<script lang="ts">
/*
 * 菜单里的复选项：能开能关的一项设置，比如“显示缩略图”。
 *
 * 用法：
 *   <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
 *   <DropdownMenuCheckboxItem :model-value="compact" @update:model-value="…">
 *     紧凑行距
 *   </DropdownMenuCheckboxItem>
 *
 * 行首是一个小方格，没勾的时候也看得见。默认勾了不关菜单，可以连着改几项。
 */
export type DropdownMenuCheckboxItemProps = {
  /** 受控的勾选状态，可 v-model */
  modelValue?: boolean;
  /** 非受控时的初始勾选状态 */
  defaultChecked?: boolean;
  disabled?: boolean;
  /** 行尾的补充 */
  end?: string | number;
  /** 勾了之后是否关掉菜单。默认不关 */
  closeOnClick?: boolean;
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import { DropdownMenuCheckboxItem as RekaDropdownMenuCheckboxItem } from "reka-ui";
import { Check } from "../../icons/Check";
import { useControllableState } from "../../composables/useControllableState";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuCheckboxItemProps>(), {
  disabled: false,
  closeOnClick: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const [checked, setChecked] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultChecked ?? false,
  onChange: (next) => emit("update:modelValue", next),
});

const shouldClose = computed(() => props.closeOnClick);

function onSelect(event: Event) {
  if (!shouldClose.value) event.preventDefault();
}
</script>

<template>
  <RekaDropdownMenuCheckboxItem
    v-slot="{ checked: isChecked }"
    v-bind="$attrs"
    as-child
    :model-value="checked"
    :disabled="disabled"
    @update:model-value="setChecked"
    @select="onSelect"
  >
    <span class="ef-menu-item ef-menu-item--check">
      <span class="ef-menu-item__check" aria-hidden="true">
        <span class="ef-menu-item__check-box" :data-checked="isChecked ? '' : undefined">
          <Check v-if="isChecked" :size="10" :stroke-width="4" />
        </span>
      </span>
      <span class="ef-menu-item__label"><slot /></span>
      <span class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </span>
  </RekaDropdownMenuCheckboxItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/*
 * Reka 的复选项默认渲染成 div；这里把类画在里面包着的 span 上，
 * 面板的 data-state / data-disabled 仍然由 Reka 写在外层。
 */
.ef-menu-item {
  @include menu-item;
}

.ef-menu-item--check {
  width: 100%;
}

.ef-menu-item__check {
  display: inline-flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.ef-menu-item__check-box {
  @include menu-check;
}

.ef-menu-item__check-box[data-checked] {
  @include menu-check-checked;
}

/* 祖先上有 data-choice="diamond" 时换成菱形；已选是实心的、不画对勾 */
[data-choice="diamond"] .ef-menu-item__check-box {
  width: 0.75rem;
  height: 0.75rem;
  rotate: 45deg;
}

[data-choice="diamond"] .ef-menu-item__check-box svg {
  display: none;
}

[data-choice="diamond"] .ef-menu-item__check-box[data-checked] {
  background: var(--ef-surface-inverse);
  border-color: var(--ef-surface-inverse);
}

.ef-menu-item__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ef-menu-item__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-left: 1rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);

  &:empty {
    display: none;
  }
}

/* 禁用时方格也压成灰色；菱形已选保持实心 */
.ef-menu-item[data-disabled] .ef-menu-item__check-box {
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-disabled);
}

.ef-menu-item[data-disabled] [data-choice="diamond"] .ef-menu-item__check-box[data-checked],
[data-choice="diamond"] .ef-menu-item[data-disabled] .ef-menu-item__check-box[data-checked] {
  background: var(--ef-ink-disabled);
  border-color: var(--ef-ink-disabled);

  @media (forced-colors: active) {
    background: GrayText;
    border-color: GrayText;
  }
}
</style>
