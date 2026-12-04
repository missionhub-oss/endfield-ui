<script lang="ts">
/*
 * Toolbar 的公共类型与上下文。
 * 尺寸、方向、整条禁用都要传给每一个子件，所以上下文从根文件导出。
 */
import { inject, ref, type InjectionKey, type Ref } from "vue";

export type ToolbarSize = "sm" | "md";
export type ToolbarVariant = "sunken" | "outline";
export type ToolbarOrientation = "horizontal" | "vertical";

export type ToolbarContext = {
  size: Readonly<Ref<ToolbarSize>>;
  orientation: Readonly<Ref<ToolbarOrientation>>;
  disabled: Readonly<Ref<boolean>>;
};

export const TOOLBAR_CONTEXT = Symbol("ef-toolbar");

/* 组禁用只沿 DOM 往下传一层；按钮取最近的一组 */
export const TOOLBAR_GROUP_DISABLED: InjectionKey<Readonly<Ref<boolean>>> =
  Symbol("ef-toolbar-group-disabled");

/* 子件偶尔可以脱离 Toolbar 单独渲染，默认值和设计规范的 lazy context 一致 */
const fallbackContext: ToolbarContext = {
  size: ref("md"),
  orientation: ref("horizontal"),
  disabled: ref(false),
};

export function useToolbarContext(): ToolbarContext {
  return inject(TOOLBAR_CONTEXT, fallbackContext);
}
</script>

<script setup lang="ts">
/*
 * 工具栏：一排作用于同一个对象的小工具，收在一条带子里。
 *
 * 用法：
 *   <Toolbar aria-label="表格工具">
 *     <ToolbarButton>打印</ToolbarButton>
 *     <ToolbarSeparator />
 *     <ToolbarToggleGroup aria-label="行高" :default-value="['md']">
 *       <ToolbarToggle value="md">标准</ToolbarToggle>
 *     </ToolbarToggleGroup>
 *   </Toolbar>
 *
 *   <Toolbar aria-label="地图工具" orientation="vertical" variant="outline">…</Toolbar>
 *
 * 整条只占一个 Tab 停靠点，方向键在各项之间走；Home / End 到首尾。
 * 不放输入框：左右方向键在输入框里是移光标。放不下时横向换行，不出横向滚动条。
 */
import { computed, provide, toRef, useAttrs } from "vue";
import { ToolbarRoot } from "reka-ui";

const props = withDefaults(
  defineProps<{
    /** 这条工具栏管什么，例如“表格工具”。必填，写成 aria-label。 */
    ariaLabel?: string;
    /** 带子高 32 / 40px（里面的钮 28 / 36px），默认 md。触屏用 md。 */
    size?: ToolbarSize;
    /** sunken 凹陷的底（默认）；outline 四边描边，放在凹陷底色的区域里时用。 */
    variant?: ToolbarVariant;
    /** 竖排时方向键换成上下，分隔线也跟着转。 */
    orientation?: ToolbarOrientation;
    /** 整条禁用。 */
    disabled?: boolean;
  }>(),
  {
    size: "md",
    variant: "sunken",
    orientation: "horizontal",
    disabled: false,
  },
);

const attrs = useAttrs();

/* aria-label 可以走 kebab 属性；Vue 有时把它当普通 attr，所以两处都收 */
const ariaLabel = computed(
  () => props.ariaLabel ?? (attrs["aria-label"] as string | undefined),
);

provide(TOOLBAR_CONTEXT, {
  size: toRef(props, "size"),
  orientation: toRef(props, "orientation"),
  disabled: toRef(props, "disabled"),
});
</script>

<template>
  <ToolbarRoot
    :orientation="orientation"
    :loop="true"
    :aria-label="ariaLabel"
    :aria-disabled="disabled || undefined"
    :data-size="size"
    :data-variant="variant"
    :data-disabled="disabled ? '' : undefined"
    :class="[
      'ef-toolbar',
      `ef-toolbar--${variant}`,
      `ef-toolbar--${orientation}`,
    ]"
  >
    <slot />
  </ToolbarRoot>
</template>

<style scoped lang="scss">
.ef-toolbar {
  display: inline-flex;
  max-width: 100%;
  gap: 0.125rem;
  color: var(--ef-ink);
}

/* 横排换行，竖排一列；方向由属性决定，子件只读上下文 */
.ef-toolbar--horizontal {
  flex-wrap: wrap;
  align-items: center;
}

.ef-toolbar--vertical {
  flex-direction: column;
}

/* 凹陷底：2px 内边距，和输入框同档高 */
.ef-toolbar--sunken {
  padding: 0.125rem;
  background: var(--ef-surface-sunken);
}

/* 描边底：1px 边 + 1px 内边距，总高保持不变 */
.ef-toolbar--outline {
  padding: 1px;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
}

/*
 * 高对比模式下凹陷的底被系统换成页面色，带子就没了：补一圈线。
 * 线画在内边距里，不占地方；整条禁用时是灰字色。
 */
@media (forced-colors: active) {
  .ef-toolbar--sunken {
    outline: 1px solid ButtonText;
    outline-offset: -1px;
  }

  .ef-toolbar--sunken[data-disabled] {
    outline-color: GrayText;
  }

  .ef-toolbar--outline {
    border-color: ButtonText;
  }

  .ef-toolbar--outline[data-disabled] {
    border-color: GrayText;
  }
}
</style>
