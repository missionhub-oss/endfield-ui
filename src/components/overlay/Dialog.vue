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
import type { HTMLAttributes, VNodeChild } from "vue";

export type DialogSize = "sm" | "md" | "lg";

/** 打开 / 关闭时的焦点目标：false 不移动焦点，true 或省略走默认。 */
export type DialogFocusTarget =
  | boolean
  | HTMLElement
  | (() => HTMLElement | null | undefined);

/*
 * 运行时用的自有 props。defineProps 只吃这一层：字段全在当前文件里，
 * 编译器能完整生成运行时声明。不要写成 interface 继承导入的原生属性类型，
 * 那会把整段运行时 props 丢掉（见 src/props-contract.test.ts）。
 */
export interface DialogOwnProps {
  /**
   * 标题，在深色标题带里居中。它也是弹窗的可访问名称。
   * 运行时保持可选（只写 #title 插槽时可以不传）；公开类型 DialogProps
   * 和参考一致把它收紧成必填。
   */
  title?: string;
  /** 标题下的一段说明，会关联给读屏；空字符串等于没传 */
  description?: string;
  /** 底部的行动区：按钮靠右，主要行动在最右 */
  footer?: string;
  /** 最大宽度 480 / 640 / 1040px，窄屏上通宽。默认 md */
  size?: DialogSize;
  /** 破坏性确认：角色是 alertdialog，点遮罩不关；Esc 和关闭图标仍然可用 */
  alert?: boolean;
  /** 标题下方加一排小方点。纯装饰 */
  ornament?: boolean;
  /** 左下角的线稿，纯装饰。高 48px，用 currentColor 画会跟着取低对比的墨色 */
  cornerArt?: VNodeChild;
  /** 关闭图标的可访问名称 */
  closeLabel?: string;
  /** 打开时焦点落到哪：false 不抢焦点；元素或函数指定目标；省略时正文第一个可聚焦元素 */
  initialFocus?: DialogFocusTarget;
  /** 关闭后焦点回到哪：false 留在原处；元素或函数指定目标；省略时触发按钮 */
  finalFocus?: DialogFocusTarget;
  open?: boolean;
  defaultOpen?: boolean;
}

/* 原生 <div> 的属性面；title / class / style 由组件自己接管，不在这里重复。 */
type DialogNativeProps = Omit<HTMLAttributes, "title" | "class" | "style"> & {
  [key: `data-${string}`]: unknown;
};

/**
 * 公开类型：自有 props + 原生 div 属性，TSX / h() 里可以直接写 aria-*、
 * data-* 与事件处理器。标题和参考一致，在类型层必填。
 */
export type DialogProps = Omit<DialogOwnProps, "title"> &
  DialogNativeProps & {
    /** 标题，在深色标题带里居中。它也是弹窗的可访问名称 */
    title: string;
  };
</script>

