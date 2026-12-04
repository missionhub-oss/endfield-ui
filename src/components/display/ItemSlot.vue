<script lang="ts">
/* 公开类型：稀有度是固定的四档，比例只有正方形和 4:5。 */
import type { Component } from "vue";

export type ItemSlotRarity = 1 | 2 | 3 | 4;
export type ItemSlotRatio = "1/1" | "4/5";
</script>

<script setup lang="ts">
/*
 * 物品格：矩阵里的一个格子——图标、数量、稀有度。
 *
 * 用法：
 *   <ItemSlot name="合金锭" :count="128" :rarity="2">
 *     <OreIcon :size="32" />
 *   </ItemSlot>
 *   <ItemSlot name="密封货箱" :count="2" :rarity="4" is-new locked />
 *   <ItemSlot name="合金锭" href="/item/1" selected>…</ItemSlot>
 *   <ItemSlot name="过期试剂" unavailable="售罄" disabled @click="…">…</ItemSlot>
 *
 * 整格只有一个可点击元素；宽度跟网格走。稀有度是底部向上消散的渐变，
 * 左缘另有一列同样个数的小菱形。选中时角括号画在格子之外 4px。
 */
import { computed, useSlots } from "vue";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";

const props = withDefaults(
  defineProps<{
    /** 物品名称。格子里只有图标，这句是给读屏的。 */
    name: string;
    /** 完整的读屏文字；缺省由名称、数量、稀有度与状态拼出来。 */
    label?: string;
    /** 右下角的数量。 */
    count?: string | number;
    /** 稀有度 1 – 4。 */
    rarity?: ItemSlotRarity;
    /** 正方形（默认）或 4:5。 */
    ratio?: ItemSlotRatio;
    /** 选中：四角出现角括号。 */
    selected?: boolean;
    /** 锁定：左下角一个锁，卡面不变灰。 */
    locked?: boolean;
    /** 未获得（图鉴）：内容换成准星占位符。 */
    unowned?: boolean;
    /** 新获得：左上角的黄签。 */
    isNew?: boolean;
    /** 黄签上的字，默认 NEW。 */
    newLabel?: string;
    /** 右上角小圆位：已装备者的头像或简称。 */
    badge?: string | number;
    /** 售罄 / 不可用：整卡压一层遮罩；传文字会写在遮罩上。 */
    unavailable?: boolean | string;
    /** 传了就整格渲染成链接。 */
    href?: string;
    target?: string;
    rel?: string;
    /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理。 */
    as?: string | Component;
    /** 传了（且没有链接）就整格渲染成按钮。 */
    onClick?: (event: MouseEvent) => void;
    disabled?: boolean;
  }>(),
  {
    ratio: "1/1",
    selected: false,
    locked: false,
    unowned: false,
    isNew: false,
    newLabel: "NEW",
    unavailable: false,
    disabled: false,
  },
);

const slots = useSlots();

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

const hasCount = computed(
  () => props.count !== undefined || slots.count !== undefined,
);
const hasBadge = computed(
  () => props.badge !== undefined || slots.badge !== undefined,
);
const isUnavailable = computed(() => props.unavailable !== false);
const unavailableText = computed(() =>
  typeof props.unavailable === "string" ? props.unavailable : undefined,
);

/* 图标、数量、角标都只是画法；读屏拿到的是这一句完整的话 */
const spoken = computed(
  () =>
    props.label ??
    [
      props.name,
      hasCount.value &&
        (typeof props.count === "string" || typeof props.count === "number")
        ? `数量 ${props.count}`
        : "",
      props.rarity ? `稀有度 ${props.rarity}` : "",
      props.isNew ? "新获得" : "",
      props.unowned ? "未获得" : "",
      props.locked ? "已锁定" : "",
      isUnavailable.value ? (unavailableText.value ?? "不可用") : "",
    ]
      .filter(Boolean)
      .join("，"),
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
  <div
    class="ef-item-slot"
    :class="`ef-item-slot--${ratio === '4/5' ? 'portrait' : 'square'}`"
    :data-selected="selected ? '' : undefined"
    :data-rarity="rarity"
  >
    <component
      :is="tag"
      class="ef-item-slot__face"
      :class="{
        'is-interactive': interactive,
        'is-selected': selected,
      }"
      :href="isLink && !disabled ? href : undefined"
      :target="isLink ? target : undefined"
      :rel="isLink ? rel : undefined"
      :type="tag === 'button' ? 'button' : undefined"
      :disabled="tag === 'button' ? disabled : undefined"
      :role="isLink && disabled ? 'link' : undefined"
      :aria-disabled="isLink && disabled ? 'true' : undefined"
      :aria-current="isLink && selected ? 'true' : undefined"
      :aria-pressed="tag === 'button' ? selected : undefined"
      :data-slot-control="tag !== 'div' ? '' : undefined"
      @click="handleClick"
    >
      <span
        v-if="rarity"
        class="ef-item-slot__rarity"
        :class="`ef-item-slot__rarity--${rarity}`"
        aria-hidden="true"
      />
      <span
        v-if="rarity === 4"
        class="ef-item-slot__hatch"
        aria-hidden="true"
      />

      <span class="ef-item-slot__icon" aria-hidden="true">
        <Crosshair v-if="unowned" class="ef-item-slot__crosshair" />
        <slot v-else />
      </span>

      <span
        v-if="rarity"
        class="ef-item-slot__diamonds"
        aria-hidden="true"
      >
        <span
          v-for="index in rarity"
          :key="index"
          class="ef-item-slot__diamond"
        />
      </span>

      <span v-if="isNew" class="ef-item-slot__new" aria-hidden="true">
        <slot name="new-label">{{ newLabel }}</slot>
      </span>

      <span v-if="hasBadge" class="ef-item-slot__badge" aria-hidden="true">
        <slot name="badge">{{ badge }}</slot>
      </span>

      <Lock v-if="locked" :size="14" class="ef-item-slot__lock" />

      <span v-if="hasCount" class="ef-item-slot__count" aria-hidden="true">
        <slot name="count">{{ count }}</slot>
      </span>

      <span v-if="isUnavailable" class="ef-item-slot__unavailable" aria-hidden="true">
        <span v-if="unavailableText !== undefined" class="ef-item-slot__unavailable-text">
          {{ unavailableText }}
        </span>
      </span>

      <span class="ef-item-slot__spoken">{{ spoken }}</span>
    </component>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-item-slot {
  position: relative;
  min-width: 0;
}

