<script lang="ts">
/*
 * 悬浮卡：指针停在一个链接上时，在旁边预览它的去处。
 *
 * 用法：
 *   <HoverCard title="三号管廊中继" description="北段的第二个中继站，四人值守。">
 *     <template #trigger>
 *       <a href="#n-07">N-07 三号管廊中继</a>
 *     </template>
 *     <p>仓容 62%。</p>
 *   </HoverCard>
 *
 * 面板和气泡卡片是同一块。触屏上不出现，读屏也不会读到它：
 * 里面只放“点进去也看得到”的内容。要操作的用 Popover，一句说明用 Tooltip。
 */
export type HoverCardSide = "top" | "bottom" | "left" | "right";
export type HoverCardAlign = "start" | "center" | "end";

export type HoverCardProps = {
  /** 卡片里的标题 */
  title?: string;
  /** 标题下的一行说明 */
  description?: string;
  /** 卡片出现在链接的哪一侧。默认 bottom */
  side?: HoverCardSide;
  /** 和链接的哪一边对齐。默认 start */
  align?: HoverCardAlign;
  /** 指针停住多久后出现，毫秒，默认 600。键盘聚焦时同样要等 */
  delay?: number;
  /** 指针离开多久后消失，毫秒，默认 300：够把指针移进卡片里 */
  closeDelay?: number;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import { computed, ref, useSlots, watch, type ComponentPublicInstance } from "vue";
import {
  HoverCardContent,
  HoverCardPortal,
  HoverCardRoot,
  HoverCardTrigger,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { elementOf, useOverlayScope } from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<HoverCardProps>(), {
  side: "bottom",
  align: "start",
  delay: 600,
  closeDelay: 300,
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

/*
 * 参考不把标题/说明关联给读屏，卡片本身也不是 dialog：
 * 这里不生成 aria-labelledby / aria-describedby 用的 id，避免死 id。
 */
const hasTitle = computed(() => !!props.title || !!slots.title);
const hasDescription = computed(() => !!props.description || !!slots.description);
const header = computed(() => hasTitle.value || hasDescription.value);

const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
watch(open, (next) => {
  if (next) sync();
});

/*
 * 主题写在 <html> 上时不用抄：卡片挂在 body 下本来就继承它，
 * 抄了反而会在浮层开着时切换全站主题后停在旧值上。
 */
const scopeTheme = computed(() => {
  const themed = anchor.value?.closest<HTMLElement>("[data-theme]") ?? null;
  if (!themed) return undefined;
  /* <html> 上的 light / dark 本来就会继承；inverse 是相对的，到了 body 下会反错，仍要抄 */
  if (
    themed === themed.ownerDocument.documentElement &&
    themed.getAttribute("data-theme") !== "inverse"
  ) {
    return undefined;
  }
  return theme.value;
});
const scopeChoice = computed(() => {
  const chosen = anchor.value?.closest<HTMLElement>("[data-choice]") ?? null;
  if (!chosen || chosen === chosen.ownerDocument.documentElement) return undefined;
  return choice.value;
});
</script>

<template>
  <HoverCardRoot
    :open="open"
    :open-delay="delay"
    :close-delay="closeDelay"
    @update:open="setOpen"
  >
    <HoverCardTrigger ref="triggerRef" as-child>
      <slot name="trigger" />
    </HoverCardTrigger>

    <HoverCardPortal>
      <HoverCardContent
        v-bind="$attrs"
        class="ef-hover-card"
        data-hover-card=""
        :side="side"
        :align="align"
        :side-offset="4"
        :collision-padding="5"
        :data-theme="scopeTheme"
        :data-choice="scopeChoice"
      >
        <div v-if="header" class="ef-hover-card__head">
          <p v-if="hasTitle" class="ef-hover-card__title">
            <slot name="title">{{ title }}</slot>
          </p>
          <p v-if="hasDescription" class="ef-hover-card__description">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
        <slot />
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

<style scoped lang="scss">
/*
 * 面板根是 Teleport 出来的，Vue 的 scoped 标记落在 Reka 的定位容器上，
 * 不会落在真正的 .ef-hover-card 元素上。所以面板外壳一律走 :global；
 * 标题/说明在面板内部渲染，仍带 data-v，继续用普通 scoped 规则。
 *
 * 类名写两遍是为了压过 src/styles/_overlay-roots.scss 里的同名外壳规则。
 */
:global(.ef-hover-card.ef-hover-card) {
  /* 参考的 popoverPanel 组合了 menuPanel 的 min-w-40：短内容也至少 160px */
  min-width: 10rem;
  max-height: none;
  overflow: visible;
  overscroll-behavior: auto;
  opacity: 1;
  translate: 0 0;
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);
}

:global(.ef-hover-card.ef-hover-card::before) {
  scale: 1 1;
  animation: none;
  transition: scale var(--ef-duration-base) var(--ef-ease-exit);
}

:global(.ef-hover-card.ef-hover-card[data-state="open"]) {
  opacity: 1;
  translate: 0 0;
  animation: none;
}

:global(.ef-hover-card.ef-hover-card[data-state="open"]::before) {
  scale: 1 1;
  animation: none;
}

/* 进场从触发处挪 4px；位移只写在起点，退场不再移动。放在 open 之后才能压过它的终值 */
@starting-style {
  :global(.ef-hover-card.ef-hover-card[data-state="open"]) {
    opacity: 0;
    translate: var(--overlay-shift-x, 0px) var(--overlay-shift-y, 0px);
  }

  :global(.ef-hover-card.ef-hover-card[data-state="open"]::before) {
    scale: 0 1;
  }
}

/*
 * 退场只淡出，黄条跟着整块面板一起走。Reka 的 Presence 只等 animation，
 * 所以留一个不可见的 200ms 动画把节点挂住，真正可见的透明度走 transition。
 */
:global(.ef-hover-card.ef-hover-card[data-state="closed"]) {
  opacity: 0;
  translate: 0 0;
  animation: ef-hover-presence var(--ef-duration-fast) linear both;
}

:global(.ef-hover-card.ef-hover-card[data-state="closed"]::before) {
  scale: 1 1;
  animation: none;
}

@media (forced-colors: active) {
  :global(.ef-hover-card.ef-hover-card::before) {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  :global(.ef-hover-card.ef-hover-card) {
    transition: none;
  }

  :global(.ef-hover-card.ef-hover-card::before) {
    transition: none;
  }

  :global(.ef-hover-card.ef-hover-card[data-state="closed"]) {
    animation: none;
  }
}

.ef-hover-card__head {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-hover-card__title {
  color: var(--ef-ink);
  font-size: var(--ef-text-base);
  font-weight: 700;
  line-height: 1.6;
}

.ef-hover-card__description {
  color: var(--ef-ink-secondary);
}

/* 不可见，只负责让 Reka 的 Presence 等退场过渡走完 */
@keyframes ef-hover-presence {
  from {
    outline-color: transparent;
  }

  to {
    outline-color: transparent;
  }
}
</style>
