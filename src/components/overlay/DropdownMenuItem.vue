<script lang="ts">
/*
 * 菜单里的一个操作；传 href 或 as 就是一个链接。
 *
 * 用法：
 *   <DropdownMenuItem>
 *     <template #icon-start><Plus /></template>
 *     复制一份
 *   </DropdownMenuItem>
 *   <DropdownMenuItem end="L">锁定</DropdownMenuItem>
 *   <DropdownMenuItem href="#detail" :close-on-click="false">查看详情</DropdownMenuItem>
 *   <DropdownMenuItem tone="danger">销毁</DropdownMenuItem>
 *
 * 危险项放在最后并和其他项隔开。禁用项留在方向键序列里，读屏能读到它但激活不了；
 * href / as 的链接项没有禁用态——参考实现里链接照常可点。
 */
export type DropdownMenuItemTone = "neutral" | "danger";

export type DropdownMenuItemProps = {
  /** danger 用于删除一类的操作：文字变红，放在最后并和其他项隔开 */
  tone?: DropdownMenuItemTone;
  /** 行尾的补充：快捷键、计数。也可以用 #end 插槽 */
  end?: string | number;
  /** 不可用：方向键走得到、读屏读得到，但点击、回车、空格都不执行。链接项不适用 */
  disabled?: boolean;
  /** 点了之后是否关掉菜单。操作项默认关，链接项默认不关 */
  closeOnClick?: boolean;
  /** 传了就渲染成链接 */
  href?: string;
  target?: string;
  rel?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理 */
  as?: string | Component;
};
</script>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  useAttrs,
  useSlots,
  type Component,
} from "vue";
import { DropdownMenuItem as RekaDropdownMenuItem } from "reka-ui";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuItemProps>(), {
  tone: "neutral",
  disabled: false,
  closeOnClick: undefined,
});

const attrs = useAttrs();
const slots = useSlots();

const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const tag = computed(() => props.as ?? (props.href !== undefined ? "a" : "div"));

/* 链接项的 disabled 不参与语义：参考里链接始终可点，也始终在键盘序列里 */
const itemDisabled = computed(() => props.disabled && !isLink.value);

/* 操作项默认关了菜单；链接项默认不关，让用户还能继续看 */
const shouldClose = computed(() => props.closeOnClick ?? !isLink.value);

/*
 * 有内容才生成图标 / 行尾的包裹节点，和参考一致；原生自定义元素读不到 $slots，
 * 那边照旧留着容器，由样式里的 :empty 收口。
 */
/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);
const showIcon = computed(() => Boolean(slots["icon-start"]) || isCustomElement);
const showEnd = computed(
  () =>
    Boolean(slots.end) ||
    (props.end !== undefined && props.end !== null && props.end !== "") ||
    isCustomElement,
);

function onSelect(event: Event) {
  /* 禁用项不执行、也不关菜单 */
  if (itemDisabled.value) {
    event.preventDefault();
    return;
  }
  if (!shouldClose.value) event.preventDefault();
}

/*
 * 禁用时连使用方绑在项上的 @click 也不发。点击监听不交给 Reka，改由这里转交，
 * 这样禁用判断一定在用户处理函数之前。
 */
function handleClick(event: MouseEvent) {
  if (itemDisabled.value) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  const listener = attrs.onClick as
    | ((event: MouseEvent) => void)
    | Array<(event: MouseEvent) => void>
    | undefined;
  if (Array.isArray(listener)) listener.forEach((fn) => fn(event));
  else listener?.(event);
}

function attrsWithoutClick(source: Record<string, unknown>) {
  const { onClick, ...rest } = source;
  return rest;
}

/*
 * Reka 的方向键候选排除了 [data-disabled]，参考却要求禁用项也走得到（读屏要读到它）。
 * 只在 Reka 会跳过禁用项的那一步接管：下一项是禁用的，或当前项自己就是禁用的。
 * 其余情况仍交给 Reka，循环/子菜单收边这些规则不用在这里重写。
 */
function onNavKeydown(event: KeyboardEvent) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  const current = event.currentTarget as HTMLElement;
  const content = current.closest("[data-reka-menu-content]");
  if (!content) return;

  /* 只数本面板的项：子菜单里留着的项不算 */
  const items = Array.from(
    content.querySelectorAll<HTMLElement>("[data-reka-collection-item]"),
  ).filter((item) => item.closest("[data-reka-menu-content]") === content);
  const index = items.indexOf(current);
  if (index === -1) return;

  const next = items[index + (event.key === "ArrowDown" ? 1 : -1)];
  const currentDisabled = current.hasAttribute("data-disabled");
  if (!next || (!next.hasAttribute("data-disabled") && !currentDisabled)) return;

  event.preventDefault();
  event.stopPropagation();
  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
}
</script>

<template>
  <RekaDropdownMenuItem
    v-bind="attrsWithoutClick($attrs)"
    as-child
    @select="onSelect"
  >
    <component
      :is="tag"
      class="ef-menu-item"
      :data-tone="tone"
      :data-disabled="itemDisabled ? '' : undefined"
      :aria-disabled="itemDisabled ? 'true' : undefined"
      :href="isLink ? href : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
      @click="handleClick"
      @keydown="onNavKeydown"
    >
      <span v-if="showIcon" class="ef-menu-item__icon" aria-hidden="true">
        <slot name="icon-start" />
      </span>
      <span class="ef-menu-item__label"><slot /></span>
      <span v-if="showEnd" class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </component>
  </RekaDropdownMenuItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/*
 * 危险色写在 mixin 前面：禁用项的 [data-disabled] 和它同优先级，
 * 放在后面才能像参考一样把危险红压回禁用灰。
 */
.ef-menu-item[data-tone="danger"] {
  color: var(--ef-danger);
}

.ef-menu-item {
  @include menu-item;
}

.ef-menu-item__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;

  &:empty {
    display: none;
  }

  :deep(svg) {
    width: 1rem;
    height: 1rem;
  }
}

.ef-menu-item__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ef-menu-item__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-left: 1rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);

  &:empty {
    display: none;
  }
}
</style>