.ef-item-slot--square { aspect-ratio: 1 / 1; }
.ef-item-slot--portrait { aspect-ratio: 4 / 5; }

/* 卡面自己裁切：渐变、遮罩、角标都不许越界；焦点环画在它外面 */
.ef-item-slot__face {
  position: absolute;
  inset: 0;
  display: block;
  overflow: clip;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  text-align: left;
  text-decoration: none;
  font: inherit;

  &.is-interactive {
    @include focus-ring;
    transition: border-color var(--ef-duration-fast) var(--ef-ease-standard);

    &:hover { border-color: var(--ef-line-strong); }
  }

  &.is-selected.is-interactive:focus-visible { outline-offset: 6px; }

  &[disabled] { cursor: not-allowed; }
}

/* 选中的那一刻括号从角上伸出来；取消时直接消失 */
.ef-item-slot[data-selected] {
  @include corner-brackets;

  &::after {
    animation: ef-bracket-in var(--ef-duration-base) var(--ef-ease-standard);
  }
}

.ef-item-slot__rarity {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 40%;
  pointer-events: none;
}

.ef-item-slot__rarity--1 {
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--ef-rarity-1) 55%, transparent),
    transparent
  );
}
.ef-item-slot__rarity--2 {
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--ef-rarity-2) 55%, transparent),
    transparent
  );
}
.ef-item-slot__rarity--3 {
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--ef-rarity-3) 55%, transparent),
    transparent
  );
}
.ef-item-slot__rarity--4 {
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--ef-rarity-4) 55%, transparent),
    transparent
  );
}

/* 最高一档在渐变上叠细斜纹，同样向上消散 */
.ef-item-slot__hatch {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 40%;
  opacity: 0.3;
  pointer-events: none;
  background-image: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--ef-ink) 60%, transparent) 0 0.75px,
    transparent 0 calc(var(--ef-hatch-size) * 0.7071)
  );
  mask-image: linear-gradient(to top, var(--ef-black), transparent);
}

.ef-item-slot__icon {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
  pointer-events: none;
}

.ef-item-slot__crosshair {
  width: 50%;
  height: 50%;
  max-width: 2rem;
  max-height: 2rem;
  color: var(--ef-ink-tertiary);
}

.ef-item-slot__diamonds {
  position: absolute;
  top: 50%;
  left: 0.375rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  translate: 0 -50%;
  pointer-events: none;
}

.ef-item-slot__diamond {
  width: 0.25rem;
  height: 0.25rem;
  rotate: 45deg;
  background: var(--ef-ink-secondary);
}

/* 左上角的黄签：右下切角，像从卡面上撕下来的一条 */
.ef-item-slot__new {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  height: 1rem;
  align-items: center;
  padding-left: 0.25rem;
  padding-right: 0.625rem;
  background: var(--ef-action);
  color: var(--ef-on-action);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  font-weight: 700;
  line-height: 1;
  text-transform: uppercase;
  @include cut-br(var(--ef-cut-sm));
}

.ef-item-slot__badge {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  display: flex;
  width: 1.25rem;
  height: 1.25rem;
  align-items: center;
  justify-content: center;
  overflow: clip;
  border-radius: 9999px;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font-size: var(--ef-text-micro);
  font-weight: 700;
  line-height: 1;
}

.ef-item-slot__lock {
  position: absolute;
  bottom: 0.25rem;
  left: 0.25rem;
  color: var(--ef-ink);
}

.ef-item-slot__count {
  position: absolute;
  right: 0.375rem;
  bottom: 0.25rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-weight: 700;
  line-height: 1;
  @include tabular;
}

/* 遮罩在两个主题下都是黑的，上面的字固定用白 */
.ef-item-slot__unavailable {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ef-scrim);
  color: var(--ef-neutral-0);
  font-size: var(--ef-text-xs);
  font-weight: 500;
}

.ef-item-slot__unavailable-text {
  padding: 0.125rem 0.375rem;
  background: color-mix(in srgb, var(--ef-neutral-950) 80%, transparent);
}

.ef-item-slot__spoken { @include sr-only; }

/* 高对比模式下背景画的角括号不显示，换成一圈系统色的描边 */
@media (forced-colors: active) {
  .ef-item-slot[data-selected] .ef-item-slot__face {
    border: 2px solid Highlight;
  }
}
</style>
