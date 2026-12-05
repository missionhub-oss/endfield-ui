<script lang="ts">
/*
 * 单选菜单里的一个选项。当前项整行高亮，行尾仍可放补充。
 *
 * 用法：
 *   <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
 *   <DropdownMenuRadioItem value="name" end="N">按名称</DropdownMenuRadioItem>
 *   <DropdownMenuRadioItem value="zh" aria-label="简体中文" data-testid="lang-zh" />
 *
 * 禁用项仍留在方向键序列里，读屏能读到它但激活不了。
 *
 * 公开类型：自有 props + 原生 div 属性（aria-*、data-*、title、事件等）。
 * 原生属性不进运行时 props，继续经 $attrs 落到选项根节点。
 * 按 Input / Field 的两层写法，避免 `interface extends 导入类型` 丢掉运行时 props。
 */
import type { HTMLAttributes } from "vue";

/* 组件自己的 props；运行时只注册这些。 */
type DropdownMenuRadioItemOwnProps = {
  value: string;
  /** 不可用：方向键走得到、读屏读得到，但点击、回车、空格都不会选中 */
  disabled?: boolean;
  /** 行尾的补充：快捷键、计数。也可以用 #end 插槽 */
  end?: string | number;
  /** 选了之后是否关掉菜单，默认关 */
  closeOnClick?: boolean;
};

/* 参考的原生 div 也接受任意 data-*；Vue 的 HTMLAttributes 默认不含它。 */
type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

/* id / style / onClick 参考里也排除：点击走 select，外层要接管就自己包一层 */
type DropdownMenuRadioItemNativeProps = Omit<
  HTMLAttributes,
  "children" | "id" | "style" | "onClick"
> &
  DataAttributes;

type DropdownMenuRadioItemDefineProps = DropdownMenuRadioItemOwnProps &
  /* @vue-ignore */ DropdownMenuRadioItemNativeProps;

/** 公开类型：自有 props + 原生 div 属性，方便 TSX / h() 使用。 */
export type DropdownMenuRadioItemProps = DropdownMenuRadioItemDefineProps;
</script>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  inject,
  ref,
  useAttrs,
  useSlots,
} from "vue";
import { DropdownMenuRadioItem as RekaDropdownMenuRadioItem } from "reka-ui";
import {
  MENU_RADIO_DISABLED_KEY,
  MENU_VARIANT_KEY,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuRadioItemDefineProps>(), {
  disabled: false,
  closeOnClick: true,
});

const attrs = useAttrs();
const slots = useSlots();
const variant = inject(MENU_VARIANT_KEY, computed(() => "plain" as const));
const groupDisabled = inject(MENU_RADIO_DISABLED_KEY, computed(() => false));
const isDisabled = computed(() => props.disabled || groupDisabled.value);

/*
 * 有内容才生成行尾的包裹节点，和参考一致；原生自定义元素读不到 $slots，
 * 那边照旧留着容器，由样式里的 :empty 收口。
 */
/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);
const showEnd = computed(
  () =>
    isCustomElement ||
    Boolean(slots.end) ||
    (props.end !== undefined && props.end !== null && props.end !== ""),
);

/* 点击由这里转交：禁用判断必须在使用方的 @click 之前 */
function attrsWithoutClick(source: Record<string, unknown>) {
  const { onClick, ...rest } = source;
  return rest;
}

function handleClick(event: MouseEvent) {
  if (!isDisabled.value) {
    const listener = attrs.onClick as
      | ((event: MouseEvent) => void)
      | Array<(event: MouseEvent) => void>
      | undefined;
    if (Array.isArray(listener)) listener.forEach((fn) => fn(event));
    else listener?.(event);
    return;
  }
  event.preventDefault();
}

/*
 * Reka 的 MenuItemImpl 在 disabled 时跳过 focus 分支，不更新面板的 highlightedElement；
 * 方向键停到禁用项后，上一项会一直带 data-highlighted。这里让高亮跟焦点走：
 * 失焦立即摘掉，禁用项获焦也得到同一块键盘底。
 */
const isFocused = ref(false);

