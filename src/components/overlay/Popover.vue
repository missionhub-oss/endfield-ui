<script lang="ts">
/*
 * 气泡卡片：点击触发、里面可以操作的一小块面板。
 *
 * 用法：
 *   <Popover title="显示" description="只影响这一页。" side="bottom">
 *     <template #trigger><Button variant="light">显示设置</Button></template>
 *     <Checkbox v-model="thumbnails">缩略图</Checkbox>
 *     <PopoverClose>
 *       <Button size="sm">完成</Button>
 *     </PopoverClose>
 *   </Popover>
 *
 * 默认插槽 = 面板内容；#trigger = 触发按钮；#title / #description 可代替同名属性。
 * 不是模态：点别处、按 Esc、焦点移出去都会关。必须做完才能继续的用 Dialog。
 */
export type PopoverSide = "top" | "bottom" | "left" | "right";
export type PopoverAlign = "start" | "center" | "end";

export type PopoverProps = {
  /** 标题。有它时它就是面板的可访问名称；没有时自己传 aria-label */
  title?: string;
  /** 标题下的一行说明，会关联给读屏 */
  description?: string;
  /** 面板出现在触发按钮的哪一侧。默认 bottom */
  side?: PopoverSide;
  /** 和触发按钮的哪一边对齐。默认 start */
  align?: PopoverAlign;
  open?: boolean;
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import {
  computed,
  ref,
  useId,
  useSlots,
  watch,
  type ComponentPublicInstance,
} from "vue";
import {
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from "reka-ui";
import { useControllableState } from "../../composables/useControllableState";
import { elementOf, useOverlayScope } from "./overlay-style";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopoverProps>(), {
  side: "bottom",
  align: "start",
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

/* Reka 默认用触发按钮做名称；有标题时改指向标题，说明同理 */
const labelledBy = computed(() => (hasTitle.value ? { "aria-labelledby": titleId } : {}));
const describedBy = computed(() =>
  hasDescription.value ? { "aria-describedby": descriptionId } : {},
);

/*
 * Reka 默认把面板的 aria-labelledby 指回触发按钮。有标题时，等内容真正挂上后
 * 把名称改成标题本身；否则读屏听到的是“显示设置，按钮”，不是面板的标题。
 * 面板是异步组件 + 每次打开都会重渲染，所以在内容引用和 open 上都挂一次。
 */
const contentRef = ref<HTMLElement | null>(null);
const content = (value: Element | ComponentPublicInstance | null) => {
  contentRef.value =
    value instanceof HTMLElement
      ? value
      : elementOf(value as ComponentPublicInstance | null);
};

function namePanel(panel: HTMLElement | null) {
  if (!panel) return;
  const name =
    props.title ??
    panel.querySelector(".ef-popover__title")?.textContent?.trim();
  if (!name) return;
  panel.setAttribute("aria-label", name);
  panel.removeAttribute("aria-labelledby");
}

watch(
  [contentRef, open, () => props.title, hasTitle],
  () => {
    if (!open.value || !hasTitle.value) return;
    namePanel(contentRef.value);
  },
  { flush: "post" },
);

/* 面板挂在 body 下，把触发处的主题一起带过去 */
const triggerRef = ref<ComponentPublicInstance | null>(null);
const anchor = computed(() => elementOf(triggerRef.value));
const { theme, choice, sync } = useOverlayScope(anchor);
watch(open, (next) => {
  if (next) sync();
});
</script>

<template>
  <PopoverRoot :open="open" @update:open="setOpen">
    <PopoverTrigger ref="triggerRef" as-child>
      <slot name="trigger" />
    </PopoverTrigger>

    <PopoverPortal>
      <PopoverContent
        :ref="content"
        v-bind="{ ...$attrs, ...labelledBy, ...describedBy }"
        :aria-labelledby="hasTitle ? titleId : undefined"
        class="ef-popover"
        :side="side"
        :align="align"
        :side-offset="4"
        :data-theme="theme"
        :data-choice="choice"
      >
        <div v-if="header" class="ef-popover__head">
          <p v-if="hasTitle" :id="titleId" class="ef-popover__title">
            <slot name="title">{{ title }}</slot>
          </p>
          <p v-if="hasDescription" :id="descriptionId" class="ef-popover__description">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
        <slot />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style scoped lang="scss">
@use "./overlay-shared" as *;

.ef-popover {
  @include popover-panel;

  --ef-popover-shift-x: 0px;
  --ef-popover-shift-y: 0px;

  &[data-side="top"] {
    --ef-popover-shift-y: 4px;
  }

  &[data-side="bottom"] {
    --ef-popover-shift-y: -4px;
  }

  &[data-side="left"] {
    --ef-popover-shift-x: 4px;
  }

  &[data-side="right"] {
    --ef-popover-shift-x: -4px;
  }

  &[data-state="open"] {
    animation:
      ef-popover-fade-in var(--ef-duration-fast) var(--ef-ease-standard),
      ef-popover-shift-in var(--ef-duration-base) var(--ef-ease-exit);

    &::before {
      animation: ef-popover-bar-in var(--ef-duration-base) var(--ef-ease-exit);
    }
  }

  &[data-state="closed"] {
    animation: ef-popover-fade-out var(--ef-duration-fast) var(--ef-ease-standard);
  }
}

.ef-popover__head {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.ef-popover__title {
  color: var(--ef-ink);
  font-size: var(--ef-text-base);
  font-weight: 700;
  line-height: 1.6;
}

.ef-popover__description {
  color: var(--ef-ink-secondary);
}

@keyframes ef-popover-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ef-popover-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes ef-popover-shift-in {
  from {
    translate: var(--ef-popover-shift-x) var(--ef-popover-shift-y);
  }
}

@keyframes ef-popover-bar-in {
  from {
    transform: scaleX(0);
  }
}
</style>
