<script lang="ts">
/*
 * 文字提示：悬停或键盘聚焦时出现的一句说明。
 *
 * 用法：
 *   <Tooltip content="添加到编队">
 *     <IconButton aria-label="添加"><Plus /></IconButton>
 *   </Tooltip>
 *
 *   <Tooltip side="bottom" :arrow="false" content="紧贴触发元素">
 *     <Button variant="text">说明</Button>
 *   </Tooltip>
 *
 * 默认插槽 = 触发元素（一个能接收 ref 与事件的元素）。内容也可以写成 #content。
 * 触屏上没有悬停；必要的信息不要只放在这里。
 */
export type TooltipSide = "top" | "bottom" | "left" | "right";
export type TooltipAlign = "start" | "center" | "end";

export type TooltipProps = {
  /** 提示的内容：一句话，不放交互元素 */
  content?: string | number;
  /** 出现在触发元素的哪一侧，放不下时自动翻到对面。默认 top */
  side?: TooltipSide;
  /** 和触发元素哪一边对齐。默认 center */
  align?: TooltipAlign;
  /** 悬停多久后出现，毫秒。默认 300；在 TooltipProvider 里跟随它 */
  delay?: number;
  /** 指向触发元素的小三角，默认有。关掉后提示贴着触发元素 */
  arrow?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  /** 不再出现 */
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import { computed, defineComponent, inject, ref, watch, type ComponentPublicInstance } from "vue";
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider as RekaTooltipProvider,
  TooltipRoot,
  TooltipTrigger,
  injectTooltipProviderContext,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import {
  TOOLTIP_DELAY_KEY,
  elementOf,
  useOverlayScope,
} from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TooltipProps>(), {
  side: "top",
  align: "center",
  arrow: true,
  disabled: false,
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

/* 没在 Provider 里时自己等 300ms；在 Provider 里不传 delay 就跟随它 */
const providerDelay = inject(TOOLTIP_DELAY_KEY, null);
const delayDuration = computed(() => props.delay ?? providerDelay?.value ?? 300);

/*
 * Reka 的 TooltipRoot 必须有 Provider。已经在我们自己的 TooltipProvider 里时
 * 直接透传（保住相邻提示的 skipDelay）；单独用时就地补一个默认 Provider。
 */
const SlotOnly = defineComponent({
  name: "EfTooltipSlot",
  setup(_, { slots }) {
    return () => slots.default?.();
  },
});
const inProvider = !!injectTooltipProviderContext(null);
const shell = inProvider ? SlotOnly : RekaTooltipProvider;
const shellProps = inProvider ? {} : { delayDuration: 300, skipDelayDuration: 400 };

/* 提示是一块和页面相反的颜色：把触发处的主题取反后带到 body 下 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor, true);
watch(open, (next) => {
  if (next) sync(); // 每次打开前重新取主题，页面切换后不会残留旧值
});
</script>

<template>
  <component :is="shell" v-bind="shellProps">
    <TooltipRoot
      :open="open"
      :delay-duration="delayDuration"
      :disabled="disabled"
      @update:open="setOpen"
    >
      <TooltipTrigger ref="triggerRef" as-child>
        <slot />
      </TooltipTrigger>

      <TooltipPortal>
        <TooltipContent
          v-bind="$attrs"
          class="ef-tooltip"
          :side="side"
          :align="align"
          :side-offset="arrow ? 8 : 2"
          :data-theme="theme"
          :data-choice="choice"
        >
          <span v-if="arrow" class="ef-tooltip__arrow" aria-hidden="true" />
          <slot name="content">{{ content }}</slot>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </component>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-tooltip {
  /* 透明的边线：高对比模式下背景被系统覆盖，边线会自己显形 */
  position: relative;
  z-index: var(--ef-z-overlay);
  max-width: 16rem;
  border: 1px solid transparent;
  background: var(--ef-surface-raised);
  padding: 0.375rem 0.625rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  overflow-wrap: anywhere;

  /* 进场从触发元素那一侧挪过来 4px；退场只淡出 */
  --ef-tooltip-shift-x: 0px;
  --ef-tooltip-shift-y: 0px;

  &[data-side="top"] {
    --ef-tooltip-shift-y: 4px;
  }

  &[data-side="bottom"] {
    --ef-tooltip-shift-y: -4px;
  }

  &[data-side="left"] {
    --ef-tooltip-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-tooltip-shift-x: -4px;
  }

  &[data-state="delayed-open"] {
    animation:
      ef-tooltip-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-tooltip-shift-in var(--ef-duration-fast) var(--ef-ease-standard);
  }

  /* 键盘聚焦、移到相邻提示时基元要它立刻出现，整个不过渡 */
  &[data-state="instant-open"] {
    animation: none;
  }

  &[data-state="closed"] {
    animation: ef-tooltip-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
}

/*
 * 小三角：8px 方块转 45°，只露出贴边的一半。
 * 位置跟着 data-side 走，和设计规范一样始终对准面板中线。
 */
.ef-tooltip__arrow {
  position: absolute;
  width: 0.5rem;
  height: 0.5rem;
  background: var(--ef-surface-raised);
  transform: rotate(45deg);
  pointer-events: none;

  @media (forced-colors: active) {
    display: none;
  }
}

.ef-tooltip[data-side="top"] .ef-tooltip__arrow {
  bottom: -4px;
  left: calc(50% - 4px);
}

.ef-tooltip[data-side="bottom"] .ef-tooltip__arrow {
  top: -4px;
  left: calc(50% - 4px);
}

.ef-tooltip[data-side="left"] .ef-tooltip__arrow {
  top: calc(50% - 4px);
  right: -4px;
}

.ef-tooltip[data-side="right"] .ef-tooltip__arrow {
  top: calc(50% - 4px);
  left: -4px;
}

@keyframes ef-tooltip-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-tooltip-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-tooltip-shift-in {
  from {
    translate: var(--ef-tooltip-shift-x) var(--ef-tooltip-shift-y);
  }
}
</style>
