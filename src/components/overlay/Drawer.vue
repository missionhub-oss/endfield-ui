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
 * 三个方向都可以朝来的方向划走：面板跟手、遮罩跟着变淡，松手过阈值就关闭。
 * 焦点与背景的处理和弹窗相同；initialFocus / finalFocus 可指定打开与关闭后的落点。
 */
export type DrawerSide = "right" | "left" | "bottom";
export type DrawerSize = "sm" | "md" | "lg" | "xl";

export type DrawerProps = {
  /** 标题，在深色标题带里左对齐。它也是抽屉的可访问名称 */
  title: string;
  /** 标题下的一段说明，会关联给读屏 */
  description?: string;
  /** 底部的行动区，不随内容滚动 */
  footer?: string;
  /** 从哪一边滑入。默认 right */
  side?: DrawerSide;
  /** 侧边抽屉的宽度 320 / 400 / 480 / 720px。默认 md；xl 放长文。底部抽屉不用 */
  size?: DrawerSize;
  /** 靠页面内容的一侧加一条行动色的细条 */
  accent?: boolean;
  /** 关闭图标的可访问名称 */
  closeLabel?: string;
  /** 打开时焦点落在哪。默认是内容区里第一个可聚焦的元素；false 不聚焦 */
  initialFocus?: boolean | HTMLElement | null;
  /** 关闭后焦点回到哪。默认是触发按钮；false 不还原 */
  finalFocus?: boolean | HTMLElement | null;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onUnmounted,
  ref,
  useSlots,
  watch,
  type ComponentPublicInstance,
} from "vue";
import {
  DialogRoot,
  DrawerBackdrop,
  DrawerClose,
  DrawerDescription,
  DrawerPopup,
  DrawerPortal,
  DrawerRoot,
  DrawerTitle,
  DrawerTrigger,
  DrawerViewport,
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
  /* 联合类型里有 boolean，Vue 会把缺省值转成 false；显式写回“省略即 true” */
  initialFocus: undefined,
  finalFocus: undefined,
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

const hasDescription = computed(() => props.description !== undefined || !!slots.description);
const sheet = computed(() => props.side === "bottom");

/* 手势朝来的方向划走：右边缘向右、左边缘向左、底部向下 */
const swipeDirection = computed(() => (props.side === "bottom" ? "down" : props.side));

/* 抽屉挂在 body 下，把触发处的主题一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
watch(open, (next) => {
  if (next) sync();
});

const panelRef = ref<ComponentPublicInstance | null>(null);
const backdropRef = ref<ComponentPublicInstance | null>(null);

/*
 * Reka 把拖动进度写在面板的 --drawer-swipe-progress 上；
 * 遮罩是它的兄弟节点，读不到这个变量，所以镜像一份过去让遮罩跟着变淡。
 */
let swipeObserver: MutationObserver | null = null;

function mirrorSwipeProgress() {
  const panel = elementOf(panelRef.value);
  const backdrop = elementOf(backdropRef.value);
  if (!panel || !backdrop) return;
  const progress = panel.style.getPropertyValue("--drawer-swipe-progress") || "0";
  /* 遮罩重渲染时 Vue 会把内联变量写回 0，这里再补一次 */
  if (backdrop.style.getPropertyValue("--drawer-swipe-progress") !== progress) {
    backdrop.style.setProperty("--drawer-swipe-progress", progress);
  }
}

function observeSwipeProgress() {
  swipeObserver?.disconnect();
  swipeObserver = null;
  const panel = elementOf(panelRef.value);
  const backdrop = elementOf(backdropRef.value);
  if (!panel || typeof MutationObserver === "undefined") return;
  mirrorSwipeProgress();
  swipeObserver = new MutationObserver(mirrorSwipeProgress);
  swipeObserver.observe(panel, { attributes: true, attributeFilter: ["style"] });
  if (backdrop) {
    swipeObserver.observe(backdrop, { attributes: true, attributeFilter: ["style"] });
  }
}

watch(
  [open, panelRef, backdropRef],
  async ([next]) => {
    swipeObserver?.disconnect();
    swipeObserver = null;
    if (!next) return;
    await nextTick();
    observeSwipeProgress();
  },
  { flush: "post" },
);

onUnmounted(() => swipeObserver?.disconnect());

const body = ref<HTMLElement | null>(null);

/*
 * 打开时焦点落在正文里第一个可聚焦元素；正文空时交还给 Reka 的默认行为
 * （标题带里的关闭按钮）。initialFocus 为 false 或指定元素时由 Reka 处理。
 */
function onOpenAutoFocus(event: Event) {
  if (props.initialFocus === false || props.initialFocus instanceof HTMLElement) return;
  const first = firstFocusableIn(body.value);
  if (!first) return;
  event.preventDefault();
  first.focus({ preventScroll: true });
}
</script>

<template>
  <DrawerRoot
    :open="open"
    :swipe-direction="swipeDirection"
    @update:open="setOpen"
  >
    <!-- 保留 Dialog 的上下文，抽屉里已有的 DialogClose 仍然能关 -->
    <DialogRoot :open="open" @update:open="setOpen">
      <DrawerTrigger v-if="$slots.trigger" ref="triggerRef" as-child>
        <slot name="trigger" />
      </DrawerTrigger>

      <DrawerPortal>
        <DrawerBackdrop
          ref="backdropRef"
          class="ef-drawer__backdrop"
          :data-theme="theme"
        />
        <DrawerViewport class="ef-drawer__viewport" :data-side="side">
          <DrawerPopup
            ref="panelRef"
            v-bind="$attrs"
            class="ef-drawer"
            :data-side="side"
            :data-size="size"
            aria-modal="true"
            :data-accent="accent ? '' : undefined"
            :data-theme="theme"
            :data-choice="choice"
            :initial-focus="initialFocus ?? true"
            :final-focus="finalFocus"
            @open-auto-focus="onOpenAutoFocus"
          >
            <div
              class="ef-drawer__header"
              :class="{ 'ef-drawer__header--sheet': sheet }"
              data-theme="dark"
            >
              <span v-if="sheet" class="ef-drawer__handle" aria-hidden="true" />
              <DrawerTitle class="ef-drawer__title">
                <slot name="title">{{ title }}</slot>
              </DrawerTitle>
              <DrawerClose class="ef-drawer__close" :aria-label="closeLabel">
                <Close :size="24" />
              </DrawerClose>
            </div>

            <div ref="body" class="ef-drawer__body">
              <div class="ef-drawer__scroll">
                <DrawerDescription
                  v-if="hasDescription"
                  class="ef-drawer__description"
                  :class="{ 'is-spaced': $slots.default }"
                >
                  <slot name="description">{{ description }}</slot>
                </DrawerDescription>
                <slot />
              </div>

              <div class="ef-drawer__footer">
                <slot name="footer">{{ footer }}</slot>
              </div>
            </div>
          </DrawerPopup>
        </DrawerViewport>
      </DrawerPortal>
    </DialogRoot>
  </DrawerRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

/*
 * 全屏视口只负责对齐和裁剪：拖出屏幕的面板被 overflow 收住，
 * 空白处不挡指针，点遮罩仍然能关。
 */
.ef-drawer__viewport {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  display: flex;
  overflow: hidden;
  pointer-events: none;

  &[data-side="right"] {
    justify-content: flex-end;
  }

  &[data-side="left"] {
    justify-content: flex-start;
  }

  &[data-side="bottom"] {
    align-items: flex-end;
  }
}

/* 遮罩：和弹窗同一块，抽出来单独写，抽屉的 z-index 才能和面板对齐 */
.ef-drawer__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-overlay);
  background: var(--ef-scrim);
  /* 往外划的时候跟着变淡；拖动中不要补间，否则慢半拍 */
  opacity: calc(1 - var(--drawer-swipe-progress, 0));
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);

  &[data-swiping] {
    transition: none;
  }

  /* 进场用起始样式、退场写终值，开关中途反向时从当前透明度接着走 */
  &[data-state="open"] {
    animation: ef-drawer-backdrop-hold-in var(--ef-duration-fast) linear;
  }

  &[data-state="closed"] {
    opacity: 0;
    animation: ef-drawer-backdrop-hold-out var(--ef-duration-fast) linear both;
  }
}

