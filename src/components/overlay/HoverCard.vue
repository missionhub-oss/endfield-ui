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
import { computed, ref, useId, useSlots, watch, type ComponentPublicInstance } from "vue";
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

const titleId = useId();
const descriptionId = useId();
const hasTitle = computed(() => props.title !== undefined || !!slots.title);
const hasDescription = computed(() => props.description !== undefined || !!slots.description);
const header = computed(() => hasTitle.value || hasDescription.value);

const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
watch(open, (next) => {
  if (next) sync();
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
        :data-theme="theme"
        :data-choice="choice"
      >
        <div v-if="header" class="ef-hover-card__head">
          <p v-if="hasTitle" :id="titleId" class="ef-hover-card__title">
            <slot name="title">{{ title }}</slot>
          </p>
          <p v-if="hasDescription" :id="descriptionId" class="ef-hover-card__description">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
        <slot />
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-hover-card {
  @include popover-panel;

  --ef-hover-shift-x: 0px;
  --ef-hover-shift-y: 0px;

  &[data-side="top"] {
    --ef-hover-shift-y: 4px;
  }

  &[data-side="bottom"] {
    --ef-hover-shift-y: -4px;
  }

  &[data-side="left"] {
    --ef-hover-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-hover-shift-x: -4px;
  }

  &[data-state="open"] {
    animation:
      ef-hover-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-hover-shift-in var(--ef-duration-base) var(--ef-ease-exit);

    &::before {
      animation: ef-hover-bar-in var(--ef-duration-base) var(--ef-ease-exit);
    }
  }

  &[data-state="closed"] {
    animation: ef-hover-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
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
  line-height: 1.3;
}

.ef-hover-card__description {
  color: var(--ef-ink-secondary);
}

@keyframes ef-hover-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-hover-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-hover-shift-in {
  from {
    translate: var(--ef-hover-shift-x) var(--ef-hover-shift-y);
  }
}

@keyframes ef-hover-bar-in {
  from {
    transform: scaleX(0);
  }
}
</style>
