<script lang="ts">
/*
 * 抽屉：从屏幕一侧滑入的面板，在不离开当前页面的前提下查看、编辑一个条目。
 *
 * 用法：
 *   <Drawer title="合金锭" side="right" size="md">
 *     <template #trigger><Button variant="light">查看详情</Button></template>
 *     <p>数量 128。</p>
 *     <template #footer>
 *       <DialogClose><Button>完成</Button></DialogClose>
 *     </template>
 *   </Drawer>
 *
 * right 详情/设置，left 导航，bottom 移动端操作菜单（带拖动把手）。
 * 焦点与背景的处理和弹窗相同。
 */
export type DrawerSide = "right" | "left" | "bottom";
export type DrawerSize = "sm" | "md" | "lg";

export type DrawerProps = {
  /** 标题，在深色标题带里左对齐。它也是抽屉的可访问名称 */
  title?: string;
  /** 标题下的一段说明，会关联给读屏 */
  description?: string;
  /** 底部的行动区，不随内容滚动 */
  footer?: string;
  /** 从哪一边滑入。默认 right */
  side?: DrawerSide;
  /** 侧边抽屉的宽度 320 / 400 / 480px。默认 md。底部抽屉不用 */
  size?: DrawerSize;
  /** 靠页面内容的一侧加一条行动色的细条 */
  accent?: boolean;
  /** 关闭图标的可访问名称 */
  closeLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import { computed, ref, useSlots, watch, type ComponentPublicInstance } from "vue";
import {
  DialogClose as RekaDialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "reka-ui";
import { Close } from "../../icons/Close";
import { useControllableState } from "../../composables/useControllableState";
import {
  elementOf,
  firstFocusableIn,
  useOverlayScope,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DrawerProps>(), {
  side: "right",
  size: "md",
  accent: false,
  closeLabel: "关闭",
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const slots = useSlots();
const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

const hasTitle = computed(() => props.title !== undefined || !!slots.title);
const hasDescription = computed(() => props.description !== undefined || !!slots.description);
const sheet = computed(() => props.side === "bottom");

/* 抽屉挂在 body 下，把触发处的主题一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
watch(open, (next) => {
  if (next) sync();
});

const body = ref<HTMLElement | null>(null);

/* 打开时焦点落在正文里第一个可聚焦元素；正文空时交给关闭按钮 */
function onOpenAutoFocus(event: Event) {
  const first = firstFocusableIn(body.value);
  if (!first) return;
  event.preventDefault();
  first.focus({ preventScroll: true });
}
</script>

<template>
  <DialogRoot :open="open" @update:open="setOpen">
    <DialogTrigger v-if="$slots.trigger" ref="triggerRef" as-child>
      <slot name="trigger" />
    </DialogTrigger>

    <DialogPortal>
      <DialogOverlay class="ef-drawer__backdrop" :data-theme="theme" />
      <DialogContent
        v-bind="$attrs"
        class="ef-drawer"
        :data-side="side"
        :data-size="size"
        aria-modal="true"
        :data-accent="accent ? '' : undefined"
        :data-theme="theme"
        :data-choice="choice"
        @open-auto-focus="onOpenAutoFocus"
      >
        <div
          class="ef-drawer__header"
          :class="{ 'ef-drawer__header--sheet': sheet }"
          data-theme="dark"
        >
          <span v-if="sheet" class="ef-drawer__handle" aria-hidden="true" />
          <DialogTitle v-if="hasTitle" class="ef-drawer__title">
            <slot name="title">{{ title }}</slot>
          </DialogTitle>
          <RekaDialogClose class="ef-drawer__close" :aria-label="closeLabel">
            <Close :size="24" />
          </RekaDialogClose>
        </div>

        <div ref="body" class="ef-drawer__body">
          <div class="ef-drawer__scroll">
            <DialogDescription
              v-if="hasDescription"
              class="ef-drawer__description"
              :class="{ 'is-spaced': $slots.default }"
            >
              <slot name="description">{{ description }}</slot>
            </DialogDescription>
            <slot />
          </div>

          <div class="ef-drawer__footer">
            <slot name="footer">{{ footer }}</slot>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/* 遮罩：和弹窗同一块，抽出来单独写，抽屉的 z-index 才能和面板对齐 */
.ef-drawer__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  background: var(--ef-scrim);

  &[data-state="open"] {
    animation: ef-drawer-fade-in var(--ef-duration-fast) var(--ef-ease-standard);
  }

  &[data-state="closed"] {
    animation: ef-drawer-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

.ef-drawer {
  @include overlay-surface;

  position: fixed;
  z-index: var(--ef-z-overlay);
  display: flex;
  width: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;

  /* 侧边抽屉：贴满一侧，高度跟视口；底部抽屉：贴底、最高 85dvh */
  &[data-side="right"] {
    top: 0;
    right: 0;
    bottom: 0;
    max-width: 25rem;
  }

  &[data-side="left"] {
    top: 0;
    left: 0;
    bottom: 0;
    max-width: 25rem;
  }

  &[data-side="bottom"] {
    right: 0;
    bottom: 0;
    left: 0;
    max-height: 85dvh;
  }

  &[data-side="right"][data-size="sm"],
  &[data-side="left"][data-size="sm"] {
    max-width: 20rem;
  }

  &[data-side="right"][data-size="lg"],
  &[data-side="left"][data-size="lg"] {
    max-width: 30rem;
  }

  /* 靠页面内容的一侧加一条行动色粗边 */
  &[data-accent][data-side="right"] {
    border-left: 4px solid var(--ef-action);
  }

  &[data-accent][data-side="left"] {
    border-right: 4px solid var(--ef-action);
  }

  &[data-accent][data-side="bottom"] {
    border-top: 4px solid var(--ef-action);
  }

  /* 进场：整块从屏幕外滑进来 300ms；退场朝来的方向滑走 */
  &[data-side="right"][data-state="open"] {
    animation: ef-drawer-in-right var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="right"][data-state="closed"] {
    animation: ef-drawer-out-right var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="left"][data-state="open"] {
    animation: ef-drawer-in-left var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="left"][data-state="closed"] {
    animation: ef-drawer-out-left var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="bottom"][data-state="open"] {
    animation: ef-drawer-in-bottom var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-side="bottom"][data-state="closed"] {
    animation: ef-drawer-out-bottom var(--ef-duration-base) var(--ef-ease-exit);
  }

  @media (forced-colors: active) {
    &[data-accent] {
      border-color: Highlight;
    }
  }
}

.ef-drawer__header {
  @include overlay-header;
  min-height: 3rem;
  justify-content: flex-start;
  padding-right: 3rem;
  padding-left: 1rem;

  &--sheet {
    padding-top: 0.5rem;
  }
}

.ef-drawer__handle {
  position: absolute;
  top: 0.375rem;
  left: 50%;
  width: 2rem;
  height: 0.25rem;
  background: var(--ef-line-strong);
  translate: -50% 0;
}

.ef-drawer__title {
  color: var(--ef-ink);
  font-size: var(--ef-text-lg);
  font-weight: 400;
  line-height: 1.2;
  padding-block: 0.625rem;
  overflow-wrap: anywhere;
}

.ef-drawer__close {
  @include overlay-close;
}

.ef-drawer__body {
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.ef-drawer__scroll {
  min-height: 0;
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem;
  overflow-wrap: anywhere;
}

.ef-drawer__description {
  color: var(--ef-ink-secondary);

  &.is-spaced {
    margin-bottom: 1rem;
  }
}

.ef-drawer__footer {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.75rem;
  border-top: 1px solid var(--ef-line);
  padding: 0.75rem 1rem;

  &:empty {
    display: none;
  }
}

@keyframes ef-drawer-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-drawer-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-drawer-in-right {
  from {
    translate: 100% 0;
  }
}

@keyframes ef-drawer-out-right {
  to {
    translate: 100% 0;
  }
}

@keyframes ef-drawer-in-left {
  from {
    translate: -100% 0;
  }
}

@keyframes ef-drawer-out-left {
  to {
    translate: -100% 0;
  }
}

@keyframes ef-drawer-in-bottom {
  from {
    translate: 0 100%;
  }
}

@keyframes ef-drawer-out-bottom {
  to {
    translate: 0 100%;
  }
}
</style>
