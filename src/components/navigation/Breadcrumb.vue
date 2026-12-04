<script lang="ts">
/* 公开类型：使用方不用再声明一遍这些名字。 */
export type BreadcrumbProps = {
  /** 最多显示几项；超出时保留首项和靠后的几项，中间折叠成 …。不传则全部显示。 */
  maxItems?: number;
  /** 折叠按钮的可访问名称。 */
  expandLabel?: string;
};
</script>

<script setup lang="ts">
/*
 * 面包屑：一条层级路径，双斜杠起头、单斜杠分隔。
 *
 * 用法：
 *   <Breadcrumb>
 *     <BreadcrumbItem href="/archive">档案</BreadcrumbItem>
 *     <BreadcrumbItem current>详情</BreadcrumbItem>
 *   </Breadcrumb>
 *
 *   <Breadcrumb :max-items="3">…</Breadcrumb>
 *
 * 超出 maxItems 时保留首项和靠后的几项，中间收成 …；点击展开全部，
 * 焦点交给第一个刚露出来的链接，键盘用户不会掉回页面开头。
 */
import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  computed,
  defineComponent,
  h,
  nextTick,
  ref,
  useAttrs,
  useSlots,
  type PropType,
  type VNode,
} from "vue";

const props = withDefaults(defineProps<BreadcrumbProps>(), {
  expandLabel: "显示完整路径",
});

defineOptions({ inheritAttrs: false });

const slots = useSlots();
const attrs = useAttrs();
const listRef = ref<HTMLOListElement | null>(null);
const expanded = ref(false);

/* 原生 aria-label 照常透传；没给时用默认名称 */
const label = computed(() => (attrs["aria-label"] as string | undefined) ?? "面包屑");

/* 空白文本、注释和 v-for 产生的 Fragment 都不是一项，先拆平 */
function flatten(nodes: VNode[]): VNode[] {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment) continue;
    if (node.type === Text && !String(node.children ?? "").trim()) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      result.push(...flatten(node.children as VNode[]));
      continue;
    }
    result.push(node);
  }
  return result;
}

/* 给没有 key 的项补一个稳定的 key：折叠前后都按原顺序认人 */
function keyed(nodes: VNode[]): VNode[] {
  return nodes.map((node, index) =>
    node.key == null ? cloneVNode(node, { key: `ef-breadcrumb-${index}` }) : node,
  );
}

/**
 * 在渲染函数里取插槽，才能让插槽内容的响应式依赖被正确收集。
 * 折叠时：首项 + … + 最后 maxItems-1 项。
 */
function buildNodes(): VNode[] {
  const items = keyed(flatten(slots.default?.() ?? []));
  const max = props.maxItems;
  const collapsed =
    !expanded.value &&
    max !== undefined &&
    max >= 2 &&
    items.length > max;
  if (!collapsed) return items;

  const ellipsis = h(
    "li",
    {
      key: "ef-breadcrumb-ellipsis",
      class: "ef-breadcrumb__item ef-breadcrumb__item--ellipsis",
    },
    [
      h(
        "span",
        { class: "ef-breadcrumb__separator", "aria-hidden": "true" },
        "/",
      ),
      h(
        "button",
        {
          type: "button",
          class: "ef-breadcrumb__expand",
          "aria-label": props.expandLabel,
          "aria-expanded": "false",
          onClick: expand,
        },
        "…",
      ),
    ],
  );

  return [items[0]!, ellipsis, ...items.slice(items.length - (max - 1))];
}

/* 展开后折叠按钮消失，把焦点交给第一个刚露出来的链接或按钮 */
async function expand() {
  expanded.value = true;
  await nextTick();
  listRef.value
    ?.querySelector<HTMLElement>("li:nth-child(2) a, li:nth-child(2) button")
    ?.focus();
}

/*
 * 把切好的 vnode 数组原样放进 <ol>。这些 vnode 在父组件的渲染里创建，
 * 作用域样式和组件身份都不会丢；这里只负责占一个位置。
 */
const BreadcrumbNodes = defineComponent({
  name: "BreadcrumbNodes",
  props: {
    nodes: { type: Array as PropType<VNode[]>, required: true },
  },
  setup(track) {
    return () => track.nodes;
  },
});
</script>

<template>
  <nav v-bind="$attrs" :aria-label="label" class="ef-breadcrumb">
    <span class="ef-breadcrumb__root" aria-hidden="true">//</span>
    <ol ref="listRef" class="ef-breadcrumb__list">
      <BreadcrumbNodes :nodes="buildNodes()" />
    </ol>
  </nav>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-breadcrumb {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
  font-size: var(--ef-text-sm);
  /* 参考 text-sm 的字号行高是 14px / 1.4，重置里的 1.5 会让整条路径偏高 */
  line-height: 1.4;
}

.ef-breadcrumb__root {
  flex-shrink: 0;
  color: var(--ef-ink-tertiary);
}

.ef-breadcrumb__list {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  min-width: 0;
  column-gap: 0.5rem;
  row-gap: 0.25rem;
}

/* 折叠出来的那一项和 BreadcrumbItem 的根同一套排法 */
.ef-breadcrumb__item {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
}

/* 参考里省略号那一项用居中，按钮的行盒不会把斜杠顶偏 */
.ef-breadcrumb__item--ellipsis {
  align-items: center;
}

.ef-breadcrumb__separator {
  color: var(--ef-ink-tertiary);
}

.ef-breadcrumb__expand {
  padding-inline: 0.25rem;
  color: var(--ef-ink-secondary);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  &:hover {
    color: var(--ef-ink);
  }
}

/* 高对比模式下斜杠是装饰，但得看得见；展开钮补一圈系统线 */
@media (forced-colors: active) {
  .ef-breadcrumb__root,
  .ef-breadcrumb__separator {
    color: CanvasText;
  }

  .ef-breadcrumb__expand {
    border: 1px solid ButtonText;
  }
}
</style>
