<script lang="ts">
/*
 * Accordion 的公共类型与上下文。
 * 尺寸决定标题行高，层级决定每一项的 <hN>。
 */
import { inject, ref, type Ref } from "vue";

export type AccordionSize = "sm" | "md";
export type AccordionLevel = 2 | 3 | 4 | 5 | 6;

export type AccordionContext = {
  size: Readonly<Ref<AccordionSize>>;
  level: Readonly<Ref<AccordionLevel>>;
  /** 收起的内容留在页面里，等页内查找。 */
  searchable: Readonly<Ref<boolean>>;
};

export const ACCORDION_CONTEXT = Symbol("ef-accordion");

/* 和设计规范的 lazy context 一样，脱离根时仍有一套默认值 */
const fallbackContext: AccordionContext = {
  size: ref("md"),
  level: ref(3),
  searchable: ref(false),
};

export function useAccordionContext(): AccordionContext {
  return inject(ACCORDION_CONTEXT, fallbackContext);
}
</script>

<script setup lang="ts">
/*
 * 折叠面板：一摞可以各自展开收起的小节。
 *
 * 用法：
 *   <Accordion default-value="['route']">
 *     <AccordionItem value="route" title="怎么改派路线">…</AccordionItem>
 *     <AccordionItem value="delay" title="延误了怎么办">…</AccordionItem>
 *   </Accordion>
 *
 *   <Accordion v-model="open" multiple size="sm" searchable>…</Accordion>
 *
 * 先问能不能不折叠——藏起来的东西有人会找不到。
 * 默认同时只展开一项；multiple 可以同时展开几项。searchable 让收起的内容
 * 留在页面里（hidden="until-found"），浏览器页内查找能找到并自动展开。
 */
import { computed, provide, toRef } from "vue";
import { AccordionRoot } from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";

const props = withDefaults(
  defineProps<{
    /** 可以同时展开几项。默认开了这个，那个就收起来。 */
    multiple?: boolean;
    /** 受控：展开着的那几项的 value。 */
    modelValue?: string[];
    /** 非受控时的初始展开项。 */
    defaultValue?: string[];
    size?: AccordionSize;
    /** 标题的层级，默认 3。按它在页面里的位置给。 */
    level?: AccordionLevel;
    /** 收起的内容也留在页面里，等页内查找去找。 */
    searchable?: boolean;
    disabled?: boolean;
  }>(),
  {
    multiple: false,
    defaultValue: () => [],
    size: "md",
    level: 3,
    searchable: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string[]];
}>();

const [current, setCurrent] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => emit("update:modelValue", next),
});

/*
 * 外部 API 永远是字符串数组；Reka 的单选模式要字符串。
 * 没有展开项时传空字符串而不是 undefined：空字符串仍算受控，父组件拒绝更新时不会偷偷打开。
 */
const rekaValue = computed<string | string[]>(() =>
  props.multiple ? current.value : (current.value[0] ?? ""),
);

/* 单选关闭时 Reka 发 undefined，统一折回空数组 */
function onRekaUpdate(next: string | string[] | null | undefined) {
  if (Array.isArray(next)) {
    setCurrent(next);
    return;
  }
  setCurrent(next == null ? [] : [next]);
}

provide(ACCORDION_CONTEXT, {
  size: toRef(props, "size"),
  level: toRef(props, "level"),
  searchable: toRef(props, "searchable"),
});
</script>

<template>
  <AccordionRoot
    :type="multiple ? 'multiple' : 'single'"
    :collapsible="!multiple"
    :model-value="rekaValue"
    :unmount-on-hide="!searchable"
    :disabled="disabled"
    :data-size="size"
    class="ef-accordion"
    @update:model-value="onRekaUpdate"
  >
    <slot />
  </AccordionRoot>
</template>

<style scoped lang="scss">
.ef-accordion {
  display: flex;
  flex-direction: column;
  /* 放进 Panel 时用 --ef-accordion-border-top: 0 去掉顶线，不靠同特异性覆盖 */
  border-top: var(--ef-accordion-border-top, 1px solid var(--ef-line));
  color: var(--ef-ink);
}
</style>
