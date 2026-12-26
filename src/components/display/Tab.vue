<script lang="ts">
/*
 * 公开类型：自有 props + 原生 <button> 的属性面，方便 TSX / h() 使用。
 * 运行时只注册自有 props；原生属性不进 props，继续经 $attrs 落到 <button>。
 * value / disabled 由页签自己接管，从原生属性里去掉。
 */
import type { ButtonHTMLAttributes } from "vue";

type TabNativeProps = Omit<ButtonHTMLAttributes, "value" | "disabled"> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

export type TabOwnProps = {
  /** 这个页签的值；TabPanel 用同一个值配对。 */
  value: string;
  /** 禁用的页签仍可被读屏读到，但不参与点击与键盘激活。 */
  disabled?: boolean;
  /** 这一类有多少条，跟在文字后面；0 也会显示。 */
  count?: number;
};

/** 公开类型：自有 props + 原生 button 属性，包含 data-* 索引。 */
export type TabProps = TabOwnProps & TabNativeProps;
</script>

<script setup lang="ts">
/*
 * 一个页签。
 *
 * 用法：
 *   <Tab value="news">新闻</Tab>
 *   <Tab value="sealed" disabled>封存</Tab>
 *   <Tab value="open" :count="12">待领取</Tab>
 *
 * 必须放在 Tabs 里。选中只发生在 click：指针点击、Enter 在 keydown、Space 在 keyup
 * 都汇到同一条 click 路径（和原生 button 的激活时机一致），使用方在 @click 里
 * preventDefault 可以取消。键盘焦点、tabindex 和 ARIA 关联直接写在原生 button 上。
 * 三种变体的结构不同：block 多一个右侧箭头，capsule 多一层文字，wedge 直接把文字
 * 放在斜切底上。DOM 上只输出参考也有的 data-selected，不额外写 data-state 等钩子。
 */
import { computed } from "vue";
import { TriangleRight } from "../../icons/TriangleRight";
import { useTabsContext } from "./Tabs.vue";

defineOptions({ inheritAttrs: false });

/*
 * 运行时只用这个本地类型：不 extends 任何导入类型，编译器才能生成 props 声明。
 * 原生 button 的属性面放在上面的 TabProps 里，只参与类型。
 */
const props = withDefaults(defineProps<TabOwnProps>(), { disabled: false });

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
 * 和原生 button 同一套时序：Enter 在 keydown 激活，Space 在 keyup 激活。
 * 只补浏览器原生会发的 click，preventDefault 拦住它自己补发的第二次 click，
 * 使用方的 @click.prevent 对键盘也生效。Space 的 keydown 不拦截——按住不放
 * 只会走到这里就结束，松开才切换；页面级 keydown 监听也不会看到 defaultPrevented。
 */
function handleKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || props.disabled) return;
  if (event.key !== "Enter") return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).click();
}

function handleKeyup(event: KeyboardEvent) {
  if (event.defaultPrevented || props.disabled) return;
  if (event.key !== " " && event.key !== "Spacebar") return;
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
    原生 button 自己管焦点和 Enter / Space 的默认激活；role、aria-selected、
    aria-controls、tabindex 由这里给，页签值里的特殊字符已经换掉。$attrs 在前，
    使用方的 click 监听器先于下面的内部处理执行，preventDefault 才能取消选中。
    data-selected 是参考也有的选中钩子，不再额外输出 data-state / data-disabled /
    data-orientation，避免使用方按通用 data-* 选择器同时命中页签和面板。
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
    :class="classes"
    @click="handleClick"
    @keydown="handleKeydown"
    @keyup="handleKeyup"
  >
    <!-- 胶囊：文字单独一层，压在页签栏滑动的墨底之上 -->
    <span v-if="variant === 'capsule'" class="ef-tab__capsule-label">
      <slot /><span v-if="count !== undefined" class="ef-tab__count">{{ count }}</span>
    </span>

    <!-- 楔形：斜切底画在伪元素上，按钮本身不裁切，焦点环才完整 -->
    <template v-else-if="variant === 'wedge'">
      <slot /><span v-if="count !== undefined" class="ef-tab__count">{{ count }}</span>
    </template>

    <!-- 格子：激活时文字左移，右侧箭头块淡入 -->
    <template v-else>
      <span class="ef-tab__label">
        <slot /><span v-if="count !== undefined" class="ef-tab__count">{{ count }}</span>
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
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  color: var(--ef-ink);
  background: transparent;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

/*
 * 参考先判选中、再判禁用：选中且禁用的页签保留选中外观，指针也是默认箭头。
 * 只有未选中的禁用项才换成禁止指针和禁用灰。
 */
.ef-tab:disabled:not([data-selected]) {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

/* 数量比文字小一档；用透明度退后，选中后底色反转或变黄时仍跟着字色走 */
.ef-tab__count {
  margin-left: 0.375rem;
  font-family: var(--ef-font-tech);
  font-size: 0.8125em;
  font-weight: 400;
  opacity: 0.75;
  @include tabular;
}

/* --- block 格子 ---------------------------------------------------- */

.ef-tab--block {
  /* 分隔线和箭头块都是绝对定位，页签自身要做它们的包含块 */
  position: relative;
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

/*
 * 胶囊页签自身不定位：墨底由页签栏的 ::after 画，文字层自己 relative。
 * 参考的 capsuleBase 没有定位类，浏览器检查也断言页签是 static。
 */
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
  /* 斜切底画在绝对定位的 ::before 上；页签自身做包含块 */
  position: relative;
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

/*
 * 高对比模式：胶囊与楔形的底色会被系统整块换掉，改用系统的“选中”色。
 * 格子式不动：文字让位和箭头块在高对比模式下本来就看得出来，参考也没有为
 * block 写任何 forced-colors 覆盖。
 */
@media (forced-colors: active) {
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
