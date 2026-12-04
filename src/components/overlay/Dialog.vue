<script lang="ts">
/*
 * 弹窗：深色斜纹标题带 + 点阵底的内容区。
 *
 * 用法：
 *   <Dialog title="归档这份报告" description="归档后仍可在档案室找到。">
 *     <template #trigger><Button>归档</Button></template>
 *     <p>正文。</p>
 *     <template #footer>
 *       <DialogClose><Button variant="light">取消</Button></DialogClose>
 *       <DialogClose><Button>归档</Button></DialogClose>
 *     </template>
 *   </Dialog>
 *
 * #trigger 可选；不传就用 v-model:open 自己控制。#title / #description /
 * #footer / #corner-art 可代替同名属性。initialFocus / finalFocus 换打开和
 * 关闭后的落点，传 false 则不移动焦点。需要明确回应的确认用 alert。
 */
export type DialogSize = "sm" | "md" | "lg";

/** 打开 / 关闭时的焦点目标：false 不移动焦点，true 或省略走默认。 */
export type DialogFocusTarget =
  | boolean
  | HTMLElement
  | (() => HTMLElement | null | undefined);

export type DialogProps = {
  /** 标题，在深色标题带里居中。它也是弹窗的可访问名称 */
  title?: string;
  /** 标题下的一段说明，会关联给读屏 */
  description?: string;
  /** 底部的行动区：按钮靠右，主要行动在最右 */
  footer?: string;
  /** 最大宽度 480 / 640 / 1040px，窄屏上通宽。默认 md */
  size?: DialogSize;
  /** 破坏性确认：角色是 alertdialog，点遮罩不关；Esc 和关闭图标仍然可用 */
  alert?: boolean;
  /** 标题下方加一排小方点。纯装饰 */
  ornament?: boolean;
  /** 关闭图标的可访问名称 */
  closeLabel?: string;
  /** 打开时焦点落到哪：false 不抢焦点；元素或函数指定目标；省略时正文第一个可聚焦元素 */
  initialFocus?: DialogFocusTarget;
  /** 关闭后焦点回到哪：false 留在原处；元素或函数指定目标；省略时触发按钮 */
  finalFocus?: DialogFocusTarget;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  ref,
  useAttrs,
  useSlots,
  watch,
  type ComponentPublicInstance,
} from "vue";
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