.ef-drawer {
  @include overlay-surface;

  position: relative;
  z-index: var(--ef-z-overlay);
  display: flex;
  width: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  pointer-events: auto;

  /* 位移跟着手指走；松手回弹时才有过渡，拖动中由 data-swiping 关掉 */
  translate: var(--drawer-swipe-movement-x, 0px) var(--drawer-swipe-movement-y, 0px);
  transition: translate var(--ef-duration-base) var(--ef-ease-exit);

  &[data-swiping] {
    transition: none;
    user-select: none;
  }

  /* 侧边抽屉：贴满一侧，高度跟视口；底部抽屉：贴底、最高 85dvh */
  &[data-side="right"],
  &[data-side="left"] {
    height: 100%;
    max-width: 25rem;
  }

  &[data-side="bottom"] {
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

  &[data-side="right"][data-size="xl"],
  &[data-side="left"][data-size="xl"] {
    max-width: 45rem;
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

  /* 进场：整块从屏幕外滑进来 300ms；退场朝来的方向滑走。
     用过渡而不是关键帧：开关到一半反向时从当前位移接着走，不跳回起点。
     Presence 只按 animationend 卸载，所以开关各挂一段看不见的计时动画。 */
  &[data-state="open"] {
    animation: ef-drawer-panel-hold-in var(--ef-duration-base) linear;
  }

  &[data-state="closed"] {
    animation: ef-drawer-panel-hold-out var(--ef-duration-base) linear both;
  }

  &[data-side="right"][data-state="closed"] {
    translate: 100% 0;
  }

  &[data-side="left"][data-state="closed"] {
    translate: -100% 0;
  }

  &[data-side="bottom"][data-state="closed"] {
    translate: 0 100%;
  }
}

/* 进场起点只写在 starting-style：刚挂上时整块在屏幕外，随后过渡回原位 */
@starting-style {
  .ef-drawer[data-side="right"][data-state="open"] {
    translate: 100% 0;
  }

  .ef-drawer[data-side="left"][data-state="open"] {
    translate: -100% 0;
  }

  .ef-drawer[data-side="bottom"][data-state="open"] {
    translate: 0 100%;
  }

  .ef-drawer__backdrop[data-state="open"] {
    opacity: 0;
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

/* 只给 Presence 计时的空动画；外观全部由过渡和起始样式驱动 */
@keyframes ef-drawer-panel-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-drawer-panel-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-drawer-backdrop-hold-in {
  from,
  to {
    outline-color: transparent;
  }
}

@keyframes ef-drawer-backdrop-hold-out {
  from,
  to {
    outline-color: transparent;
  }
}
</style>
