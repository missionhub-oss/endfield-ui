<script setup lang="ts">
/*
 * 折叠面板里的一节。
 *
 * 用法：
 *   <AccordionItem value="route" title="怎么改派路线">
 *     在调度台里选中批次，再选新的目的站。
 *   </AccordionItem>
 *
 *   <AccordionItem value="north" title="北区" extra="8 个站">
 *     <template #title>…</template>
 *     正文
 *   </AccordionItem>
 *
 * 标题写成“里面是什么”；标题右侧的 extra 在按钮里，不能放能点的东西。
 * title / extra 都可以用同名插槽覆盖。
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";

import {
  AccordionContent,
  AccordionHeader,
  AccordionItem as RekaAccordionItem,
  AccordionTrigger,
} from "reka-ui";
import { Minus } from "../../icons/Minus";
import { useAccordionContext } from "./Accordion.vue";

const props = withDefaults(
  defineProps<{
    /** 这一项的标识；Accordion 的 value 里放的就是它。 */
    value: string;
    /** 标题；#title 插槽优先。 */
    title?: string;
    /** 标题右侧、记号之前的补充；#extra 插槽优先。 */
    extra?: string;
    disabled?: boolean;
  }>(),
  { title: "", disabled: false },
);

const { size, level, searchable } = useAccordionContext();
const heading = computed(() => `h${level.value}`);
const itemRoot = ref<ComponentPublicInstance | null>(null);
const contentRoot = ref<ComponentPublicInstance | null>(null);

/* Reka 的 item 把 open 暴露在实例上：data 钩子和动画起点都读这一份状态 */
const isOpen = computed(
  () => (itemRoot.value as { open?: boolean } | null)?.open === true,
);
let hiddenObserver: MutationObserver | undefined;

function contentElement(): HTMLElement | null {
  const el = contentRoot.value?.$el;
  return el instanceof HTMLElement ? el : null;
}

/*
 * searchable 时 Reka 每收回一次都会重新写 hidden="until-found"；Vue 把 hidden
 * 当布尔属性写，会把字符串压成空串，页内查找第一次收起后就再也认不出这节正文。
 * 盯住 content 的 hidden 属性，一落成空串立刻补回字符串。
 */
function syncSearchableHidden() {
  const el = contentElement();
  if (!el || !el.hasAttribute("hidden")) return;
  const value = searchable.value ? "until-found" : "";
  if (el.getAttribute("hidden") !== value) el.setAttribute("hidden", value);
}

function observeContentHidden() {
  hiddenObserver?.disconnect();
  const el = contentElement();
  if (!el || typeof MutationObserver === "undefined") return;
  hiddenObserver = new MutationObserver(syncSearchableHidden);
  hiddenObserver.observe(el, { attributes: true, attributeFilter: ["hidden"] });
  syncSearchableHidden();
}

onMounted(observeContentHidden);
onBeforeUnmount(() => hiddenObserver?.disconnect());
watch([contentRoot, searchable], observeContentHidden, { flush: "post" });

/*
 * 收起动画的起点不能只在点标题时量：单选点另一项、受控外部改值、
 * searchable 的 beforematch 都会绕过标题 click。watch 在 DOM 更新前读旧状态，
 * 拿到的就是当前看得见的高度，跨项切换也不会先跳到满高。
 */
watch(
  () => (itemRoot.value as { open?: boolean } | null)?.open,
  () => {
    const el = contentElement();
    if (!el) return;
    el.style.setProperty(
      "--ef-accordion-start-height",
      `${el.getBoundingClientRect().height}px`,
    );
  },
  /* open 是 Reka 内部算出来的：同步跑在它重算的那一刻，DOM 还没换成新状态 */
  { flush: "sync" },
);

/* 动画结束后清掉临时高度，下一次程序化切换仍按满高 / 0 起算 */
function clearContentHeight(event: AnimationEvent) {
  const el = contentElement();
  if (!el || event.target !== el) return;
  el.style.removeProperty("--ef-accordion-start-height");
}

/*
 * 和原生按钮同一套时序：回车在 keydown 激活，空格在 keyup 激活；
 * 按住空格产生的重复 keydown 不切换。
 */
function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key === "Enter") {
    event.preventDefault();
    (event.currentTarget as HTMLElement).click();
  } else if (event.key === " ") {
    event.preventDefault();
  }
}

function onTriggerKeyup(event: KeyboardEvent) {
  if (event.key !== " ") return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).click();
}
</script>

