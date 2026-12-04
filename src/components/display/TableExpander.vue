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

const props = withDefaults(
  defineProps<{
    /** 读屏名称，默认“明细”。传 aria-label 也可以，会盖过它。 */
    label?: string;
    type?: "button" | "submit" | "reset";
  }>(),
  { label: "明细", type: "button" },
);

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
@use "../../styles/mixins" as *;

/*
 * 24px 的小方钮：收起朝右，展开朝下；点击区用伪元素补到 40px。
 * 尺寸和布局用 :where 压到零特异性：参考的 cn() 会合并 className，
 * 使用方传 size-8 这类单类时，自己的类总能盖过默认的 24px。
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

  &::after {
    content: "";
    position: absolute;
    inset: -0.5rem;
  }
}

/*
 * 字色不放进 :where：全局 reset 的 button { color: inherit } 权重是 0,0,1，
 * 会盖掉零特异性声明，默认色从 ink-secondary 变成继承来的行色。
 * 这里只去掉 scoped 的 [data-v]，权重回到单个类：使用方后加载的 text-ink
 * 等单类可以覆盖，和参考 cn() 的“后传的类生效”一致。
 */
:global(.ef-table__expander) {
  color: var(--ef-ink-secondary);
}

/* 悬停、禁用、焦点保持正常权重：参考里 hover: / focus: 也压过普通 class */
.ef-table__expander {
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  &:hover {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
    color: var(--ef-ink);
  }

  &:disabled {
    color: var(--ef-ink-disabled);
    cursor: not-allowed;
  }
}

.ef-table__expander-icon {
  transition: rotate var(--ef-duration-fast) var(--ef-ease-standard);

  &.is-expanded {
    rotate: 90deg;
  }
}
</style>
