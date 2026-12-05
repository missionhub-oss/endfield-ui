<script lang="ts">
/*
 * 公开类型：组件自己的两项 + 原生 <button> 属性。
 * 原生属性不注册成运行时 props，继续经 attrs 落到按钮；@vue-ignore 只影响运行时。
 * 这样 TSX / h() / 包装组件里传 disabled、onClick、data-*、aria-* 都有类型，
 * 和参考的 ComponentProps<"button"> 对齐。
 */
import type { ButtonHTMLAttributes } from "vue";

/* 展开状态由行上下文管，不接受使用方从外面写，避免和 aria-expanded 打架 */
type TableExpanderNativeProps = Omit<
  ButtonHTMLAttributes,
  "type" | "aria-expanded" | "aria-controls"
>;

interface TableExpanderOwnProps
  extends /* @vue-ignore */ TableExpanderNativeProps {
  /** 读屏名称，默认“明细”。传 aria-label 也可以，会盖过它。 */
  label?: string;
  /** 原生按钮类型，默认 button；放在表单里也不会误提交。 */
  type?: "button" | "submit" | "reset";
  /** 原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 展开钮：放在能展开的行（传了 detail 的 TableRow）的某一格里，通常名称前面。
 * 一张表里有很多个，aria-label 写成“TR-2041 的明细”读屏才分得清。
 * 放在不能展开的行里不渲染。
 *
 * 用法：
 *   <TableExpander aria-label="TR-2041 的明细" />
 */
import { computed, inject, useAttrs, type StyleValue } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";
import { TableRowContextKey } from "./TableRow.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TableExpanderOwnProps>(), {
  label: "明细",
  type: "button",
});

const attrs = useAttrs();
const row = inject(TableRowContextKey, null);
const expanded = computed(() => row?.value?.expanded ?? false);
const resolvedLabel = computed(
  () => (attrs["aria-label"] as string | undefined) ?? props.label,
);
const ownStyle = computed(() => attrs.style as StyleValue);

/* 用户传的 click 先跑；它 preventDefault 了就不切换，和设计规范一致 */
const buttonAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    "aria-label": _label,
    onClick: _click,
    ...rest
  } = attrs;
  return rest;
});

function handleClick(event: MouseEvent) {
  const external = attrs.onClick;
  if (typeof external === "function") external(event);
  else if (Array.isArray(external)) {
    for (const handler of external) handler(event);
  }
  if (!event.defaultPrevented) row?.value?.toggle();
}
</script>

<template>
  <button
    v-if="row"
    v-bind="buttonAttrs"
    :type="type"
    :class="['ef-table__expander', attrs.class]"
    :style="ownStyle"
    :aria-label="resolvedLabel"
    :aria-expanded="expanded"
    :aria-controls="expanded ? row?.detailId : undefined"
    @click="handleClick"
  >
    <TriangleRight
      class="ef-table__expander-icon"
      :size="8"
      :class="{ 'is-expanded': expanded }"
    />
  </button>
</template>

<style scoped lang="scss">
/*
 * 特异性策略：参考的 cn() 会合并 className，使用方传的尺寸/颜色/状态类应该确定地生效。
 * 本库的全局 reset 在 dist/styles.css 里排在组件样式之后，`button { color: inherit }`
 * 是 0,0,1，所以颜色相关的默认值至少要保持 0,1,0；状态值至少 0,2,0 才能压过
 * `button:disabled { cursor: default }` 这类 reset 规则。
 *
 * 尺寸、布局、点击区、过渡都放在 :where 里，权重为 0：使用方传 size-8 /
 * transition-none 这类单类总能盖过。伪态原先带 scoped 的 [data-v]，是 0,3,0；
 * 这里改写进 :global，降到 0,2,0，使用方同权单类后加载即可覆盖。
 */
:where(.ef-table__expander) {
  position: relative;
  display: inline-flex;
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  vertical-align: middle;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);

  /* 24px 小于触屏的最小点击区，用伪元素向外补到 40px */
  &::after {
    content: "";
    position: absolute;
    inset: -0.5rem;
  }
}

/*
 * 字色单独留 0,1,0：reset 的 button { color: inherit } 是 0,0,1，零特异性会被它盖掉。
 * 使用方传 text-ink 这类同权单类时由加载顺序决定，已和参考的 cn() 尽量接近。
 */
:global(.ef-table__expander) {
  color: var(--ef-ink-secondary);
}

/* 悬停：0,2,0，能压过 reset 的 background: transparent，也不带 [data-v] */
:global(.ef-table__expander:hover) {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  color: var(--ef-ink);
}

/* 禁用：0,2,0，压过 reset 的 button:disabled { cursor: default } */
:global(.ef-table__expander:disabled) {
  color: var(--ef-ink-disabled);
  cursor: not-allowed;
}

/*
 * 焦点环不直接用 focus-ring mixin：它生成的 & 规则会带上 scoped 权重，
 * 使用方传 focus-visible:outline-none 就盖不掉。这里保持 0,2,0。
 */
:global(.ef-table__expander:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

/* 三角：收起朝右，展开 90°，200ms ease */
:global(.ef-table__expander-icon) {
  transition: rotate var(--ef-duration-fast) var(--ef-ease-standard);
}

:global(.ef-table__expander-icon.is-expanded) {
  rotate: 90deg;
}
</style>
