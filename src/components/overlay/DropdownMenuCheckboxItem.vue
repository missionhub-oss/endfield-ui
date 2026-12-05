<script lang="ts">
/*
 * 菜单里的复选项：能开能关的一项设置，比如“显示缩略图”。
 *
 * 用法：
 *   <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
 *   <DropdownMenuCheckboxItem :model-value="compact" @update:model-value="…">
 *     紧凑行距
 *   </DropdownMenuCheckboxItem>
 *   <DropdownMenuCheckboxItem aria-label="缩略图" data-testid="thumbnails" />
 *
 * 行首是一个小方格，没勾的时候也看得见。默认勾了不关菜单，可以连着改几项。
 * 禁用项仍留在方向键序列里，读屏能读到它但切换不了。
 *
 * 公开类型：自有 props + 原生 div 属性（aria-*、data-*、title、事件等）。
 * 原生属性不进运行时 props，继续经 $attrs 落到条目根节点。
 *
 * 按 Input / Field 的两层写法：defineProps 只收本地自有字段 +
 * 被 @vue-ignore 标记的原生属性面。不要写成 `interface X extends 导入类型`
 * 再补自有字段——@vue/compiler-sfc 会因此整段丢掉运行时 props。
 */
import type { HTMLAttributes } from "vue";

/* 组件自己的 props；运行时只注册这些。 */
type DropdownMenuCheckboxItemOwnProps = {
  /** 受控的勾选状态，可 v-model */
  modelValue?: boolean;
  /** 非受控时的初始勾选状态 */
  defaultChecked?: boolean;
  disabled?: boolean;
  /** 行尾的补充 */
  end?: string | number;
  /** 勾了之后是否关掉菜单。默认不关 */
  closeOnClick?: boolean;
};

/* 参考的原生 div 也接受任意 data-*；Vue 的 HTMLAttributes 默认不含它。 */
type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

/* id / style / onClick 参考里也排除：点击走 select，外层要接管就自己包一层 */
type DropdownMenuCheckboxItemNativeProps = Omit<
  HTMLAttributes,
  "children" | "id" | "style" | "onClick"
> &
  DataAttributes;

/*
 * defineProps 的单一入口：写成别名，而不是“interface 继承导入类型再补自有字段”。
 * 后者会让 @vue/compiler-sfc 丢掉整份运行时 props；单一别名还能被
 * src/props-contract.test.ts 的护栏识别，防止以后被改回去。
 */
type DropdownMenuCheckboxItemDefineProps = DropdownMenuCheckboxItemOwnProps &
  /* @vue-ignore */ DropdownMenuCheckboxItemNativeProps;

/** 公开类型：自有 props + 原生 div 属性，方便 TSX / h() 使用。 */
export type DropdownMenuCheckboxItemProps = DropdownMenuCheckboxItemDefineProps;
</script>

<script setup lang="ts">
/*
 * Reka 的 CheckboxItem 负责 role、aria-checked、data-checked/data-disabled 与选中；
 * as-child 把这些属性交给内层 span，行、方格、标签和行尾都由这里画。
 * 点击监听不交给 Reka 直接透传使用方的 @click：禁用判断必须先于用户处理函数。
 */
import {
  computed,
  getCurrentInstance,
  ref,
  useAttrs,
  useSlots,
} from "vue";
import { DropdownMenuCheckboxItem as RekaDropdownMenuCheckboxItem } from "reka-ui";
import { Check } from "../../icons/Check";
import { useControllableState } from "../../composables/useControllableState";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuCheckboxItemDefineProps>(), {
  /* Boolean prop 缺省会被 Vue 转成 false，这里必须显式保留 undefined 才能区分受控与非受控 */
  modelValue: undefined,
  disabled: false,
  closeOnClick: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const attrs = useAttrs();
const slots = useSlots();

const [checked, setChecked] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultChecked ?? false,
  onChange: (next) => emit("update:modelValue", next),
});

const shouldClose = computed(() => props.closeOnClick);

function onSelect(event: Event) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  if (!shouldClose.value) event.preventDefault();
}

/* 点击从 attrs 里拆出来由这里转交：禁用项连使用方的 @click 也不发 */
function attrsWithoutClick(source: Record<string, unknown>) {
  const { onClick, ...rest } = source;
  return rest;
}

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }

  const listener = attrs.onClick as
    | ((event: MouseEvent) => void)
    | Array<(event: MouseEvent) => void>
    | undefined;
  if (Array.isArray(listener)) listener.forEach((fn) => fn(event));
  else listener?.(event);
}

/*
 * Reka 的 MenuItemImpl 在 disabled 时跳过 focus 分支，不更新面板的 highlightedElement；
 * 方向键停到禁用项后，上一项会一直带 data-highlighted。这里让高亮跟焦点走：
 * 失焦立即摘掉，禁用项获焦也得到同一块键盘底。
 */
