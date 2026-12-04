<script lang="ts">
/*
 * 展开条：从一个图标按钮旁边拉开的一条横排操作，比如分享的几个去处。
 *
 * 用法：
 *   <FlyoutBar aria-label="分享">
 *     <template #trigger>
 *       <IconButton variant="inverse" aria-label="分享"><ShareIcon /></IconButton>
 *     </template>
 *     <FlyoutBarItem aria-label="复制链接"><LinkIcon /></FlyoutBarItem>
 *     <FlyoutBarItem aria-label="打印" disabled><PrintIcon /></FlyoutBarItem>
 *   </FlyoutBar>
 *
 * 语义和键盘都是横向菜单：左右方向键移动、回车选择、Esc 关闭。
 * 选项多于六个、或者要文字才看得懂时，用 DropdownMenu。
 */
export type FlyoutBarSide = "right" | "left";

export type FlyoutBarProps = {
  /** 展开在触发按钮的哪一侧。默认 right */
  side?: FlyoutBarSide;
  /** 横条的可访问名称；不传时读触发按钮的 aria-label */
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  provide,
  ref,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
} from "vue";
import {
  DialogContent,
  DialogDescription,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  RovingFocusGroup,
  VisuallyHidden,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import {
  FLYOUT_CONTEXT_KEY,
  elementOf,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FlyoutBarProps>(), {
  side: "right",
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

function close() {
  setOpen(false);
}

/* 项只负责“点了关不关”；关闭动作由这一层统一提供 */
provide(FLYOUT_CONTEXT_KEY, { close });

const triggerRef = ref<ComponentPublicInstance | null>(null);
const panelRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));

/* 普通定位：量触发按钮的矩形，贴边画一条、按高度对齐 */
const position = ref({ top: 0, left: 0, height: 40 });
const positionStyle = computed<CSSProperties>(() => ({
  top: `${position.value.top}px`,
  left: `${position.value.left}px`,
  height: `${position.value.height}px`,
}));

const anchorLabel = ref<string | undefined>();
const label = computed(() => props.label ?? anchorLabel.value);

function updatePosition() {
  const el = anchor.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  position.value = {
    top: rect.top + rect.height / 2,
    left: props.side === "right" ? rect.right : rect.left,
    height: Math.max(rect.height, 40),
  };
  const named = el.querySelector("[aria-label]") ?? el;
  anchorLabel.value = named.getAttribute("aria-label") ?? undefined;
}

function bindPosition() {
  window.addEventListener("resize", updatePosition);
  window.addEventListener("scroll", updatePosition, true);
}

function unbindPosition() {
  window.removeEventListener("resize", updatePosition);
  window.removeEventListener("scroll", updatePosition, true);
}

/* 打开后再量：触发按钮可能刚刚才被布局出来 */
watch(
  open,
  async (next) => {
    if (!next) {
      unbindPosition();
      return;
    }
    await nextTick();
    updatePosition();
    bindPosition();
  },
  { immediate: true },
);

onBeforeUnmount(unbindPosition);

/* 打开时焦点落在第一个可用项，和菜单一致 */
function onOpenAutoFocus(event: Event) {
  const root = panelRef.value?.$el;
  if (!(root instanceof HTMLElement)) return;
  const first = root.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])');
  if (!first) return;
  event.preventDefault();
  first.focus({ preventScroll: true });
}
</script>

<template>
  <DialogRoot :open="open" :modal="false" @update:open="setOpen">
    <span ref="triggerRef" class="ef-flyout__anchor">
      <DialogTrigger as-child aria-haspopup="menu">
        <slot name="trigger" />
      </DialogTrigger>
    </span>

    <DialogPortal>
      <DialogContent
        ref="panelRef"
        v-bind="{
          ...$attrs,
          ...(label ? { 'aria-label': label } : {}),
        }"
        class="ef-flyout"
        role="menu"
        aria-orientation="horizontal"
        :data-side="side"
        :data-theme="'dark'"
        :style="positionStyle"
        @open-auto-focus="onOpenAutoFocus"
      >
        <!-- 菜单借 Dialog 的关闭/焦点管理；给它一个读屏可读的隐藏名称与说明 -->
        <VisuallyHidden>
          <DialogTitle>{{ label ?? "操作" }}</DialogTitle>
          <DialogDescription>横向工具栏</DialogDescription>
        </VisuallyHidden>

        <RovingFocusGroup class="ef-flyout__bar" orientation="horizontal" loop>
          <slot />
        </RovingFocusGroup>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/* 触发按钮外面这一层只负责量尺寸，不参与视觉 */
.ef-flyout__anchor {
  display: inline-flex;
}

.ef-flyout {
  @include flyout-bar;

  /* 普通定位：贴边、按触发按钮中线垂直居中；左侧展开时整体向左移一条 */
  transform: translateY(-50%);

  &[data-side="left"] {
    transform: translate(-100%, -50%);
    border-right: 4px solid var(--ef-action);
  }

  &[data-side="right"] {
    border-left: 4px solid var(--ef-action);
  }

  /* 从触发按钮一侧拉开。用裁切而不是缩放——缩放会把图标压扁。
     负的 inset 给阴影留出位置 */
  &[data-side="right"][data-state="open"] {
    animation: ef-flyout-in-right var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="right"][data-state="closed"] {
    animation: ef-flyout-out-right var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="left"][data-state="open"] {
    animation: ef-flyout-in-left var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="left"][data-state="closed"] {
    animation: ef-flyout-out-left var(--ef-duration-base) var(--ef-ease-exit);
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
}

.ef-flyout__bar {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;
}

@keyframes ef-flyout-in-right {
  from {
    clip-path: inset(-12px 100% -12px -12px);
  }
}

@keyframes ef-flyout-out-right {
  to {
    clip-path: inset(-12px 100% -12px -12px);
  }
}

@keyframes ef-flyout-in-left {
  from {
    clip-path: inset(-12px -12px -12px 100%);
  }
}

@keyframes ef-flyout-out-left {
  to {
    clip-path: inset(-12px -12px -12px 100%);
  }
}
</style>
