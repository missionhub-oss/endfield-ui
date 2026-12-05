<script lang="ts">
/*
 * 子菜单：菜单里的一行，停留或按 → 时在侧边展开另一块面板。
 *
 * 用法：
 *   <DropdownMenuSub label="导出为">
 *     <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
 *     <DropdownMenuItem>纯文本</DropdownMenuItem>
 *   </DropdownMenuSub>
 *
 *   <DropdownMenuSub label="导出为" :icon-start="Share">…</DropdownMenuSub>
 *
 * 只做一层，不要在子菜单里再套子菜单。Esc 只收起这一级，主菜单留着；
 * 禁用行仍会进入方向键的候选，读屏通过 aria-disabled 知道它不可用。
 *
 * 公开类型：自有 props + 原生 div 属性（aria-*、data-*、title 等），运行时
 * 这些属性继续经 $attrs 落到子面板根节点。按 Input / Field 的两层写法，
 * 避免 `interface extends 导入类型` 丢掉运行时 props。
 */
import type { Component, HTMLAttributes } from "vue";

/* 组件自己的 props；运行时只注册这些。 */
type DropdownMenuSubOwnProps = {
  /** 这一行的文字 */
  label?: string;
  /** 文字左侧的图标组件，也可以用 #icon-start 插槽 */
  iconStart?: Component | null;
  /** 这一行不可用；方向键仍然走得到 */
  disabled?: boolean;
};

/* 参考的原生 div 也接受任意 data-*；Vue 的 HTMLAttributes 默认不含它。 */
type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

type DropdownMenuSubNativeProps = Omit<
  HTMLAttributes,
  "children" | "id" | "style" | "onClick"
> &
  DataAttributes;

type DropdownMenuSubDefineProps = DropdownMenuSubOwnProps &
  /* @vue-ignore */ DropdownMenuSubNativeProps;

/** 公开类型：自有 props + 原生 div 属性，方便 TSX / h() 使用。 */
export type DropdownMenuSubProps = DropdownMenuSubDefineProps;
</script>

<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import {
  DropdownMenuPortal as RekaDropdownMenuPortal,
  DropdownMenuSub as RekaDropdownMenuSub,
  DropdownMenuSubContent as RekaDropdownMenuSubContent,
  DropdownMenuSubTrigger as RekaDropdownMenuSubTrigger,
} from "reka-ui";
import { TriangleRight } from "../../icons/TriangleRight";
import {
  MENU_VARIANT_KEY,
  elementOf,
  useOverlayScope,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownMenuSubDefineProps>(), {
  disabled: false,
});

const variant = inject(MENU_VARIANT_KEY, computed(() => "plain" as const));

/* 子面板挂在 body 下：从这一行往上找，能找到主面板带着的主题 */
const subTriggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(subTriggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);

/* 开关自己拿着：Esc 才能只收这一级，禁用时也能拒绝展开 */
const subOpen = ref(false);

function onSubOpenChange(next: boolean) {
  if (next && props.disabled) return;
  subOpen.value = next;
}

/* 每次展开前重新取主题和 data-choice：主菜单开着时切了主题也能跟上 */
watch(subOpen, (open) => {
  if (open) sync();
});

/*
 * Reka 的 MenuItemImpl 在 disabled 时跳过 focus 分支，不写面板的 highlightedElement，
 * 触发行因此只剩焦点环、没有参考那层 5% 底。这里让高亮跟焦点走，禁用行也补上。
 */
const isFocused = ref(false);

function onFocus() {
  isFocused.value = true;
}

function onBlur() {
  isFocused.value = false;
}

let subContentEl: HTMLElement | null = null;

function focusTrigger() {
  nextTick(() => elementOf(subTriggerRef.value)?.focus({ preventScroll: true }));
}

function closeSub() {
  if (!subOpen.value) return;
  subOpen.value = false;
  focusTrigger();
}

/*
 * 参考里 Esc 只退一级；Reka 默认会关掉整棵菜单。
 * 监听放在冒泡阶段（挂在子面板内容上，不是捕获）：子项和使用方绑在里面的
 * keydown 先收到事件，事件冒到这里时拦下（preventDefault），window 上 Reka
 * 的关闭监听看到已处理就不再关主菜单。使用方处理过的不再抢。
 */
function onSubEscape(event: KeyboardEvent) {
  if (event.key !== "Escape" || !subOpen.value) return;
  if (event.defaultPrevented) return;
  event.preventDefault();
  closeSub();
}

/* 子面板在 Presence 里晚于这一层挂载；触发行上的 aria-controls 指向面板 id */
function bindSubContent() {
  if (!subOpen.value) return;
  const trigger = elementOf(subTriggerRef.value);
  const id = trigger?.getAttribute("aria-controls");
  const el = id ? document.getElementById(id) : null;
  if (el === subContentEl) return;
  subContentEl?.removeEventListener("keydown", onSubEscape);
  subContentEl = el;
  subContentEl?.addEventListener("keydown", onSubEscape);
}

watch(subOpen, (open) => {
  if (!open) {
    subContentEl?.removeEventListener("keydown", onSubEscape);
    subContentEl = null;
    return;
  }
  nextTick(bindSubContent);
});

onBeforeUnmount(() => {
  subContentEl?.removeEventListener("keydown", onSubEscape);
  subContentEl = null;
});

/* 动态禁用：已经展开的子面板跟着收起来，焦点回到这一行 */
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) closeSub();
  },
);
</script>

<template>
  <RekaDropdownMenuSub :open="subOpen" @update:open="onSubOpenChange">
    <RekaDropdownMenuSubTrigger ref="subTriggerRef" as-child :disabled="disabled">
      <span
        class="ef-menu-item ef-menu-item--sub"
        :data-popup-open="subOpen ? '' : undefined"
        :data-highlighted="isFocused ? '' : undefined"
        @focus="onFocus"
        @blur="onBlur"
      >
        <span class="ef-menu-item__icon" aria-hidden="true">
          <slot name="icon-start">
            <component :is="iconStart" v-if="iconStart" />
          </slot>
        </span>
        <span class="ef-menu-item__label"><slot name="label">{{ label }}</slot></span>
        <span class="ef-menu-item__arrow" aria-hidden="true">
          <TriangleRight :size="10" />
        </span>
      </span>
    </RekaDropdownMenuSubTrigger>

    <RekaDropdownMenuPortal>
      <RekaDropdownMenuSubContent
        v-bind="$attrs"
        class="ef-menu ef-menu--sub"
        :side-offset="2"
        :align-offset="-5"
        :collision-padding="5"
        loop
        :data-variant="variant"
        :data-theme="variant === 'strong' ? 'dark' : theme"
        :data-choice="choice"
      >
        <slot />
      </RekaDropdownMenuSubContent>
    </RekaDropdownMenuPortal>
  </RekaDropdownMenuSub>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/*
 * 子面板的边框、底色、黄条、尺寸与开合动效都在共享 _overlay-roots.scss 里；
 * 面板根经 Teleport 后不带本组件的 data-v，写在这里也命中不了，故不再重复。
 */
.ef-menu-item {
  @include menu-item;
}

/* 子面板开着的时候这一行保持高亮：看得出面板是从哪一行出来的 */
.ef-menu-item[data-state="open"],
.ef-menu-item[data-popup-open] {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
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

.ef-menu-item__arrow {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-left: 1rem;
  color: var(--ef-ink-secondary);
}
</style>
