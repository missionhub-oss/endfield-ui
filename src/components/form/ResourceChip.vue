<script lang="ts">
/*
 * 公开类型：组件自己的 props + 原生 <span> 的属性面。
 *
 * 运行时只注册 label / size；title、aria-*、data-* 与事件继续经 $attrs
 * 落到唯一的根 span。标题、读屏说明、测试钩子都在公开类型里，TSX / h() 有补全。
 */
import type { HTMLAttributes } from "vue";

/** 24 / 28px 高。 */
export type ResourceChipSize = "sm" | "md";

/** 组件自己的 props；运行时只声明这些。 */
export type ResourceChipOwnProps = {
  /** 给读屏的完整说明，如 “燃料 1,280”。提供后数字本身对辅助技术隐藏。 */
  label?: string;
  size?: ResourceChipSize;
};

/*
 * defineProps 的类型：自有字段放在 ResourceChipOwnProps 里，原生属性用 Vue 的
 * 忽略注释排除在运行时声明之外。不能把自有字段直接写进 extends 导入类型的
 * 接口体——@vue/compiler-sfc 会整段丢掉运行时 props。
 * 公开别名取自这里的 $props，因此 TSX / h() 也能补全 title、aria-* 和 data-*。
 */
interface ResourceChipRuntimeProps
  extends ResourceChipOwnProps,
    /* @vue-ignore */ HTMLAttributes {
  /** 原生 data-* 属性透传到根节点。 */
  [key: `data-${string}`]: unknown;
}

/** 公开类型：自有 props + 原生 span 属性。 */
export type ResourceChipProps = ResourceChipOwnProps &
  HTMLAttributes & {
    /** 原生 data-* 属性。 */
    [key: `data-${string}`]: unknown;
  };

export type ResourceChipSlots = {
  /** 数量，等宽数字。 */
  default?: () => unknown;
  /** 左端圆形底托里的资源图标；SVG、图片或文本字符都行。 */
  icon?: () => unknown;
};
</script>

<script setup lang="ts">
/*
 * 资源胶囊：货币、材料的当前数量——会变的状态，所以是胶囊。
 *
 * 用法：
 *   <ResourceChip label="燃料 1,280">1,280</ResourceChip>
 *   <ResourceChip size="sm" label="矿样 64">
 *     <template #icon><OreIcon /></template>
 *     64
 *   </ResourceChip>
 *   <ResourceChip>12,480</ResourceChip>
 *
 * 本库不带资源图标，由使用方通过 #icon 提供；没有图标时左端留白自己缩。
 * class 与 style 落在根 span 上，默认排版都写成 0 特异性，使用方 class 可以覆盖。
 */
import {
  Comment,
  Fragment,
  Text,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useSlots,
  type VNode,
} from "vue";

withDefaults(defineProps<ResourceChipRuntimeProps>(), { size: "md" });

const slots = useSlots();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

/* 空白文本、注释和空 Fragment 不算图标；非空文本和元素算。参考对文本图标同样渲染底托。 */
function flatten(nodes: VNode[]): VNode[] {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment) continue;
    if (node.type === Text && !String(node.children ?? "").trim()) continue;
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) {
        result.push(...flatten(node.children as VNode[]));
        continue;
      }
      if (typeof node.children === "string" && !node.children.trim()) continue;
    }
    result.push(node);
  }
  return result;
}

/*
 * $slots 不是响应式的：放进 computed 会把第一次“没有图标”的结果缓存死，
 * 父级后来加 #icon 也不出现。每次渲染直接量一次。
 */
function slotHasIcon() {
  return flatten(slots.icon?.() ?? []).length > 0;
}

/*
 * 原生自定义元素读不到 $slots，插槽内容挂载后才搬进出口，所以另量一次真实子节点。
 * 元素或非空文本才算图标；纯空白与注释仍按空槽处理。
 */
const rootRef = ref<HTMLElement | null>(null);
const iconRef = ref<HTMLElement | null>(null);
const domHasIcon = ref(false);