const isFocused = ref(false);
/* 指针悬停在禁用项上：Reka 会把焦点交回面板，这里只补视觉上的同一块底 */
const isHovered = ref(false);

function onFocus() {
  isFocused.value = true;
}

function onBlur() {
  isFocused.value = false;
}

function onPointerMove(event: PointerEvent) {
  if (!props.disabled || event.pointerType === "touch") return;
  isHovered.value = true;
}

function onPointerLeave() {
  isHovered.value = false;
}

const isHighlighted = computed(
  () => isFocused.value || (props.disabled && isHovered.value),
);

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

/*
 * 禁用项获焦后按 Enter / 空格，Reka 的 MenuItem.onKeydown 会直接 return，
 * 空格仍会滚动菜单；参考对非 Tab 键都阻止默认行为。
 */
function onDisabledKeydown(event: KeyboardEvent) {
  if (!props.disabled) return;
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
  <RekaDropdownMenuCheckboxItem
    v-slot="{ checked: isChecked }"
    v-bind="attrsWithoutClick($attrs)"
    as-child
    :model-value="checked"
    :disabled="disabled"
    @update:model-value="setChecked"
    @select="onSelect"
  >
    <span
      class="ef-menu-item ef-menu-item--check"
      :data-checked="isChecked ? '' : undefined"
      :data-unchecked="isChecked ? undefined : ''"
      :data-highlighted="isHighlighted ? '' : undefined"
      @focus="onFocus"
      @blur="onBlur"
      @pointermove="onPointerMove"
      @pointerleave="onPointerLeave"
      @click="handleClick"
      @keydown="onNavKeydown"
    >
      <!--
        定位盒是参考里唯一额外带 data-checked 的后代；内层方格不再重复，
        半透明涂底因此只叠一次。
      -->
      <span
        class="ef-menu-item__check"
        :data-checked="isChecked ? '' : undefined"
        aria-hidden="true"
      >
        <span class="ef-menu-item__check-box">
          <Check v-if="isChecked" :size="10" :stroke-width="4" />
        </span>
      </span>
      <span class="ef-menu-item__label"><slot /></span>
      <span v-if="showEnd" class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </span>
  </RekaDropdownMenuCheckboxItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/*
 * Reka 的复选项默认渲染成 div；这里把类画在里面包着的 span 上，
 * 面板的 data-state 仍然由 Reka 写在外层。
 * :where 把默认值压到 0 优先级，使用方的 px-* / min-h-* / text-* 能盖过它；
 * 不再补 width:100%，根 span 的 display:flex 已经是块级、默认撑满整行。
 */
:where(.ef-menu-item) {
  @include menu-item;
}

.ef-menu-item__check {
  display: inline-flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.ef-menu-item__check-box {
  @include menu-check;
}

.ef-menu-item__check[data-checked] .ef-menu-item__check-box {
  @include menu-check-checked;
}

/* 祖先上有 data-choice="diamond" 时换成菱形；已选是实心的、不画对勾 */
[data-choice="diamond"] .ef-menu-item__check-box {
  width: 0.75rem;
  height: 0.75rem;
  rotate: 45deg;
}

[data-choice="diamond"] .ef-menu-item__check-box svg {
  display: none;
}

[data-choice="diamond"] .ef-menu-item__check[data-checked] .ef-menu-item__check-box {
  background: var(--ef-surface-inverse);
  border-color: var(--ef-surface-inverse);
}

/*
 * 菱形规则（0,5,0）排在 menu-check-checked 的高对比分支之后，会把系统色改回
 * surface-inverse；高对比模式里这个色被换成 Canvas，已选菱形会和未选一样空。
 * 这里按参考 forced-colors 变体的位置补回 Highlight，放在菱形规则之后。
 */
@media (forced-colors: active) {
  [data-choice="diamond"] .ef-menu-item__check[data-checked] .ef-menu-item__check-box {
    background: Highlight;
    border-color: Highlight;
    color: HighlightText;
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
  line-height: 1.25; /* 参考 text-xs 的行高；折行时每行 15px，不继承 1.4 */

  &:empty {
    display: none;
  }
}

/* 禁用时方格也压成灰色；菱形已选保持实心 */
.ef-menu-item[data-disabled] .ef-menu-item__check-box {
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-disabled);
}

.ef-menu-item[data-disabled] [data-choice="diamond"] .ef-menu-item__check[data-checked] .ef-menu-item__check-box,
[data-choice="diamond"] .ef-menu-item[data-disabled] .ef-menu-item__check[data-checked] .ef-menu-item__check-box {
  background: var(--ef-ink-disabled);
  border-color: var(--ef-ink-disabled);

  @media (forced-colors: active) {
    background: GrayText;
    border-color: GrayText;
  }
}
</style>