function onFocus() {
  isFocused.value = true;
}

function onBlur() {
  isFocused.value = false;
}

function onSelect(event: Event) {
  if (!props.closeOnClick) event.preventDefault();
}

/* 禁用项获焦后按 Enter / 空格：Reka 直接 return，空格会滚动菜单，参考会阻止 */
function onDisabledKeydown(event: KeyboardEvent) {
  if (!isDisabled.value) return;
  if (event.key !== " " && event.key !== "Enter") return;
  event.preventDefault();
}

/*
 * Reka 的方向键候选排除了 [data-disabled]，参考却要求禁用项也走得到（读屏要读到它）。
 * 只在 Reka 会漏掉禁用项的那一步接管：下一项是禁用的，或当前项自己就是禁用的。
 * 其余情况仍交给 Reka，循环/子菜单收边这些规则不用在这里重写。
 */
function onNavKeydown(event: KeyboardEvent) {
  if (
    event.key !== "ArrowDown" &&
    event.key !== "ArrowUp" &&
    event.key !== "Home" &&
    event.key !== "End"
  ) {
    onDisabledKeydown(event);
    return;
  }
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

  let next: HTMLElement | undefined;
  if (event.key === "Home") next = items[0];
  else if (event.key === "End") next = items.at(-1);
  else {
    const step = event.key === "ArrowDown" ? 1 : -1;
    next = items[(index + step + items.length) % items.length];
  }
  if (!next) return;

  const currentDisabled = current.hasAttribute("data-disabled");
  const nextDisabled = next.hasAttribute("data-disabled");
  if (!currentDisabled && !nextDisabled) return;

  /*
   * 只写到事件被处理为止：祖先的 keydown（使用方的快捷键、统计）照常能收到，
   * 参考的菜单导航也不在选项上 stopPropagation。
   */
  event.preventDefault();
  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
}
</script>

<template>
  <RekaDropdownMenuRadioItem
    v-slot="{ checked }"
    v-bind="attrsWithoutClick($attrs)"
    as-child
    :value="value"
    :disabled="isDisabled"
    @select="onSelect"
  >
    <span
      class="ef-menu-item"
      :class="{
        'is-current': checked && variant === 'plain',
        'is-current-strong': checked && variant === 'strong',
      }"
      :data-checked="checked ? '' : undefined"
      :data-unchecked="checked ? undefined : ''"
      :data-highlighted="isFocused ? '' : undefined"
      @focus="onFocus"
      @blur="onBlur"
      @click="handleClick"
      @keydown="onNavKeydown"
    >
      <span class="ef-menu-item__label"><slot /></span>
      <span v-if="showEnd" class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </span>
  </RekaDropdownMenuRadioItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/* 基础排版用零特异性的 :where 包住，使用方的 class 能像参考的 className 一样覆盖 */
:where(.ef-menu-item) {
  @include menu-item;
}

/*
 * 当前项状态也压进 :where：参考用 cn() + tailwind-merge 让使用方的
 * bg-* / font-* / text-* 替换当前项类，这里用零特异性达到同样效果。
 */
:where(.ef-menu-item.is-current) {
  @include menu-item-current;
}

:where(.ef-menu-item.is-current-strong) {
  @include menu-item-current-strong;
}

/*
 * 基础 mixin 的 [data-highlighted] 带 scoped 属性后是 0,2,0；当前项被键盘或指针
 * 经过时仍要保留自己的底。这里只守高亮态，非高亮态仍由零特异性的当前项类接管。
 */
:where(.ef-menu-item.is-current)[data-highlighted] {
  background: var(--ef-surface-muted);
}

:where(.ef-menu-item.is-current-strong)[data-highlighted] {
  background: var(--ef-action);
}

/* 禁用优先于 strong 当前项的文字色：参考里 data-disabled 排在 text-on-action 之后 */
.ef-menu-item.is-current-strong[data-disabled] {
  color: var(--ef-ink-disabled);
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
  line-height: 1.25; /* 参考 text-xs 的行高；折行时每行 15px，不继承 1.4 */

  &:empty {
    display: none;
  }
}
</style>
