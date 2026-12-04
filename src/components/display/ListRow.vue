<script lang="ts">
import type { Component } from "vue";

export type ListRowSize = "sm" | "md";
</script>

<script setup lang="ts">
/*
 * 一行一个条目。整行可点时只有一个可点击元素，不要在里面再嵌按钮。
 *
 * 用法：
 *   <ListRow end="42.5 m">管廊北段</ListRow>
 *   <ListRow selected end="118.0 m" @click="…">第三岩层</ListRow>
 *   <ListRow href="#north" end="42.5 m" description="// 采样">管廊北段</ListRow>
 *   <ListRow completed end="2026.10.05">校准传感器</ListRow>
 *
 * 左缘的黄条只表示“选中”，不要拿它表示类目。
 * 行带的选中是整行换主题：深色行变成白底墨字。
 */
import { computed, inject, ref, useSlots } from "vue";
import { listVariantKey, type ListVariant } from "./List.vue";

const props = withDefaults(
  defineProps<{
    /** 行首：图标、日期块、缩略图；#start 优先。 */
    start?: string | number;
    /** 行尾：数值或状态，右对齐、等宽；#end 优先。 */
    end?: string | number;
    /** 标题下的一行次要说明；#description 优先。 */
    description?: string | number;
    /** 选中：浅灰底 + 左缘黄条 + 标题加粗；行带里整行反转。 */
    selected?: boolean;
    /** 已完成：整行降一档对比，行尾前多一个低对比的描边词。 */
    completed?: boolean;
    /** 完成态的描边词，默认 DONE；传 null 去掉。 */
    completedWord?: string | null;
    /** 40px 或 48px 行高。 */
    size?: ListRowSize;
    /** 传了就整行渲染成链接。 */
    href?: string;
    target?: string;
    rel?: string;
    /** 用这个元素代替 <a>（路由库的链接组件）。 */
    as?: string | Component;
    /** 传了（且没有链接）就整行渲染成按钮。 */
    onClick?: (event: MouseEvent) => void;
    disabled?: boolean;
  }>(),
  {
    selected: false,
    completed: false,
    completedWord: "DONE",
    size: "md",
    disabled: false,
  },
);

const slots = useSlots();
const variant = inject(listVariantKey, ref<ListVariant>("plain"));
const band = computed(() => variant.value === "band");

const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const isButton = computed(() => !isLink.value && props.onClick !== undefined);
const interactive = computed(
  () => (isLink.value || isButton.value) && !props.disabled,
);
const tag = computed(() => {
  if (props.as) return props.as;
  if (isLink.value) return "a";
  if (isButton.value) return "button";
  return "div";
});

const hasStart = computed(
  () => props.start !== undefined || slots.start !== undefined,
);
const hasEnd = computed(() => props.end !== undefined || slots.end !== undefined);
const hasDescription = computed(
  () => props.description !== undefined || slots.description !== undefined,
);

