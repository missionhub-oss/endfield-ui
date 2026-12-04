<script lang="ts">
/*
 * 菜单里的复选项：能开能关的一项设置，比如“显示缩略图”。
 *
 * 用法：
 *   <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
 *   <DropdownMenuCheckboxItem :model-value="compact" @update:model-value="…">
 *     紧凑行距
 *   </DropdownMenuCheckboxItem>
 *
 * 行首是一个小方格，没勾的时候也看得见。默认勾了不关菜单，可以连着改几项。
 * 禁用项仍留在方向键序列里，读屏能读到它但切换不了。
 */
export type DropdownMenuCheckboxItemProps = {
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
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { DropdownMenuCheckboxItem as RekaDropdownMenuCheckboxItem } from "reka-ui";
import { Check } from "../../icons/Check";
import { useControllableState } from "../../composables/useControllableState";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuCheckboxItemProps>(), {
  /* Boolean prop 缺省会被 Vue 转成 false，这里必须显式保留 undefined 才能区分受控与非受控 */
  modelValue: undefined,
  disabled: false,
  closeOnClick: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const [checked, setChecked] = useControllableState({
  value: () => props.modelValue,
  defaultValue: props.defaultChecked ?? false,
  onChange: (next) => emit("update:modelValue", next),
});

const shouldClose = computed(() => props.closeOnClick);

function onSelect(event: Event) {
  if (!shouldClose.value) event.preventDefault();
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

  event.preventDefault();
  event.stopPropagation();
  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
}
</script>

<template>
  <RekaDropdownMenuCheckboxItem
    v-slot="{ checked: isChecked }"
    v-bind="$attrs"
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
      :data-highlighted="isFocused ? '' : undefined"
      @focus="onFocus"
      @blur="onBlur"
      @keydown="onNavKeydown"
    >
      <!-- 条目根输出 checked / unchecked；定位盒和方块各保留一份 data-checked，旧选择器仍可命中 -->
      <span
        class="ef-menu-item__check"
        :data-checked="isChecked ? '' : undefined"
        aria-hidden="true"
      >
        <span class="ef-menu-item__check-box" :data-checked="isChecked ? '' : undefined">
          <Check v-if="isChecked" :size="10" :stroke-width="4" />
        </span>
      </span>
      <span class="ef-menu-item__label"><slot /></span>
      <span class="ef-menu-item__end">
        <slot name="end">{{ end }}</slot>
      </span>
    </span>
  </RekaDropdownMenuCheckboxItem>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/*
 * Reka 的复选项默认渲染成 div；这里把类画在里面包着的 span 上，
 * 面板的 data-state / data-disabled 仍然由 Reka 写在外层。
 * :where 把默认值压到 0 优先级，使用方的 px-* / min-h-* / text-* 能盖过它。
 */
:where(.ef-menu-item) {
  @include menu-item;
}

.ef-menu-item--check {
  width: 100%;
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