<script setup lang="ts">
import {
  computed,
  defineComponent,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  ref,
  useAttrs,
  useSlots,
  watch,
  type ComponentInternalInstance,
  type ComponentPublicInstance,
  type PropType,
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

const props = withDefaults(defineProps<DialogOwnProps>(), {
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

/*
 * 原生自定义元素的插槽比组件晚一拍：挂载时 $slots 还是空的，
 * 宿主里的 <slot> 出口要等运行时重投才填上。
 * 所以“有没有这个插槽”不能只看 $slots：CE 根上 Vue 的插槽永远是空的，
 * 真正的内容在宿主元素已经解析出的 _slots 里（web-host 的上下文桥也用同一份）。
 */
const self = getCurrentInstance() as
  | (ComponentInternalInstance & {
      isCE?: boolean;
      ce?: { _slots?: Record<string, unknown[]> } | null;
    })
  | null;
const isCustomElement = Boolean(self?.isCE);

/* 插槽是否存在：Vue 入口看 $slots，原生入口看宿主解析出的具名节点 */
function hasSlot(name: string): boolean {
  if (isCustomElement) return Boolean(self?.ce?._slots?.[name]?.length);
  return Boolean(slots[name]);
}

/* 空字符串等于没传：Reka 仍会生成标题 id，不能留一个空的 h2 和悬空引用 */
const hasTitle = computed(
  () => (props.title ?? "") !== "" || hasSlot("title"),
);
const hasDescription = computed(
  () => (props.description ?? "") !== "" || hasSlot("description"),
);
/* 说明和正文之间的 16px 只在正文真的存在时加 */
const hasDefault = computed(() => hasSlot("default"));
/* 空值等于没传：参考用 `cornerArt &&`，null / 空串不占那 48px */
const hasCornerArt = computed(
  () => Boolean(props.cornerArt) || hasSlot("corner-art"),
);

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

/*
 * 宿主上的 aria-hidden 是 Reka 的 hideOthers 写给“弹窗以外的东西”的标记。
 * 原生入口里宿主自己也被标上，属性会顺着 $attrs 落到面板上，把弹窗整块隐藏。
 * 面板自己永远不该带这两个属性，这里先挡掉透传。
 */
const panelAttrs = computed(() => {
  const {
    "aria-hidden": _hidden,
    "data-aria-hidden": _marker,
    ...rest
  } = attrs;
  return rest;
});

const panelRef = ref<ComponentPublicInstance | HTMLElement | null>(null);

/*
 * 原生入口里，Reka 的 hideOthers 把“要保留”的目标算丢了，连宿主和面板
 * 一起标成 aria-hidden（读屏会把整个弹窗当隐藏内容）。面板在 CE 下留在
 * 宿主内部，所以宿主上的这两个标记也要清掉。
 * 只在原生自定义元素里启用，Vue 入口不会往宿主或面板上写它们。
 */
let panelObserver: MutationObserver | undefined;

function stripHiddenAttributes(target: Element | null | undefined) {
  target?.removeAttribute("aria-hidden");
  target?.removeAttribute("data-aria-hidden");
}

function stripPanelHidden() {
  stripHiddenAttributes(elementOf(panelRef.value as ComponentPublicInstance | null));
  /* isCE 时 ce 就是宿主元素；普通 Vue 入口为 undefined */
  stripHiddenAttributes(self?.ce as Element | undefined);
}

watch(
  () => (open.value ? panelRef.value : null),
  async (target) => {
    if (!isCustomElement || !target) return;
    await nextTick();
    const panel = elementOf(panelRef.value as ComponentPublicInstance | null);
    if (!panel) return;
    stripPanelHidden();
    panelObserver?.disconnect();
    panelObserver = new MutationObserver(stripPanelHidden);
    const options = {
      attributes: true,
      attributeFilter: ["aria-hidden", "data-aria-hidden"],
    };
    panelObserver.observe(panel, options);
    /* 宿主是面板的祖先：它也带 aria-hidden 时，面板一样读不到 */
    const host = self?.ce as Element | undefined;
    if (host && host !== panel) panelObserver.observe(host, options);
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => panelObserver?.disconnect());

/* cornerArt 可以是节点或组件实例；模板插值会把节点变成字符串，用一层壳原样画 */
const DialogNode = defineComponent({
  name: "DialogNode",
  props: {
    node: { type: null as unknown as PropType<VNodeChild>, required: true },
  },
  setup(nodeProps) {
    return () => nodeProps.node;
  },
});

/* 原生入口的触发壳：点一下打开，主题同步和 Vue 入口的 trigger 一致 */
function openFromTrigger() {
  if (!open.value) syncScope();
  setOpen(true);
}
</script>

<template>
  <DialogRoot :open="open" @update:open="setOpen">
    <DialogTrigger
      v-if="!isCustomElement && hasSlot('trigger')"
      ref="triggerRef"
      as-child
    >
      <slot name="trigger" />
    </DialogTrigger>
    <!--
      原生入口的 Reka Trigger 只能把属性合并到 <slot> 出口上，真正的按钮
      是运行时后填进来的，点击接不到。这里用一层不参与布局的壳接点击，
      触发元素本身仍是使用方写的那一个。
    -->
    <span
      v-else-if="isCustomElement && hasSlot('trigger')"
      ref="triggerRef"
      class="ef-dialog__trigger"
      @click="openFromTrigger"
    ><slot name="trigger" /></span>

    <!--
      原生入口不用 Teleport：Reka 的 Portal 只在 CE 根第一次渲染时登记目标，
      打开后才挂载的浮层不会被登记，light-DOM 的 <slot> 出口就填不上。
      面板本身是 fixed 定位，留在宿主里位置不变，插槽也能正常展开。
    -->
    <DialogPortal :disabled="isCustomElement">
      <DialogOverlay
        class="ef-dialog__backdrop"
        :data-theme="hasLocalTheme ? theme : undefined"
      />
      <DialogContent
        ref="panelRef"
        v-bind="{ ...panelAttrs, ...alertAttrs, ...ariaAttrs }"
        class="ef-dialog"
        :data-size="size"
        :data-open="open ? '' : undefined"
        :data-closed="open ? undefined : ''"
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
          <div class="ef-dialog__texture" data-variant="dots" aria-hidden="true" />

          <div class="ef-dialog__scroll">
            <div class="ef-dialog__content">
              <DialogDescription
                v-if="hasDescription"
                class="ef-dialog__description"
                :class="{ 'is-spaced': hasDefault }"
              >
                <slot name="description">{{ description }}</slot>
              </DialogDescription>
              <slot />
            </div>

            <div
              v-if="hasCornerArt"
              class="ef-dialog__corner-art"
              data-corner-art=""
              aria-hidden="true"
            >
              <slot name="corner-art">
                <DialogNode :node="cornerArt" />
              </slot>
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
  opacity: 1;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);

  /*
   * 进出场用过渡而不是关键帧：开关到一半反向时从当前透明度接着走，不跳回 1。
   * Reka 的 Presence 只按 animationend 卸载，所以开关各挂一段看不见的计时动画，
   * 时长和对应的过渡一致，卸载时机仍由 Presence 掌握。
   */
  &[data-state="open"] {
    animation: ef-dialog-backdrop-hold-in var(--ef-duration-fast) linear;
  }

  &[data-state="closed"] {
    opacity: 0;
    animation: ef-dialog-backdrop-hold-out var(--ef-duration-fast) linear both;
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

  /*
   * 进场：淡入 200ms，同时从下面升上来 8px（300ms）；退场只淡出。
   * 位移只写在起点（@starting-style）和退场终值上，中断时从当前值折返。
   */
  opacity: 1;
  translate: 0 0;
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);

  &[data-state="open"] {
    animation: ef-dialog-panel-hold-in var(--ef-duration-base) linear;
  }

  &[data-state="closed"] {
    opacity: 0;
    animation: ef-dialog-panel-hold-out var(--ef-duration-fast) linear both;
  }
}

/* 挂上时的起点：整块淡出、下移 8px，随后过渡回原位 */
@starting-style {
  .ef-dialog[data-state="open"] {
    opacity: 0;
    translate: 0 var(--ef-motion-shift-lg);
  }

  .ef-dialog__backdrop[data-state="open"] {
    opacity: 0;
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

/* 只给 Presence 计时的空动画；外观全部由过渡和起始样式驱动 */
@keyframes ef-dialog-panel-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-dialog-panel-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-dialog-backdrop-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-dialog-backdrop-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}

/* 原生入口的触发壳：不参与布局，只负责把点击接住；触发元素照旧是使用方那一个 */
.ef-dialog__trigger {
  display: contents;
}
</style>
