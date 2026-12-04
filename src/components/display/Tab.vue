<script setup lang="ts">
/*
 * 一个页签。
 *
 * 用法：
 *   <Tab value="news">新闻</Tab>
 *   <Tab value="sealed" disabled>封存</Tab>
 *
 * 必须放在 Tabs 里。选中只发生在 click：指针点击、Enter / Space 都汇到同一个
 * 处理函数，使用方在 @click 里 preventDefault 可以取消。键盘焦点、tabindex 和
 * ARIA 关联直接写在原生 button 上。三种变体的结构不同：block 多一个右侧箭头，
 * capsule 多一层文字，wedge 直接把文字放在斜切底上。
 */
import { computed } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";
import { useTabsContext } from "./Tabs.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 这个页签的值；TabPanel 用同一个值配对。 */
    value: string;
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const { value: current, variant, size, select, idFor } = useTabsContext("Tab");
const selected = computed(() => current.value === props.value);
const tabId = computed(() => idFor("tab", props.value));
const panelId = computed(() => idFor("panel", props.value));

/* 指针和键盘都只在这里选中；@click.prevent 会先跑，defaultPrevented 时取消 */
function handleClick(event: MouseEvent) {
  if (props.disabled || event.defaultPrevented) return;
  select(props.value);
}

/*
 * 原生 button 在真实浏览器里会为 Enter / Space 补发 click。这里显式补一次，
 * 让 jsdom 与真实浏览器走同一条 click 路径，使用方的 @click.prevent 对键盘
 * 也生效；preventDefault 同时拦住浏览器自己会补发的第二次 click。
 */
function handleKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || props.disabled) return;
  if (
    event.key !== "Enter" &&
    event.key !== " " &&
    event.key !== "Spacebar"
  ) {
    return;
  }
  event.preventDefault();
  (event.currentTarget as HTMLElement).click();
}

const classes = computed(() => [
  "ef-tab",
  `ef-tab--${variant.value}`,
  `ef-tab--${size.value}`,
]);
</script>

