<script setup lang="ts">
/*
 * 工具栏里的一个钮。
 *
 * 用法：
 *   <ToolbarButton>打印</ToolbarButton>
 *   <ToolbarButton>
 *     <template #icon><ExpandIcon /></template>
 *     全部展开
 *   </ToolbarButton>
 *   <ToolbarButton aria-label="全部展开">
 *     <template #icon><ExpandIcon /></template>
 *   </ToolbarButton>
 *   <ToolbarButton href="/archive">去档案</ToolbarButton>
 *   <ToolbarButton :as="RouterLink" to="/archive">档案</ToolbarButton>
 *
 * 只有图标时是方的，必须另给 aria-label；有文字时名称就是文字，图标是装饰。
 * 禁用时不用原生 disabled：这样它仍在方向键的序列里，读屏也能读到“不可用”。
 */
import { computed, inject, useSlots, type Component } from "vue";
import {
  ToolbarButton as RekaToolbarButton,
  ToolbarLink as RekaToolbarLink,
} from "reka-ui";
import {
  TOOLBAR_GROUP_DISABLED,
  useToolbarContext,
} from "./Toolbar.vue";

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    /** 传了就渲染成链接；禁用时自动去掉地址。 */
    href?: string;
    target?: string;
    rel?: string;
    /** 换成路由库的链接组件，例如 RouterLink。传了就按链接处理。 */
    as?: string | Component;
    /** 原生按钮类型，默认 button。 */
    type?: "button" | "submit" | "reset";
    /** 强制按“只有图标”排；ToolbarToggle 转发空插槽时用它保留方钮尺寸。 */
    iconOnly?: boolean;
  }>(),
  { disabled: false, type: "button", iconOnly: undefined },
);

const slots = useSlots();
const toolbar = useToolbarContext();
const groupDisabled = inject(TOOLBAR_GROUP_DISABLED, null);

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);
const isDisabled = computed(
  () =>
    props.disabled ||
    toolbar.disabled.value ||
    (groupDisabled?.value ?? false),
);

/* 有默认插槽文字就不是方钮；空白文字也算有，和设计规范对“有内容”的判断一致 */
const hasText = computed(() =>
  props.iconOnly === undefined ? slots.default !== undefined : !props.iconOnly,
);

const classes = computed(() => [
  "ef-toolbar-button",
  `ef-toolbar-button--${toolbar.size.value}`,
  { "ef-toolbar-button--icon-only": !hasText.value },
]);

/* 禁用时把事件拦在根上，使用方绑在同一个元素上的 click 也不会跑 */
function guardClick(event: MouseEvent) {
  if (!isDisabled.value) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}
</script>

<template>
  <!--
    as-child：Reka 只提供 roving tabindex 和方向键，真实元素由这里给，
    data-disabled / aria-disabled 才不会被它内部的空值覆盖。
  -->
  <RekaToolbarLink v-if="isLink" as-child>
    <component
      :is="as ?? 'a'"
      :href="isDisabled ? undefined : href"
      :target="target"
      :rel="rel"
      :role="isDisabled && as === undefined ? 'link' : undefined"
      :aria-disabled="isDisabled || undefined"
      :data-disabled="isDisabled ? 'true' : undefined"
      :class="classes"
      @click.capture="guardClick"
    >
      <span class="ef-toolbar-button__icon">
        <slot name="icon" />
      </span>
      <slot />
    </component>
  </RekaToolbarLink>

  <RekaToolbarButton v-else as-child>
    <!--
      data-disabled 用 "true" 而不是空串：Reka 的 roving collection 把空串当成
      不可聚焦并跳过，禁用项就再也走不到了；值不是空串时它仍算可聚焦。
    -->
    <button
      :type="type"
      :aria-disabled="isDisabled || undefined"
      :data-disabled="isDisabled ? 'true' : undefined"
      :class="classes"
      @click.capture="guardClick"
    >
      <span class="ef-toolbar-button__icon">
        <slot name="icon" />
      </span>
      <slot />
    </button>
  </RekaToolbarButton>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-toolbar-button {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  border: 0;
  padding: 0;
  font-size: var(--ef-text-sm);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  cursor: pointer;
  color: var(--ef-ink-secondary);
  background: transparent;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /* 焦点环压在相邻的钮上面 */
  &:focus-visible {
    z-index: 1;
  }
}

