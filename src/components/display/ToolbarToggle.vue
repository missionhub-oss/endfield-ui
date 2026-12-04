<script setup lang="ts">
/*
 * 工具栏里的开关钮。按下是墨底黄记号。
 *
 * 用法：
 *   <ToolbarToggle :pressed="ruled" @update:pressed="ruled = $event">
 *     加重线
 *   </ToolbarToggle>
 *
 *   <ToolbarToggleGroup aria-label="行高">
 *     <ToolbarToggle value="md">标准</ToolbarToggle>
 *     <ToolbarToggle value="sm">紧凑</ToolbarToggle>
 *   </ToolbarToggleGroup>
 *
 * 单独用时用 pressed / defaultPressed；放进 ToolbarToggleGroup 时用 value，
 * 按下状态由组统一管理。只有图标时必须有 aria-label。
 */
import { computed, useSlots } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useToolbarContext } from "./Toolbar.vue";
import { useToolbarToggleGroupContext } from "./ToolbarToggleGroup.vue";
import ToolbarButton from "./ToolbarButton.vue";

const props = withDefaults(
  defineProps<{
    /** 只有图标时必填；有文字时读屏直接用文字。 */
    "aria-label"?: string;
    /** 在 ToolbarToggleGroup 里的标识；组的值里放的就是它。 */
    value?: string;
    /** 受控的按下状态；单独用时才需要。 */
    pressed?: boolean;
    /** 非受控时一开始是不是按下的。 */
    defaultPressed?: boolean;
    disabled?: boolean;
  }>(),
  { defaultPressed: false, disabled: false, pressed: undefined },
);

const emit = defineEmits<{
  "update:pressed": [pressed: boolean];
  pressedChange: [pressed: boolean];
}>();

const slots = useSlots();
const toolbar = useToolbarContext();
const group = useToolbarToggleGroupContext();

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel?: string }).ariaLabel,
);

const [standalonePressed, setStandalonePressed] = useControllableState({
  value: () => props.pressed,
  defaultValue: props.defaultPressed,
  onChange: (next) => {
    emit("update:pressed", next);
    emit("pressedChange", next);
  },
});

/* 在组里读组的值；单独用读自己的受控 / 非受控状态 */
const isPressed = computed(() => {
  if (group) {
    return props.value !== undefined && group.value.value.includes(props.value);
  }
  return standalonePressed.value;
});

const isDisabled = computed(
  () =>
    props.disabled ||
    toolbar.disabled.value ||
    (group?.disabled.value ?? false),
);

function toggle() {
  if (isDisabled.value) return;
  if (group) {
    if (props.value === undefined) return;
    group.toggle(props.value);
    return;
  }
  setStandalonePressed(!standalonePressed.value);
}
</script>

<template>
  <ToolbarButton
    :disabled="isDisabled"
    :icon-only="!slots.default"
    :aria-label="ariaLabel"
    :aria-pressed="isPressed ? 'true' : 'false'"
    :data-state="isPressed ? 'on' : 'off'"
    :data-pressed="isPressed ? '' : undefined"
    class="ef-toolbar-toggle"
    @click="toggle"
  >
    <template #icon>
      <slot name="icon" />
    </template>
    <slot />
  </ToolbarButton>
</template>

<style scoped lang="scss">
/* 尺寸、悬停、按下、禁用由 ToolbarButton 统一画；这里固定占位，并兜住按下态 */
.ef-toolbar-toggle {
  flex-shrink: 0;
}

/*
 * 按下的开关钮悬停 / 按住时仍是反转填充。
 * 重复类名是故意的：本地再加一层，基础钮的悬停规则怎么变都盖不掉按下态。
 */
.ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]:hover:not([data-disabled]),
.ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]:active:not([data-disabled]) {
  color: var(--ef-ink-inverse);
  background: var(--ef-surface-inverse);
}

/*
 * 高对比模式：基础钮的 forced-color-adjust: none 会让图标逃过系统换色，
 * 这里按参考补上按下 / 禁用按下的图标色；常态不画边框，键盘聚焦时保留 2px 环。
 */
@media (forced-colors: active) {
  /* 上面那条悬停规则也会盖掉系统的高亮底，这里换回来 */
  .ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]:hover:not([data-disabled]),
  .ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]:active:not([data-disabled]) {
    color: HighlightText;
    background: Highlight;
  }

  .ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]
    :deep(.ef-toolbar-button__icon) {
    color: HighlightText;
  }

  .ef-toolbar-toggle.ef-toolbar-toggle[data-disabled][data-pressed]
    :deep(.ef-toolbar-button__icon) {
    color: Canvas;
  }

  .ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]:not(:focus-visible) {
    outline: none;
  }

  .ef-toolbar-toggle.ef-toolbar-toggle[data-pressed]:focus-visible {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}
</style>