const props = withDefaults(defineProps<DialogProps>(), {
  size: "md",
  alert: false,
  ornament: false,
  closeLabel: "关闭",
  initialFocus: undefined,
  finalFocus: undefined,
  open: undefined,
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const slots = useSlots();
const attrs = useAttrs();
const [open, setOpen] = useControllableState({
  value: () => props.open,
  defaultValue: props.defaultOpen ?? false,
  onChange: (next) => emit("update:open", next),
});

const hasTitle = computed(() => props.title !== undefined || !!slots.title);
const hasDescription = computed(() => props.description !== undefined || !!slots.description);

/* 浮层挂在 body 下，把触发处的主题一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
/*
 * 根主题不抄到浮层上：只在触发处有局部 data-theme 时才写。
 * 不写就继续继承 <html>，打开期间切换亮 / 暗也会跟着走。
 */
const hasLocalTheme = ref(false);
function syncScope() {
  sync();
  const themed = anchor.value?.closest<HTMLElement>("[data-theme]") ?? null;
  hasLocalTheme.value = !!themed && themed !== document.documentElement;
}
watch(open, (next) => {
  if (next) syncScope();
});
/* 触发元素在挂载后才出现；defaultOpen 不经过 open 的 watch */
watch(
  anchor,
  (element) => {
    if (open.value && element) syncScope();
  },
  { flush: "post" },
);

/* 确认弹窗的 role 覆盖 Reka 内部的 dialog；Esc 仍然走它的关闭逻辑 */
const alertAttrs = computed(() => (props.alert ? { role: "alertdialog" } : {}));

/*
 * 省略标题 / 说明时，Reka 仍会生成并关联两个 id。
 * 对应部件不存在就把引用去掉，免得读屏拿到悬空的名称和描述。
 */
const ariaAttrs = computed(() => {
  const next: Record<string, string | undefined> = {};
  if (!hasTitle.value && attrs["aria-labelledby"] === undefined) {
    next["aria-labelledby"] = undefined;
  }
  if (!hasDescription.value && attrs["aria-describedby"] === undefined) {
    next["aria-describedby"] = undefined;
  }
  return next;
});

const body = ref<HTMLElement | null>(null);

function focusTarget(target: DialogFocusTarget): HTMLElement | null {
  if (typeof target === "function") return target() ?? null;
  return typeof target === "boolean" ? null : target;
}

/*
 * 打开时焦点落在正文里第一个可聚焦元素——第一个字段，或行动区的第一个按钮。
 * 正文里没有时交还给默认行为（标题带里的关闭按钮）。
 * initialFocus 可以换落点；false 则完全不移动焦点。
 */
function onOpenAutoFocus(event: Event) {
  if (props.initialFocus === false) {
    event.preventDefault();
    return;
  }

  if (props.initialFocus !== undefined && props.initialFocus !== true) {
    const target = focusTarget(props.initialFocus);
    if (target) {
      event.preventDefault();
      target.focus({ preventScroll: true });
    }
    return;
  }

  const first = firstFocusableIn(body.value);
  if (!first) return;
  event.preventDefault();
  first.focus({ preventScroll: true });
}

/* 关闭后默认由 Reka 还给触发按钮；finalFocus 换目标，false 留在原处。 */
function onCloseAutoFocus(event: Event) {
  if (props.finalFocus === false) {
    event.preventDefault();
    return;
  }

  if (props.finalFocus === undefined || props.finalFocus === true) return;
  const target = focusTarget(props.finalFocus);
  if (!target) return;
  event.preventDefault();
  target.focus({ preventScroll: true });
}

/* 确认弹窗点遮罩不关；Esc 不走这个事件，所以仍然能关 */
function onInteractOutside(event: Event) {
  if (props.alert) event.preventDefault();
}
</script>

<template>
  <DialogRoot :open="open" @update:open="setOpen">
    <DialogTrigger v-if="$slots.trigger" ref="triggerRef" as-child>
      <slot name="trigger" />
    </DialogTrigger>

    <DialogPortal>
      <DialogOverlay
        class="ef-dialog__backdrop"
        :data-theme="hasLocalTheme ? theme : undefined"
      />
      <DialogContent
        v-bind="{ ...$attrs, ...alertAttrs, ...ariaAttrs }"
        class="ef-dialog"
        :data-size="size"
        aria-modal="true"
        :data-theme="hasLocalTheme ? theme : undefined"
        :data-choice="choice"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
        @interact-outside="onInteractOutside"
      >
        <div class="ef-dialog__header" data-theme="dark">
          <div class="ef-dialog__heading">
            <DialogTitle v-if="hasTitle" class="ef-dialog__title">
              <slot name="title">{{ title }}</slot>
            </DialogTitle>
            <span
              v-if="ornament"
              class="ef-dialog__ornament"
              data-ornament=""
              aria-hidden="true"
            >
              <span v-for="dot in 6" :key="dot" />
            </span>
          </div>
          <RekaDialogClose class="ef-dialog__close" :aria-label="closeLabel">
            <Close :size="24" />
          </RekaDialogClose>
        </div>

        <div ref="body" class="ef-dialog__body">
          <div class="ef-dialog__texture" aria-hidden="true" />

          <div class="ef-dialog__scroll">
            <div class="ef-dialog__content">
              <DialogDescription
                v-if="hasDescription"
                class="ef-dialog__description"
                :class="{ 'is-spaced': $slots.default }"
              >
                <slot name="description">{{ description }}</slot>
              </DialogDescription>
              <slot />
            </div>

            <div
              v-if="$slots['corner-art']"
              class="ef-dialog__corner-art"
              data-corner-art=""
              aria-hidden="true"
            >
              <slot name="corner-art" />
            </div>
          </div>

          <div class="ef-dialog__footer">
            <slot name="footer">{{ footer }}</slot>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;
@use "./overlay-shared" as *;

/* 遮罩：纯黑半透明（亮 50% / 暗 70%），不模糊、不带色彩 */
.ef-dialog__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  background: var(--ef-scrim);

  &[data-state="open"] {
    animation: ef-dialog-fade-in var(--ef-duration-fast) var(--ef-ease-standard);
  }

  &[data-state="closed"] {
    animation: ef-dialog-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

/*
 * 面板自己用 inset + margin:auto 居中，所以位移可以写在 translate 上，
 * 不和定位打架。宽 100% - 2rem，三档最大宽度。
 */
.ef-dialog {
  @include overlay-surface;

  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  width: calc(100% - 2rem);
  height: max-content;
  max-height: calc(100% - 2rem);
  margin: auto;
  flex-direction: column;
  overflow: hidden;

  &[data-size="sm"] {
    max-width: 30rem;
  }

  &[data-size="md"] {
    max-width: 40rem;
  }

  &[data-size="lg"] {
    max-width: 65rem;
  }

  /* 进场：淡入 200ms，同时从下面升上来 8px（300ms）；退场只淡出 */
  &[data-state="open"] {
    animation:
      ef-dialog-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-dialog-lift-in var(--ef-duration-base) var(--ef-ease-exit);
  }

  &[data-state="closed"] {
    animation: ef-dialog-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

.ef-dialog__header {
  @include overlay-header;
  min-height: 4rem;
  justify-content: center;
  padding-inline: 3rem;
}

.ef-dialog__heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  padding-block: 0.75rem;
}

/* 全站标题大多粗体；弹窗标题是例外，深底白字已经够醒目 */
.ef-dialog__title {
  color: var(--ef-ink);
  font-size: var(--ef-text-xl);
  font-weight: 400;
  line-height: 1.1;
  text-align: center;
  overflow-wrap: anywhere;
}

.ef-dialog__ornament {
  display: flex;
  gap: 0.25rem;

  span {
    width: 0.25rem;
    height: 0.25rem;
    background: color-mix(in srgb, var(--ef-ink) 50%, transparent);
  }
}

.ef-dialog__close {
  @include overlay-close;
}

.ef-dialog__body {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.ef-dialog__texture {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
  @include dot-grid;

  @media (forced-colors: active), print {
    display: none;
  }
}

.ef-dialog__scroll {
  position: relative;
  min-height: 0;
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem;

  /* 正文垫一层实色底，点阵只在四周露出一圈 */
  .ef-dialog__content {
    position: relative;
    background: var(--ef-surface-raised);
    padding: 1.25rem;
    overflow-wrap: anywhere;
  }
}

.ef-dialog__description {
  color: var(--ef-ink-secondary);

  &.is-spaced {
    margin-bottom: 1rem;
  }
}

/* 排在正文那块实色底下面、压在点阵上：不压正文，跟着内容一起滚 */
.ef-dialog__corner-art {
  display: flex;
  height: 3rem;
  align-items: flex-end;
  margin-top: 0.75rem;
  color: var(--ef-ink-tertiary);
  pointer-events: none;

  :deep(svg) {
    width: auto;
    height: 100%;
  }
}

.ef-dialog__footer {
  position: relative;
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.75rem;
  border-top: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  padding: 1rem 1.25rem;

  &:empty {
    display: none;
  }
}

@keyframes ef-dialog-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-dialog-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-dialog-lift-in {
  from {
    translate: 0 var(--ef-motion-shift-lg);
  }
}
</style>
