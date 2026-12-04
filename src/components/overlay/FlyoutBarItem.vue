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
import { computed, inject, type Component } from "vue";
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
const ariaLabel = computed(() => props["aria-label"]);

function onClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  emit("select", event);
  if (shouldClose.value) flyout?.close();
}
</script>

<template>
  <RekaRovingFocusItem as-child :focusable="!disabled">
    <component
      :is="tag"
      v-bind="$attrs"
      class="ef-flyout-item"
      role="menuitem"
      :aria-label="ariaLabel"
      :aria-disabled="disabled || undefined"
      :data-disabled="disabled ? '' : undefined"
      :href="tag === 'a' && !disabled ? href : undefined"
      :target="tag === 'a' ? target : undefined"
      :rel="tag === 'a' ? rel : undefined"
      :type="tag === 'button' ? 'button' : undefined"
      :disabled="tag === 'button' ? disabled : undefined"
      @click="onClick"
    >
      <slot />
    </component>
  </RekaRovingFocusItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-flyout-item {
  @include flyout-item;
}
</style>
