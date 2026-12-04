<script lang="ts">
/*
 * 展开条里的一项：子元素是图标，可以再带文字；传 href 或 as 就是一个链接。
 *
 * 用法：
 *   <FlyoutBarItem aria-label="复制链接"><LinkIcon /></FlyoutBarItem>
 *   <FlyoutBarItem href="mailto:?subject=endfield-ui" aria-label="发邮件">
 *     <MailIcon />
 *   </FlyoutBarItem>
 *   <FlyoutBarItem aria-label="打印" disabled><PrintIcon /></FlyoutBarItem>
 */
export type FlyoutBarItemProps = {
  /** 只有图标时必须给：它是这一项的名称 */
  "aria-label"?: string;
  disabled?: boolean;
  /** 点了之后是否关掉。操作项默认关，链接项默认不关 */
  closeOnClick?: boolean;
  /** 传了就渲染成链接 */
  href?: string;
  target?: string;
  rel?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理 */
  as?: string | Component;
};
</script>

<script setup lang="ts">
import { computed, inject, ref, type Component } from "vue";
import { RovingFocusItem as RekaRovingFocusItem } from "reka-ui";
import { FLYOUT_CONTEXT_KEY } from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FlyoutBarItemProps>(), {
  disabled: false,
  closeOnClick: undefined,
});

const emit = defineEmits<{
  select: [event: MouseEvent];
}>();

const flyout = inject(FLYOUT_CONTEXT_KEY, null);
const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const tag = computed(() => props.as ?? (props.href !== undefined ? "a" : "button"));
const shouldClose = computed(() => props.closeOnClick ?? !isLink.value);

/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel?: string }).ariaLabel,
);

/* Reka 的 RovingFocus 只挪焦点，不写 data-highlighted；这里补上悬停/聚焦的高亮态 */
const hovered = ref(false);
const focused = ref(false);
const highlighted = computed(
  () => !props.disabled && (hovered.value || focused.value),
);

function onPointerEnter() {
  if (!props.disabled) hovered.value = true;
}

function onPointerLeave() {
  hovered.value = false;
}

function onFocus() {
  if (!props.disabled) focused.value = true;
}

function onBlur() {
  focused.value = false;
}

/* 禁用项仍留在焦点顺序里；点击在捕获阶段拦下，消费者的 @click 也不会执行 */
function onClickCapture(event: MouseEvent) {
  if (!props.disabled) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

function onClick(event: MouseEvent) {
  emit("select", event);
  if (shouldClose.value) flyout?.close();
}
</script>

<template>
  <RekaRovingFocusItem as-child>
    <component
      :is="tag"
      v-bind="$attrs"
      class="ef-flyout-item"
      role="menuitem"
      :aria-label="ariaLabel"
      :aria-disabled="disabled || undefined"
      :data-disabled="disabled ? '' : undefined"
      :data-highlighted="highlighted ? '' : undefined"
      :href="isLink && !disabled ? href : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
      :type="tag === 'button' ? 'button' : undefined"
      @click.capture="onClickCapture"
      @click="onClick"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @focus="onFocus"
      @blur="onBlur"
    >
      <slot />
    </component>
  </RekaRovingFocusItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-flyout-item {
  @include flyout-item;

  /* 参考的 text-sm 是 .875rem/1.4；共享 reset 的 1.5 会让换行项更高 */
  line-height: 1.4;
}
</style>