/* 两档尺寸：带子高 32 / 40，钮 28 / 36 */
.ef-toolbar-button--sm {
  height: 1.75rem;
  min-width: 1.75rem;
}

.ef-toolbar-button--md {
  height: 2.25rem;
  min-width: 2.25rem;
}

/* 有文字时左右留白；只有图标时留白为 0，钮是方的 */
.ef-toolbar-button--sm:not(.ef-toolbar-button--icon-only) {
  padding-inline: 0.5rem;
}

.ef-toolbar-button--md:not(.ef-toolbar-button--icon-only) {
  padding-inline: 0.625rem;
}

/*
 * 点击区用伪元素补出去。md 四周各 2px，正好盖住钮之间的缝和带子的内边距，
 * 到 40 × 40px；sm 横向只能补到缝为止（再多就盖到旁边的钮上了），是 32 × 40px。
 */
.ef-toolbar-button--sm::after {
  content: "";
  position: absolute;
  inset-block: -0.375rem;
  inset-inline: -0.125rem;
}

.ef-toolbar-button--md::after {
  content: "";
  position: absolute;
  inset: -0.125rem;
}

/* 只有图标时图标跟着档位走；旁边有字时都是 16px，和 text-sm 的字配 */
.ef-toolbar-button :deep(svg) {
  width: 1rem;
  height: 1rem;
}

.ef-toolbar-button--icon-only.ef-toolbar-button--md :deep(svg) {
  width: 1.25rem;
  height: 1.25rem;
}

.ef-toolbar-button__icon {
  display: flex;
  flex-shrink: 0;
}

/* 没有图标时插槽只留下注释节点，把空壳收掉，不占 gap */
.ef-toolbar-button__icon:empty {
  display: none;
}

/* 悬停、按下 */
.ef-toolbar-button:hover:not([data-disabled]) {
  color: var(--ef-ink);
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-toolbar-button:active:not([data-disabled]) {
  background: color-mix(in srgb, var(--ef-ink) 10%, transparent);
}

/* 按下的开关钮、还开着的菜单的触发钮：填充反转，图标变黄记号 */
.ef-toolbar-button[data-pressed],
.ef-toolbar-button[data-popup-open] {
  color: var(--ef-ink-inverse);
  background: var(--ef-surface-inverse);
}

.ef-toolbar-button[data-pressed] .ef-toolbar-button__icon,
.ef-toolbar-button[data-popup-open] .ef-toolbar-button__icon {
  color: var(--ef-accent-ink-inverse);
}

/* 禁用：透明底、灰字；按下的禁用钮用禁用色块 */
.ef-toolbar-button[data-disabled] {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
  background: transparent;
}

.ef-toolbar-button[data-disabled][data-pressed] {
  color: var(--ef-on-disabled);
  background: var(--ef-disabled);
}

.ef-toolbar-button[data-disabled][data-pressed] .ef-toolbar-button__icon {
  color: var(--ef-on-disabled);
}

/*
 * 高对比模式：底色被系统换掉，按下的和没按下的会成一个样子。
 * 按下的改用系统的“选中”色；这一个不让系统再改，焦点环跟着写明。
 */
@media (forced-colors: active) {
  .ef-toolbar-button[data-pressed],
  .ef-toolbar-button[data-popup-open] {
    forced-color-adjust: none;
    color: HighlightText;
    background: Highlight;
    outline: 1px solid Highlight;
  }

  .ef-toolbar-button[data-disabled][data-pressed] {
    color: Canvas;
    background: GrayText;
    outline-color: GrayText;
  }

  .ef-toolbar-button[data-disabled] {
    color: GrayText;
  }
}
</style>
