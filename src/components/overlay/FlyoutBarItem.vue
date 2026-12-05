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
import { shallowRef, type Component, type HTMLAttributes } from "vue";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type FlyoutBarItemOwnProps = {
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

/* Vue 的 HTMLAttributes 不含 data-*；消费者常拿它挂测试与埋点钩子。 */
type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

/*
 * 公开类型：连同原生元素属性一起接受，id / data-* / aria-* / 事件都有补全。
 * 原生属性只进类型，不生成运行时 prop，继续经 $attrs 落到根节点。
 */
export interface FlyoutBarItemProps
  extends /* @vue-ignore */ Omit<HTMLAttributes, keyof FlyoutBarItemOwnProps>,
    DataAttributes {
  "aria-label"?: string;
  disabled?: boolean;
  closeOnClick?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  as?: string | Component;
}

/*
 * 同一条横条同一时刻只亮一项。指针停在哪一项，哪一项接管高亮；
 * 焦点项遇到同伴被悬停时让位，指针移开后再亮回来（参考的单一 activeIndex）。
 */
const pointerItem = shallowRef<HTMLElement | null>(null);
</script>

<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  ref,
  type ComponentPublicInstance,
} from "vue";
import { RovingFocusItem as RekaRovingFocusItem } from "reka-ui";
import { elementOf, FLYOUT_CONTEXT_KEY } from "./overlay-style";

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
const rootRef = ref<Element | ComponentPublicInstance | null>(null);
const root = computed(() => elementOf(rootRef.value));
const focused = ref(false);
const highlighted = computed(() => {
  if (props.disabled) return false;

  const self = root.value;
  const owner = pointerItem.value;
  if (owner !== null && owner === self) return true;
  if (!focused.value) return false;

  /* 同一条横条里指针停在别的项上时，焦点高亮让位，避免两处同时变白 */
  return !(
    owner !== null &&
    self !== null &&
    owner !== self &&
    owner.parentElement === self.parentElement
  );
});

function onPointerEnter(event: PointerEvent) {
  if (props.disabled) return;
  if (event.currentTarget instanceof HTMLElement) {
    pointerItem.value = event.currentTarget;
  }
}

function onPointerLeave(event: PointerEvent) {
  if (pointerItem.value === event.currentTarget) pointerItem.value = null;
}

function onFocus() {
  if (props.disabled) return;
  focused.value = true;

  /* 键盘接管：指针停在本条别的项上时，把高亮让给刚获得焦点的一项 */
  const owner = pointerItem.value;
  const self = root.value;
  if (
    owner !== null &&
    self !== null &&
    owner !== self &&
    owner.parentElement === self.parentElement
  ) {
    pointerItem.value = null;
  }
}

function onBlur() {
  focused.value = false;
}

onBeforeUnmount(() => {
  if (pointerItem.value === root.value) pointerItem.value = null;
});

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

/* <a> 在浏览器里只认 Enter；参考的空格激活发生在 keyup，这里只给链接项补 */
function onKeydown(event: KeyboardEvent) {
  if (event.key !== " " || !isLink.value) return;
  event.preventDefault();
}

function onKeyup(event: KeyboardEvent) {
  if (event.key !== " " || !isLink.value || props.disabled) return;
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.click();
}
</script>

<template>
  <RekaRovingFocusItem as-child>
    <component
      :is="tag"
      ref="rootRef"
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
      @keydown="onKeydown"
      @keyup="onKeyup"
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

  /*
   * 共享 mixin 的 `svg` 经 scoped 编译成 `svg[data-v-本组件]`，
   * 插槽传入的图标只有消费者的 scope id，规则永不命中。
   * :deep 把作用域留在项上、让选择器直接落到插槽里的 svg（参考的 [&_svg]:size-5）。
   */
  :deep(svg) {
    width: 1.25rem;
    height: 1.25rem;
    flex-shrink: 0;
  }
}
</style>
