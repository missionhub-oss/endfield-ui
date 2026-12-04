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

/* 24px 的小方钮：收起朝右，展开朝下；点击区用伪元素补到 40px */
.ef-table__expander {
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
  color: var(--ef-ink-secondary);
  vertical-align: middle;
  cursor: pointer;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  &::after {
    content: "";
    position: absolute;
    inset: -0.5rem;
  }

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