function hasVisibleContent(element: HTMLElement | null) {
  if (!element) return false;
  return Array.from(element.childNodes).some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE &&
        (node.textContent ?? "").trim() !== ""),
  );
}

function syncDomIcon() {
  const next = hasVisibleContent(iconRef.value);
  if (next !== domHasIcon.value) domHasIcon.value = next;
}

let iconObserver: MutationObserver | undefined;

onMounted(() => {
  /* 先量首帧已有内容，再观察晚到或动态替换的插槽 */
  if (!isCustomElement) return;
  syncDomIcon();
  iconObserver = new MutationObserver(syncDomIcon);
  if (rootRef.value) {
    iconObserver.observe(rootRef.value, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
});

onUpdated(() => {
  if (isCustomElement) syncDomIcon();
});

onBeforeUnmount(() => iconObserver?.disconnect());

/* 有图标才缩左内边距；原生入口等量到真实内容后再切换 */
function withIcon() {
  return isCustomElement ? domHasIcon.value : slotHasIcon();
}

/* 原生入口里底托必须保留成插槽出口；普通 Vue 没有图标就不渲染，和参考一致 */
function renderIcon() {
  return isCustomElement || slotHasIcon();
}
</script>

<template>
  <span
    ref="rootRef"
    class="ef-resource-chip"
    :class="[
      `ef-resource-chip--${size}`,
      { 'ef-resource-chip--with-icon': withIcon() },
    ]"
  >
    <span
      v-if="renderIcon()"
      ref="iconRef"
      aria-hidden="true"
      class="ef-resource-chip__icon"
      :class="{ 'is-empty': !withIcon() }"
    >
      <slot name="icon" />
    </span>

    <span
      class="ef-resource-chip__value"
      :aria-hidden="label ? 'true' : undefined"
    >
      <slot />
    </span>

    <span v-if="label" class="ef-resource-chip__sr">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * :where 把默认排版压到 0 特异性：参考把 className 合并在内建类之后，
 * 使用方写 h-8 / bg-* / text-lg / pl-* 时能真的盖过它，不受加载顺序影响。
 */
:where(.ef-resource-chip) {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  border-radius: 9999px;
  background: var(--ef-control);
  font-family: var(--ef-font-tech);
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  color: var(--ef-on-control);
  @include tabular;
}
:where(.ef-resource-chip--sm) {
  height: 1.5rem;
  gap: 0.25rem;
  padding: 0 0.625rem;
  font-size: var(--ef-text-xs);
}
:where(.ef-resource-chip--md) {
  height: 1.75rem;
  gap: 0.375rem;
  padding: 0 0.75rem;
  font-size: var(--ef-text-sm);
}

/*
 * 有图标时左端只留 2 / 4px，让圆形底托自己撑开。
 * 文本图标没有元素子节点，靠 --with-icon；原生入口由脚本量出真实子节点后加类。
 */
:where(.ef-resource-chip--sm.ef-resource-chip--with-icon) {
  padding-left: 0.125rem;
}
:where(.ef-resource-chip--md.ef-resource-chip--with-icon) {
  padding-left: 0.25rem;
}

/* 图标底托：比胶囊略深一点的圆；内建排版同样 0 特异性，使用方有需要可以覆盖 */
:where(.ef-resource-chip__icon) {
  display: inline-flex;
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ef-on-control) 15%, transparent);
}
/*
 * 空插槽整块收掉，左右留白回到对称。
 * 普通 Vue 不渲染底托；原生入口底托是插槽出口必须保留，按量到的内容加 is-empty。
 * 不用 :has(> *) 兜底：文本图标没有元素子节点，会被它一起藏掉。
 * 这条是状态不是默认排版，保留普通特异性，确保一定压过上面的 :where 规则。
 */
.ef-resource-chip__icon.is-empty {
  display: none;
}
:where(.ef-resource-chip__icon) :deep(svg) {
  width: 0.75rem;
  height: 0.75rem;
}

:where(.ef-resource-chip__value) {
  display: block;
}

.ef-resource-chip__sr {
  @include sr-only;
}
</style>