<template>
  <!--
    原生 button 自己管焦点和 Enter / Space；role、aria-selected、aria-controls、
    tabindex 由这里给，页签值里的特殊字符已经换掉。$attrs 在前，使用方的 click
    监听器先于下面的内部处理执行，preventDefault 才能取消选中。
  -->
  <button
    v-bind="$attrs"
    type="button"
    role="tab"
    :id="tabId"
    :aria-selected="selected ? 'true' : 'false'"
    :aria-controls="panelId"
    :tabindex="selected ? 0 : -1"
    :disabled="disabled"
    :data-selected="selected ? '' : undefined"
    :data-state="selected ? 'active' : 'inactive'"
    :data-disabled="disabled ? '' : undefined"
    data-orientation="horizontal"
    :class="classes"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <!-- 胶囊：文字单独一层，压在页签栏滑动的墨底之上 -->
    <span v-if="variant === 'capsule'" class="ef-tab__capsule-label">
      <slot />
    </span>

    <!-- 楔形：斜切底画在伪元素上，按钮本身不裁切，焦点环才完整 -->
    <template v-else-if="variant === 'wedge'">
      <slot />
    </template>

    <!-- 格子：激活时文字左移，右侧箭头块淡入 -->
    <template v-else>
      <span class="ef-tab__label">
        <slot />
      </span>
      <span class="ef-tab__arrow" aria-hidden="true">
        <TriangleRight :size="size === 'sm' ? 10 : 12" />
      </span>
    </template>
  </button>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-tab {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  color: var(--ef-ink);
  background: transparent;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-tab:disabled {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

/* --- block 格子 ---------------------------------------------------- */

.ef-tab--block {
  @include focus-ring-inset;
}

/* 页签之间的竖线：2px、三分之二高、不通顶；紧挨激活项的两条让给它的底色 */
.ef-tab--block::before {
  content: "";
  position: absolute;
  top: 16.666%;
  left: 0;
  width: 2px;
  height: 66.666%;
  background: var(--ef-line);
}

.ef-tab--block:first-child::before,
.ef-tab--block[data-selected]::before,
.ef-tab--block[data-selected] + .ef-tab--block::before {
  display: none;
}

.ef-tab--block.ef-tab--sm {
  height: 2.25rem;
  padding-inline: 1.75rem;
  font-size: var(--ef-text-base);
}

.ef-tab--block.ef-tab--md {
  height: 2.5rem;
  padding-inline: 2rem;
  font-size: var(--ef-text-lg);
}

/* 选中优先于禁用：参考先判 selected，选中的禁用项仍是墨色字 */
.ef-tab--block[data-selected] {
  color: var(--ef-ink);
  background: var(--ef-surface-muted);
}

.ef-tab--block:hover:not(:disabled, [data-selected]) {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-tab__label {
  transition: translate var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-tab--block.ef-tab--sm[data-selected] .ef-tab__label {
  translate: -0.625rem 0;
}

.ef-tab--block.ef-tab--md[data-selected] .ef-tab__label {
  translate: -0.75rem 0;
}

/* 激活时出现的箭头块；不激活时只占位、不接收指针 */
.ef-tab__arrow {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  color: var(--ef-ink);
  background: var(--ef-surface-raised);
  opacity: 0;
  translate: 0 -50%;
  transition: opacity var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-tab--block.ef-tab--sm .ef-tab__arrow {
  right: 0.375rem;
  width: 1.25rem;
  height: 1.25rem;
}

.ef-tab--block.ef-tab--md .ef-tab__arrow {
  right: 0.5rem;
  width: 1.5rem;
  height: 1.5rem;
}

.ef-tab--block[data-selected] .ef-tab__arrow {
  opacity: 1;
}

/* --- capsule 胶囊 -------------------------------------------------- */

.ef-tab--capsule {
  @include focus-ring;
  border: 1px solid var(--ef-line-strong);
  border-radius: 999px;
}

.ef-tab--capsule.ef-tab--sm {
  height: 1.75rem;
  padding-inline: 0.75rem;
  font-size: var(--ef-text-xs);
}

.ef-tab--capsule.ef-tab--md {
  height: 2rem;
  padding-inline: 1rem;
  font-size: var(--ef-text-sm);
}

.ef-tab--capsule:hover:not(:disabled, [data-selected]) {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-tab--capsule[data-selected] {
  border-color: transparent;
  color: var(--ef-ink-inverse);
  background: var(--ef-surface-inverse);
}

/* 选中的禁用胶囊保留反色底；只有未选中的禁用项走灰边透明底 */
.ef-tab--capsule:disabled:not([data-selected]) {
  border-color: var(--ef-line);
  background: transparent;
}

.ef-tab__capsule-label {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: inherit;
}

/* --- wedge 楔形 ---------------------------------------------------- */

.ef-tab--wedge {
  @include focus-ring-inset;
  isolation: isolate;
}

/* 斜切的底：按钮右侧多留 10px，正好被斜边吃掉 */
.ef-tab--wedge::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -10;
  background: transparent;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include wedge-r(10px);
}

.ef-tab--wedge.ef-tab--sm {
  height: 2.25rem;
  padding-left: 1.25rem;
  padding-right: 2rem;
  font-size: var(--ef-text-base);
}

.ef-tab--wedge.ef-tab--md {
  height: 2.5rem;
  padding-left: 1.5rem;
  padding-right: 2.25rem;
  font-size: var(--ef-text-lg);
}

.ef-tab--wedge:hover:not(:disabled, [data-selected])::before {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
}

.ef-tab--wedge[data-selected] {
  color: var(--ef-on-action);
}

.ef-tab--wedge[data-selected]::before {
  background: var(--ef-action);
}

/*
 * 选中的黄楔上不能用普通的焦点色：暗色主题下它也是黄的。
 * 换成压得住黄底的字色，并再往里收 2px，免得在暗色页面上和页面分不开。
 */
.ef-tab--wedge[data-selected]:focus-visible {
  outline-color: var(--ef-on-action);
  outline-offset: -4px;
}

/* 高对比模式：底色的差别被系统抹掉，选中的格子与楔形改用系统的“选中”色 */
@media (forced-colors: active) {
  .ef-tab--block::before {
    background: ButtonText;
  }

  .ef-tab--block[data-selected] {
    forced-color-adjust: none;
    color: HighlightText;
    background: Highlight;
  }

  .ef-tab--block[data-selected] .ef-tab__arrow {
    color: HighlightText;
    background: Highlight;
  }

  .ef-tab--capsule {
    border-color: ButtonText;
  }

  .ef-tab--capsule[data-selected] {
    forced-color-adjust: none;
    border-color: Highlight;
    color: HighlightText;
    background: Highlight;
  }

  .ef-tab--capsule:disabled:not([data-selected]) {
    border-color: GrayText;
    color: GrayText;
  }

  .ef-tab--capsule[data-selected]:focus-visible {
    outline-color: Highlight;
  }

  .ef-tab--wedge[data-selected] {
    forced-color-adjust: none;
    color: HighlightText;
  }

  .ef-tab--wedge[data-selected]::before {
    background: Highlight;
  }

  .ef-tab--wedge[data-selected]:focus-visible {
    outline-color: HighlightText;
  }

  .ef-tab--wedge:disabled:not([data-selected]) {
    color: GrayText;
  }
}
</style>
