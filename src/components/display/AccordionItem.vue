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
  onMounted,
  onUpdated,
  ref,
  useSlots,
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

const slots = useSlots();
const { size, level, searchable } = useAccordionContext();
const heading = computed(() => `h${level.value}`);
const hasExtra = computed(
  () => !!props.extra || slots.extra !== undefined,
);
const contentRoot = ref<ComponentPublicInstance | null>(null);

/*
 * Vue 把 hidden 当布尔属性写，会把 Reka 的 "until-found" 压成空串；
 * 这里在每次更新后补回字符串，浏览器页内查找才会把收起的内容展开。
 */
function syncSearchableHidden() {
  if (!searchable.value) return;
  const el = contentRoot.value?.$el;
  if (!(el instanceof HTMLElement)) return;
  if (el.hasAttribute("hidden")) el.setAttribute("hidden", "until-found");
}

onMounted(syncSearchableHidden);
onUpdated(syncSearchableHidden);

/* 切换前记下内容区此刻的高度，动画从看得见的位置接着走，中途反向也不会跳 */
function rememberContentHeight() {
  const el = contentRoot.value?.$el;
  if (!(el instanceof HTMLElement)) return;
  el.style.setProperty(
    "--ef-accordion-start-height",
    `${el.getBoundingClientRect().height}px`,
  );
}

/* 动画结束后清掉临时高度，下一次程序化切换仍按满高 / 0 起算 */
function clearContentHeight(event: AnimationEvent) {
  const el = contentRoot.value?.$el;
  if (!(el instanceof HTMLElement) || event.target !== el) return;
  el.style.removeProperty("--ef-accordion-start-height");
}

/*
 * Reka 在 item 根上把 ↑/↓/←/→/Home/End 当方向键：会挪走焦点，还 preventDefault 掉页面滚动。
 * 设计规范明确不要这套——标题是 Tab 停靠点，方向键留给页面滚动。
 * 在按钮上拦住不让它冒泡，也不 preventDefault，滚动交还浏览器。
 */
function onTriggerKeydown(event: KeyboardEvent) {
  if (
    event.key === "ArrowUp" ||
    event.key === "ArrowDown" ||
    event.key === "ArrowLeft" ||
    event.key === "ArrowRight" ||
    event.key === "Home" ||
    event.key === "End"
  ) {
    event.stopPropagation();
    return;
  }

  /*
   * 和原生按钮同一套时序：回车在 keydown 激活，空格在 keyup 激活；
   * 按住空格产生的重复 keydown 不切换。
   */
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
    :value="value"
    :disabled="disabled"
    class="ef-accordion-item"
  >
    <AccordionHeader
      :as="heading"
      class="ef-accordion-item__heading"
      @click.capture="rememberContentHeight"
    >
      <!--
        as-child：Reka 的 aria-expanded / aria-controls / data-state 都合并到这个按钮上。
        原生 disabled 固定为 false：禁用项仍然要能被聚焦，读屏靠 aria-disabled 知道。
      -->
      <AccordionTrigger as-child>
        <button
          type="button"
          :disabled="false"
          :class="['ef-accordion-item__trigger', `ef-accordion-item__trigger--${size}`]"
          @keydown="onTriggerKeydown"
          @keyup="onTriggerKeyup"
        >
          <span class="ef-accordion-item__title">
            <slot name="title">{{ title }}</slot>
          </span>

          <span v-if="hasExtra" class="ef-accordion-item__extra">
            <slot name="extra">{{ extra }}</slot>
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
 * --ef-accordion-start-height 在点击前由脚本写入；没有时展开从 0、收起从满高起算。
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
  .ef-accordion-item__trigger[data-state="open"] {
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
