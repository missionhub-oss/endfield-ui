<script setup lang="ts">
/*
 * 一个页签。
 *
 * 用法：
 *   <Tab value="news">新闻</Tab>
 *   <Tab value="sealed" disabled>封存</Tab>
 *
 * 必须放在 Tabs 里。选中值与键盘焦点由 Reka 的 TabsTrigger 管理；
 * 三种变体的结构不同：block 多一个右侧箭头，capsule 多一层文字，
 * wedge 直接把文字放在斜切底上。
 */
import { computed } from "vue";
import { TabsTrigger } from "reka-ui";
import { TriangleRight } from "../../icons/TriangleRight";
import { useTabsContext } from "./Tabs.vue";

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

/*
 * Reka 在 mousedown 时已经切换了（真实鼠标点击一定先有 mousedown）。
 * 这里只补 detail === 0 的点击：键盘产生的 click 与测试里的 element.click()。
 * 这样真实点击不会重复通知，也保留程序化点击的可达性。
 */
function handleClick(event: MouseEvent) {
  if (props.disabled || event.defaultPrevented) return;
  if (event.detail !== 0) return;
  select(props.value);
}

const classes = computed(() => [
  "ef-tab",
  `ef-tab--${variant.value}`,
  `ef-tab--${size.value}`,
]);
</script>

<template>
  <!--
    as-child：Reka 管 role / aria-selected / data-state / tabindex / 方向键，
    id 和 aria-controls 由这里给，页签值里的特殊字符已经换掉。
  -->
  <TabsTrigger
    as-child
    :value="value"
    :disabled="disabled"
    :data-selected="selected ? '' : undefined"
  >
    <button
      type="button"
      :id="tabId"
      :aria-controls="panelId"
      :class="classes"
      :disabled="disabled"
      @click="handleClick"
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
  </TabsTrigger>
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

.ef-tab--block[data-selected] {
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

.ef-tab--capsule:disabled {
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

  .ef-tab--capsule:disabled {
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

  .ef-tab--wedge:disabled {
    color: GrayText;
  }
}
</style>
