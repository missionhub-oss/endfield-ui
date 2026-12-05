<script lang="ts">
/*
 * 菜单里的一组单选：只有一个“当前项”，比如语言、排序方式。
 *
 * 用法：
 *   <DropdownMenuRadioGroup v-model="sort" label="排序方式">
 *     <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
 *     <DropdownMenuRadioItem value="name">按名称</DropdownMenuRadioItem>
 *   </DropdownMenuRadioGroup>
 *   <DropdownMenuRadioGroup v-model="lang" aria-label="语言">…</DropdownMenuRadioGroup>
 *
 * label 可以是纯文本，也可以用 #label 放富内容；插槽里只剩空白或注释时
 * 视为没有标题，不生成标签，也不给组留一个空名字。
 */
export type DropdownMenuRadioGroupProps = {
  /** 受控的当前值，可 v-model */
  modelValue?: string;
  /** 非受控时的初始值；不给就是“一项都没选” */
  defaultValue?: string;
  /** 这一组的小标题 */
  label?: string;
  /** 整组禁用 */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  Text,
  computed,
  provide,
  useAttrs,
  useSlots,
  type VNode,
} from "vue";
import {
  DropdownMenuGroup as RekaDropdownMenuGroup,
  DropdownMenuLabel as RekaDropdownMenuLabel,
  DropdownMenuRadioGroup as RekaDropdownMenuRadioGroup,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { MENU_RADIO_DISABLED_KEY } from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuRadioGroupProps>(), {
  disabled: false,
  /* 保留 undefined：不给初始值时参考语义是“未选”，不能用空串占位 */
  defaultValue: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const attrs = useAttrs();
const slots = useSlots();

/*
 * 内层 RadioGroup 也是 Reka 的 MenuGroup，没有自己的 Label 时会留一个悬空 id；
 * 消费者传了 aria-labelledby 就照用，否则显式置空，去掉这个引用。
 */
const ariaLabelledBy = computed(() => {
  const provided = attrs["aria-labelledby"];
  return typeof provided === "string" ? provided : undefined;
});

/*
 * 有标题时 aria-labelledby 只给内层 RadioGroup：外层 Group 的命名由自己的
 * 可见标签负责，否则两个嵌套 group 会同名，可见标签的关联也被覆盖。
 */
function attrsWithoutLabelledBy(source: Record<string, unknown>) {
  const { "aria-labelledby": _provided, ...rest } = source;
  return rest;
}

/*
 * 插槽里只剩空白文本、注释或空 Fragment 时不算标题。:empty 抓不到空白文本，
 * 只靠 CSS 会留下 12px 空带和一个空名字的 group。
 */
function hasRenderable(nodes: VNode[]): boolean {
  return nodes.some((node) => {
    if (node.type === Comment) return false;
    if (node.type === Text) return String(node.children ?? "").trim() !== "";
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) return hasRenderable(node.children as VNode[]);
      return String(node.children ?? "").trim() !== "";
    }
    return true;
  });
}

function hasLabel() {
  if (props.label) return true;
  return hasRenderable(slots.label?.() ?? []);
}

/*
 * defaultValue 保留 undefined 语义：参考在没给初始值时是“一项都没选”。
 * 用空串占位会让 value="" 的选项一开始就显示为选中。
 */
const [value, setValue] = useControllableState<string | undefined>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => {
    if (next !== undefined) emit("update:modelValue", next);
  },
});

/*
 * Reka 的 MenuRadioGroup 把 modelValue 的缺省值定成空串，undefined 会落回 ""；
 * 传 null 才是“未选”，不会和 value="" 的选项撞上。
 */
const rekaValue = computed(() => value.value ?? null);

/* Reka 的单选组本身没有 disabled；组根带上状态，子项由注入拿到禁用 */
provide(MENU_RADIO_DISABLED_KEY, computed(() => props.disabled));

function onValueChange(next: unknown) {
  setValue(String(next));
}
</script>

<template>
  <RekaDropdownMenuGroup v-if="hasLabel()" v-bind="attrsWithoutLabelledBy($attrs)">
    <!--
      参考的 GroupLabel 固定 aria-hidden：组名仍由 aria-labelledby 计算，
      但浏览顺序里不会再把这个可见标题读第二遍。
    -->
    <RekaDropdownMenuLabel class="ef-menu-group__label" aria-hidden="true">
      <slot name="label">{{ label }}</slot>
    </RekaDropdownMenuLabel>
    <RekaDropdownMenuRadioGroup
      :model-value="rekaValue"
      :aria-labelledby="ariaLabelledBy"
      :aria-disabled="disabled || undefined"
      :data-disabled="disabled ? '' : undefined"
      @update:model-value="onValueChange"
    >
      <slot />
    </RekaDropdownMenuRadioGroup>
  </RekaDropdownMenuGroup>

  <RekaDropdownMenuRadioGroup
    v-else
    v-bind="$attrs"
    :model-value="rekaValue"
    :aria-labelledby="ariaLabelledBy"
    :aria-disabled="disabled || undefined"
    :data-disabled="disabled ? '' : undefined"
    @update:model-value="onValueChange"
  >
    <slot />
  </RekaDropdownMenuRadioGroup>
</template>

<style scoped lang="scss">
.ef-menu-group__label {
  padding: 0.5rem 0.75rem 0.25rem;
  color: var(--ef-ink-tertiary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;

  /* 标题插槽没有留下内容时，不要撑出一块空白 */
  &:empty {
    display: none;
  }
}

@media (forced-colors: active) {
  .ef-menu-group__label {
    color: CanvasText;
  }
}
</style>