<template>
  <RekaAccordionItem
    ref="itemRoot"
    :value="value"
    :disabled="disabled"
    :data-open="isOpen ? '' : undefined"
    class="ef-accordion-item"
  >
    <AccordionHeader :as="heading" class="ef-accordion-item__heading">
      <!--
        as-child：Reka 的 aria-expanded / aria-controls / data-state 都合并到这个按钮上。
        原生 disabled 固定为 false：禁用项仍然要能被聚焦，读屏靠 aria-disabled 知道。
        data-reka-collection-item 置空：Reka 靠它把方向键当组内导航，设计规范不要这套；
        去掉标记后它的 item 级处理器找不到目标，会原样放行，事件继续冒泡给祖先。
      -->
      <AccordionTrigger as-child>
        <button
          type="button"
          :disabled="false"
          :data-reka-collection-item="undefined"
          :data-panel-open="isOpen ? '' : undefined"
          :class="['ef-accordion-item__trigger', `ef-accordion-item__trigger--${size}`]"
          @keydown="onTriggerKeydown"
          @keyup="onTriggerKeyup"
        >
          <span class="ef-accordion-item__title">
            <slot name="title">{{ title }}</slot>
          </span>

          <!-- 插槽可能晚到或中途移除：容器常驻，空了由 :empty 收掉，不占 gap -->
          <span class="ef-accordion-item__extra">
            <template v-if="!$slots.extra && extra">{{ extra }}</template>
            <slot name="extra" />
          </span>

          <!-- 加号：两笔叠着，竖的那一笔在展开时转平，和横的重合成减号 -->
          <span class="ef-accordion-item__sign" aria-hidden="true">
            <Minus :size="16" />
            <Minus class="ef-accordion-item__sign-vertical" :size="16" />
          </span>
        </button>
      </AccordionTrigger>
    </AccordionHeader>

    <AccordionContent
      ref="contentRoot"
      :data-open="isOpen ? '' : undefined"
      class="ef-accordion-item__content"
      @animationend="clearContentHeight"
    >
      <div
        :class="[
          'ef-accordion-item__body',
          { 'ef-accordion-item__body--sm': size === 'sm' },
        ]"
      >
        <slot />
      </div>
    </AccordionContent>
  </RekaAccordionItem>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-accordion-item {
  border-bottom: 1px solid var(--ef-line);
}

.ef-accordion-item__heading {
  display: flex;
  margin: 0;
  font: inherit;
}

.ef-accordion-item__trigger {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  border: 0;
  padding-inline: 1rem;
  font-family: inherit;
  font-weight: 500;
  text-align: left;
  color: var(--ef-ink);
  background: transparent;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;

  /* 标题行高 40 / 48px；行距和参考的 text-sm / text-base 一致 */
  &--sm {
    min-height: 2.5rem;
    padding-block: 0.375rem;
    font-size: var(--ef-text-sm);
    line-height: 1.4;
  }

  &--md {
    min-height: 3rem;
    padding-block: 0.5rem;
    font-size: var(--ef-text-base);
    line-height: 1.6;
  }

  &:hover:not([data-disabled]) {
    background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  }

  /* 展开时标题加粗，给“这一项是开的”再一个不靠颜色的记号 */
  &[data-state="open"] {
    font-weight: 700;
  }

  &[data-disabled] {
    cursor: not-allowed;
    color: var(--ef-ink-disabled);
  }

  &[data-disabled]:hover {
    background: transparent;
  }
}

.ef-accordion-item__title {
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}

/* 计数、标签：在按钮里，不能放能点的东西 */
.ef-accordion-item__extra {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  font-weight: 400;
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

/* 没有 extra / 插槽被移除时不占位，标题到记号的 12px 间距也不会多出来 */
.ef-accordion-item__extra:empty {
  display: none;
}

.ef-accordion-item__trigger[data-disabled] .ef-accordion-item__extra {
  color: var(--ef-ink-disabled);
}

.ef-accordion-item__sign {
  position: relative;
  display: flex;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: var(--ef-ink-secondary);
}

.ef-accordion-item__trigger[data-disabled] .ef-accordion-item__sign {
  color: var(--ef-ink-disabled);
}

.ef-accordion-item__sign :deep(svg) {
  width: 1rem;
  height: 1rem;
}

/* 竖笔展开时转平，和横笔重合 */
.ef-accordion-item__sign-vertical {
  position: absolute;
  rotate: 90deg;
  transition: rotate var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-accordion-item__trigger[data-state="open"] .ef-accordion-item__sign-vertical {
  rotate: 0deg;
}

/*
 * 内容的高度从当前高度过渡到 0 / 实测高度，开合都用 --duration-base。
 * --ef-accordion-start-height 在状态变化时由脚本写入；没有时展开从 0、收起从满高起算。
 */
.ef-accordion-item__content {
  overflow: hidden;
}

.ef-accordion-item__content[data-state="open"] {
  animation: ef-accordion-open var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-accordion-item__content[data-state="closed"] {
  animation: ef-accordion-close var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-accordion-item__body {
  padding: 0 1rem 1rem;
}

.ef-accordion-item__body--sm {
  font-size: var(--ef-text-sm);
  line-height: 1.4;
}

@keyframes ef-accordion-open {
  from {
    height: var(--ef-accordion-start-height, 0px);
  }
  to {
    height: var(--reka-accordion-content-height);
  }
}

@keyframes ef-accordion-close {
  from {
    height: var(--ef-accordion-start-height, var(--reka-accordion-content-height));
  }
  to {
    height: 0;
  }
}

@media (forced-colors: active) {
  /* 打开项的常驻描边让开焦点：键盘聚焦时保留 2px focus-visible 环 */
  .ef-accordion-item__trigger[data-state="open"]:not(:focus-visible) {
    outline: 1px solid ButtonText;
    outline-offset: -1px;
  }

  .ef-accordion-item__trigger[data-disabled],
  .ef-accordion-item__trigger[data-disabled] .ef-accordion-item__extra,
  .ef-accordion-item__trigger[data-disabled] .ef-accordion-item__sign {
    color: GrayText;
  }
}
</style>