function handleClick(event: MouseEvent) {
  if (isLink.value && props.disabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.(event);
}
</script>

<template>
  <li
    class="ef-list-row"
    :class="{ 'ef-list-row--band': band }"
    :data-theme="band ? (selected ? 'light' : 'dark') : undefined"
    :data-selected="selected ? '' : undefined"
    :data-completed="completed ? '' : undefined"
  >
    <component
      :is="tag"
      class="ef-list-row__control"
      :class="{
        'is-selected': selected,
        'is-completed': completed,
        'is-disabled': disabled,
        'is-interactive': interactive,
        'is-band': band,
      }"
      :data-size="size"
      :href="isLink && !disabled ? href : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
      :type="tag === 'button' ? 'button' : undefined"
      :disabled="tag === 'button' ? disabled : undefined"
      :role="isLink && disabled ? 'link' : undefined"
      :aria-disabled="isLink && disabled ? 'true' : undefined"
      :aria-current="isLink && selected ? 'true' : undefined"
      :aria-pressed="tag === 'button' ? selected : undefined"
      @click="handleClick"
    >
      <span v-if="hasStart" class="ef-list-row__start">
        <slot name="start">{{ start }}</slot>
      </span>

      <span class="ef-list-row__body">
        <span class="ef-list-row__title" :class="{ 'is-selected': selected }">
          <slot />
          <span v-if="completed" class="ef-list-row__spoken">（已完成）</span>
        </span>
        <span
          v-if="hasDescription"
          class="ef-list-row__description"
          :class="{ 'is-disabled': disabled }"
        >
          <slot name="description">{{ description }}</slot>
        </span>
      </span>

      <!-- 排在标题和行尾数值之间，不压在任何文字上；行很窄时让给标题 -->
      <span
        v-if="completed && completedWord !== null"
        class="ef-list-row__word"
        :data-size="size"
        aria-hidden="true"
      >
        {{ completedWord }}
      </span>

      <span
        v-if="hasEnd"
        class="ef-list-row__end"
        :class="{
          'is-disabled': disabled,
          'is-selected': selected,
        }"
      >
        <slot name="end">{{ end }}</slot>
      </span>
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-list-row {
  line-height: 1.4;
  container-type: inline-size;
}

.ef-list-row__control {
  position: relative;
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.75rem;
  padding-inline: 1rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: none;

  &[data-size="sm"] { min-height: 2.5rem; padding-block: 0.5rem; }
  &[data-size="md"] { min-height: 3rem; padding-block: 0.625rem; }

  &.is-completed { color: var(--ef-ink-secondary); }

  &.is-selected:not(.is-band) {
    background: var(--ef-surface-muted);

    &::before {
      content: "";
      position: absolute;
      inset-block: 0;
      left: 0;
      width: 0.25rem;
      background: var(--ef-action);
    }
  }

  &.is-interactive {
    transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
    @include focus-ring-inset;
  }

  &.is-interactive:not(.is-selected) {
    &:hover { background: color-mix(in srgb, var(--ef-ink) 5%, transparent); }
    &:active { background: color-mix(in srgb, var(--ef-ink) 10%, transparent); }
  }

  &.is-disabled {
    cursor: not-allowed;
    color: var(--ef-ink-disabled);
  }

  &.is-band {
    border: 1px solid var(--ef-line);
    background: var(--ef-surface);
    color: var(--ef-ink);
  }

  /* 行带的底是实色：悬停换成提亮一档的实色，半透明的底会把画布透出来 */
  &.is-band.is-interactive:not(.is-selected) {
    &:hover { background: var(--ef-surface-raised); }
    &:active { background: var(--ef-surface-muted); }
  }

  &.is-band.is-completed { color: var(--ef-ink-secondary); }
  &.is-band.is-disabled { color: var(--ef-ink-disabled); }
}

.ef-list-row__start {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

.ef-list-row__body {
  min-width: 0;
  flex: 1 1 0;
}

.ef-list-row__title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-selected { font-weight: 700; }
}

.ef-list-row__description {
  display: block;
  overflow: hidden;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-disabled { color: var(--ef-ink-disabled); }
}

/* 描边词不能比一行文字高，否则会把行撑开 */
.ef-list-row__word {
  display: none;
  flex-shrink: 0;
  color: transparent;
  font-family: var(--ef-font-display);
  font-weight: 800;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
  -webkit-text-stroke: 1.5px
    var(--ghost-ink, color-mix(in srgb, var(--ef-ink) 22%, transparent));
}

.ef-list-row__word[data-size="sm"] { font-size: var(--ef-text-lg); }
.ef-list-row__word[data-size="md"] { font-size: var(--ef-text-xl); }

@container (min-width: 24rem) {
  .ef-list-row__word { display: block; }
}

.ef-list-row__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
  @include tabular;

  &.is-selected { color: var(--ef-ink); }
  &.is-disabled { color: var(--ef-ink-disabled); }
}

.ef-list-row__spoken { @include sr-only; }

@media (forced-colors: active) {
  .ef-list-row__control.is-selected {
    border: 2px solid Highlight;
  }
}
</style>
