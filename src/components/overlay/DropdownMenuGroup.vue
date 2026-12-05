<script lang="ts">
/*
 * 菜单里的一组选项，可以带一个小标题。
 *
 * 用法：
 *   <DropdownMenuGroup label="条目">
 *     <DropdownMenuItem>复制一份</DropdownMenuItem>
 *     <DropdownMenuItem>锁定</DropdownMenuItem>
 *   </DropdownMenuGroup>
 *   <DropdownMenuGroup>
 *     <template #label><Badge>新</Badge> 本日更新</template>
 *     …
 *   </DropdownMenuGroup>
 *
 * 标题为空（没有 label、插槽为空或只有空白）时不占位，组也不挂空名字。
 */
export type DropdownMenuGroupProps = {
  /** 分组的小标题 */
  label?: string;
};
</script>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useId,
  useSlots,
} from "vue";
import { Primitive } from "reka-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps<DropdownMenuGroupProps>();
const slots = useSlots();

/* 组名指向可见标题；标题自身隐藏，避免组名被读两遍 */
const labelId = useId();

const labelRef = ref<HTMLElement | null>(null);

/*
 * 标题出口始终渲染：原生自定义元素里 useSlots() 看不到 slot="label"，
 * 只有出口真实存在，Vue 的 _renderSlots 才能把命名内容插回来。
 * 空内容交给空白判定和 :empty 收口，不占那 12px / 27px 的内边距。
 */
const blankLabel = ref(!props.label && !slots.label);

/* 空白文本节点不算内容：:empty 抓不到它，留着会多出一条空标签带 */
function labelIsBlank(element: HTMLElement | null) {
  if (!element) return true;
  return !Array.from(element.childNodes).some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE &&
        (node.textContent ?? "").trim() !== ""),
  );
}

function syncLabel() {
  blankLabel.value = labelIsBlank(labelRef.value);
}

let labelObserver: MutationObserver | undefined;

onMounted(() => {
  syncLabel();
  /* 原生自定义元素的插槽晚于挂载到达，内容变化后重新量一次 */
  if (typeof MutationObserver !== "undefined") {
    labelObserver = new MutationObserver(syncLabel);
    if (labelRef.value) {
      labelObserver.observe(labelRef.value, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }
});

onUpdated(syncLabel);
onBeforeUnmount(() => labelObserver?.disconnect());

/* 组名只在标题真的有内容时挂；空标题不写 aria-labelledby，使用方的 aria-label 才不被压掉 */
const hasLabel = computed(() => !blankLabel.value);
</script>

<template>
  <Primitive
    role="group"
    :aria-labelledby="hasLabel ? labelId : undefined"
    v-bind="$attrs"
  >
    <div
      ref="labelRef"
      :id="labelId"
      aria-hidden="true"
      class="ef-menu-group__label"
      :class="{ 'is-blank': blankLabel }"
    >
      <slot name="label">{{ label }}</slot>
    </div>
    <slot />
  </Primitive>
</template>

<style scoped lang="scss">
.ef-menu-group__label {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;

  /* 没内容时完全撤掉：:empty 管住无节点，is-blank 管住插槽留下的空白文本 */
  &:empty,
  &.is-blank {
    display: none;
  }
}

@media (forced-colors: active) {
  .ef-menu-group__label {
    color: CanvasText;
  }
}
</style>
