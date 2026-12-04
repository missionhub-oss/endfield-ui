<script lang="ts">
import type { Component } from "vue";

export type ListRowSize = "sm" | "md";

/* 这些 DOM 属性属于行容器本身；to、replace 等路由属性交给可点元素 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

const isRootAttr = (name: string) =>
  // RouterLink 的 prop 恰好也是 aria- 开头，但它属于链接组件
  name !== "aria-current-value" &&
  (name === "class" ||
    name === "style" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(name));
</script>

<script setup lang="ts">
/*
 * 一行一个条目。整行可点时只有一个可点击元素，不要在里面再嵌按钮。
 *
 * 用法：
 *   <ListRow end="42.5 m">管廊北段</ListRow>
 *   <ListRow selected end="118.0 m" @click="…">第三岩层</ListRow>
 *   <ListRow href="#north" end="42.5 m" description="// 采样">管廊北段</ListRow>
 *   <ListRow :as="RouterLink" to="/records/7" end="2026.10.05">排水泵检修记录</ListRow>
 *   <ListRow completed end="2026.10.05">校准传感器</ListRow>
 *
 * 左缘的黄条只表示“选中”，不要拿它表示类目。
 * 行带的选中是整行换主题：深色行变成白底墨字。
 */
import { computed, inject, ref, useAttrs, useSlots } from "vue";
import GhostText from "../motif/GhostText.vue";
import { listVariantKey, type ListVariant } from "./List.vue";

/* class / style 与 DOM 属性留在 <li>；链接/按钮行只把路由属性交给那个元素 */
defineOptions({ inheritAttrs: false });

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
    // 显式给 undefined，避免 Vue 把未传的布尔 prop 转成 false
    selected: undefined,
    completed: false,
    completedWord: "DONE",
    size: "md",
    disabled: false,
  },
);

const slots = useSlots();
const attrs = useAttrs();
const variant = inject(listVariantKey, ref<ListVariant>("plain"));
const band = computed(() => variant.value === "band");

const rootClass = computed(() => attrs.class);
const rootStyle = computed(() => attrs.style);
const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

/* 调用方给单行指定的主题优先；没传时行带自己决定深浅 */
const rowTheme = computed<string | undefined>(() => {
  const override = restAttrs.value["data-theme"] as string | undefined;
  if (override !== undefined) return override;
  if (!band.value) return undefined;
  return props.selected ? "light" : "dark";
});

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

const liAttrs = computed(() => {
  if (!isLink.value && !isButton.value) return restAttrs.value;
  const attrsOnRoot: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(restAttrs.value)) {
    if (isRootAttr(name)) attrsOnRoot[name] = value;
  }
  return attrsOnRoot;
});
const controlAttrs = computed(() => {
  if (!isLink.value && !isButton.value) return {};
  const attrsOnControl: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(restAttrs.value)) {
    if (!isRootAttr(name)) attrsOnControl[name] = value;
  }
  return attrsOnControl;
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

/*
 * 只把当前形态真正用得上的属性交给链接/按钮。
 * 显式绑 undefined 会覆盖自定义链接组件自己的 href，所以按条件拼对象；
 * 其余属性（例如路由库的 to）原样落到 as 组件上。
 */
const controlProps = computed(() => ({
  ...controlAttrs.value,
  ...(tag.value === "button"
    ? { type: "button", disabled: props.disabled }
    : {}),
  ...(isLink.value && props.href !== undefined && !props.disabled
    ? { href: props.href }
    : {}),
  ...(isLink.value && props.target !== undefined
    ? { target: props.target }
    : {}),
  ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
  ...(isLink.value && props.disabled
    ? { role: "link", "aria-disabled": "true" }
    : {}),
  ...(isLink.value && props.selected ? { "aria-current": "true" } : {}),
  // 只有声明了 selected 的行才是“可切换”的
  ...(tag.value === "button" && props.selected !== undefined
    ? { "aria-pressed": props.selected }
    : {}),
  ...((isButton.value ||
    (isLink.value && (props.disabled || props.onClick !== undefined)))
    ? { onClick: handleClick }
    : {}),
}));
</script>

<template>
  <li
    v-bind="liAttrs"
    :class="['ef-list-row', { 'ef-list-row--band': band }, rootClass]"
    :style="rootStyle"
    :data-theme="rowTheme"
    :data-selected="selected ? '' : undefined"
    :data-completed="completed ? '' : undefined"
  >
    <component
      :is="tag"
      v-bind="controlProps"
      class="ef-list-row__control"
      :class="{
        'is-selected': selected,
        'is-completed': completed,
        'is-disabled': disabled,
        'is-interactive': interactive,
        'is-band': band,
      }"
      :data-size="size"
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
      <GhostText
        v-if="completed && completedWord !== null"
        variant="outline"
        class="ef-list-row__word"
        :data-size="size"
      >
        {{ completedWord }}
      </GhostText>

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
  /* 标题继承 1.5；说明与行尾在各自字阶里覆盖 */
  line-height: 1.5;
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
    transition-property:
      color, background-color, border-color, outline-color, text-decoration-color,
      fill, stroke;
    transition-duration: var(--ef-duration-fast);
    transition-timing-function: var(--ef-ease-standard);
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
  /* text-xs 的行高 */
  line-height: 1.25;
  color: var(--ef-ink-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-disabled { color: var(--ef-ink-disabled); }
}

/* 描边词的排印与装饰规则来自 GhostText，这里只管显示时机和字号 */
.ef-list-row__word {
  display: none;
  flex-shrink: 0;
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
  /* text-sm 的行高 */
  line-height: 1.4;
  color: var(--ef-ink-secondary);
  @include tabular;

  &.is-selected { color: var(--ef-ink); }
  &.is-disabled { color: var(--ef-ink-disabled); }
}

.ef-list-row__spoken { @include sr-only; }

/* 装饰层在高对比与打印下整个去掉；写在组件末尾以压过容器查询的显示 */
@media (forced-colors: active), print {
  .ef-list-row__word { display: none; }
}
</style>
