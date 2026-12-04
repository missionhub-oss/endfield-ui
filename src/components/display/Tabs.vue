<script lang="ts">
/*
 * Tabs 的公共类型与上下文。
 * 子组件必须能从任意深度拿到当前的页签值、变体和尺寸，所以上下文从本文件导出。
 */
import { inject, type InjectionKey, type Ref } from "vue";

/** block 直角格子；capsule 胶囊；wedge 黄底斜切楔形。 */
export type TabsVariant = "block" | "capsule" | "wedge";
export type TabsSize = "sm" | "md";

export type TabsContext = {
  /** 当前选中的页签值。 */
  value: Readonly<Ref<string>>;
  variant: Readonly<Ref<TabsVariant>>;
  size: Readonly<Ref<TabsSize>>;
  /** 切换过没有：一开始选中的面板静止，切过来的才淡入。 */
  switched: Readonly<Ref<boolean>>;
  /** 选中一个值；和当前值相同时不重复通知。 */
  select: (value: string) => void;
  /** 生成不会破坏 IDREF 的 id；值里的空格、斜杠先换掉。 */
  idFor: (kind: "tab" | "panel", value: string) => string;
};

export const TABS_CONTEXT: InjectionKey<TabsContext> = Symbol("ef-tabs");

/** 子组件找不到 Tabs 时给出明确的报错，而不是静默渲染成坏结构。 */
export function useTabsContext(component: string): TabsContext {
  const context = inject(TABS_CONTEXT);
  if (!context) throw new Error(`<${component}> 必须放在 <Tabs> 里`);
  return context;
}
</script>

<script setup lang="ts">
/*
 * 页签根：把外部 v-model 与 Reka 的 TabsRoot 接起来。
 *
 * 用法：
 *   <Tabs v-model="section">
 *     <TabList aria-label="情报分类">
 *       <Tab value="news">新闻</Tab>
 *       <Tab value="notice">公告</Tab>
 *     </TabList>
 *     <TabPanel value="news">新闻内容</TabPanel>
 *     <TabPanel value="notice">公告内容</TabPanel>
 *   </Tabs>
 *
 *   <Tabs default-value="news" variant="capsule" size="sm">…</Tabs>
 *
 * 面板容器默认不卸载：未选中时保留一个空的、hidden 的容器，页签的 aria-controls 一直有目标。
 */
import { computed, provide, ref, toRef, useId, watch } from "vue";
import { TabsRoot } from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";

const props = withDefaults(
  defineProps<{
    /** 受控的当前页签值；不传时用 defaultValue 自己记。 */
    modelValue?: string;
    /** 非受控时的初始页签。 */
    defaultValue?: string;
    variant?: TabsVariant;
    size?: TabsSize;
  }>(),
  { defaultValue: "", variant: "block", size: "md" },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

/* 受控时以父组件的值为准；非受控时内部记着，统一走同一个 setter */
const [current, setCurrent] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => emit("update:modelValue", next),
});

/*
 * 再次选中同一个页签不重复发事件，和设计规范的受控语义一致。
 * Tab 的指针点击与 Enter / Space 都只走 click，最后统一经过这里；
 * 同一个值不会重复触发父组件的 update:modelValue 监听器。
 */
function select(next: string) {
  if (next === current.value) return;
  setCurrent(next);
}

/* 初始选中的那一块面板不淡入；发生第一次切换之后，所有切过来的面板淡入 */
const initial = current.value;
const switched = ref(false);
watch(current, (next) => {
  if (next !== initial) switched.value = true;
});

/* 页签值可以是任意字符串，拼进 id 之前先换掉不能出现在 IDREF 里的字符 */
const baseId = useId();
function idFor(kind: "tab" | "panel", value: string) {
  return `${baseId}-${kind}-${value.replace(/[^\w-]/g, "_")}`;
}

provide(TABS_CONTEXT, {
  value: current,
  variant: toRef(props, "variant"),
  size: toRef(props, "size"),
  switched: switched as Readonly<typeof switched>,
  select,
  idFor,
});

/* Reka 的根节点额外输出 data-orientation；这里只补自己的变体与尺寸 */
const rootAttrs = computed(() => ({
  "data-variant": props.variant,
  "data-size": props.size,
}));
</script>

<template>
  <!--
    activation-mode="manual"：选中只由 Tab 的 click 决定，焦点移动不切面板。
    方向键在 TabList 里显式 focus + click，和指针、键盘激活走同一条路径。
  -->
  <TabsRoot
    :model-value="current"
    :unmount-on-hide="false"
    orientation="horizontal"
    activation-mode="manual"
    class="ef-tabs"
    v-bind="rootAttrs"
    @update:model-value="select"
  >
    <slot />
  </TabsRoot>
</template>

<style scoped lang="scss">
.ef-tabs {
  display: block;
  min-width: 0;
}
</style>
