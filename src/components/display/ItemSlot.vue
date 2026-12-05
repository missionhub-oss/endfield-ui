<script lang="ts">
/*
 * 公开类型：稀有度是固定的四档，比例只有正方形和 4:5。
 * 根是普通 div，id / role / aria-* / data-* 与事件都属于它；这些原生属性
 * 只进类型、不注册成运行时 prop，仍然经 $attrs 落到根节点。
 */
import type { Component, HTMLAttributes } from "vue";

export type ItemSlotRarity = 1 | 2 | 3 | 4;
export type ItemSlotRatio = "1/1" | "4/5";

/** 组件自己的 props。运行时只注册这一层。 */
export interface ItemSlotOwnProps {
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
}

/* 原生 div 属性只参与类型；@vue-ignore 让编译器不把它们注册成 props。 */
type ItemSlotNativeProps = Omit<HTMLAttributes, keyof ItemSlotOwnProps> & {
  /** 测试与主题覆盖常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};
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
 *   <ItemSlot name="合金锭" :as="RouterLink" to="/item/1" selected>…</ItemSlot>
 *   <ItemSlot name="过期试剂" unavailable="售罄" disabled @click="…">…</ItemSlot>
 *
 * 整格只有一个可点击元素；宽度跟网格走。稀有度是底部向上消散的渐变，
 * 左缘另有一列同样个数的小菱形。选中时角括号画在格子之外 4px。
 *
 * `as` 传路由库的链接组件时，`to` 这类该组件自己的 props 会转给面层；
 * class/id/aria/data/事件仍归最外层盒子，和参考一样。
 * 遮罩里要放图标或自定义节点，用 `#unavailable` 插槽。
 */
import { computed, getCurrentInstance, useAttrs, useSlots } from "vue";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";

/*
 * 组件自己的 props 与原生 div 属性面分开写：定义进 defineProps 的只有前者，
 * 后者带 @vue-ignore，编译后继续走 $attrs，不会被从透传里摘掉。
 */
const props = withDefaults(
  defineProps<ItemSlotOwnProps & /* @vue-ignore */ ItemSlotNativeProps>(),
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

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

/*
 * slots 不是响应式代理：每次渲染现读，别放进 computed 缓存。
 * 原生自定义元素首次渲染读不到插槽，只能靠模板里始终渲染的出口 + :empty 收口。
 */
const slots = useSlots();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

/*
 * 这些 DOM 属性属于最外层盒子；换成 `as` 链接后仍留在盒子上，
 * 只有链接组件自己的参数（to、replace 等）转给面层。
 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

function isRootAttr(name: string) {
  // RouterLink 的 ariaCurrentValue 也是 aria- 开头，但它属于链接组件
  if (name === "aria-current-value") return false;
  const lower = name.toLowerCase();
  return (
    lower === "class" ||
    lower === "style" ||
    lower.startsWith("data-") ||
    lower.startsWith("aria-") ||
    lower.startsWith("on") ||
    ROOT_ATTRS.has(lower)
  );
}

/* 根盒子：class/style 单独绑，其余 DOM 属性全部留下 */
const rootAttrs = computed(() => {
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "class" || name === "style") continue;
    if (props.as !== undefined && !isRootAttr(name)) continue;
    result[name] = value;
  }
  return result;
});

/* 面层：只拿链接/按钮真正用得上的属性 */
const controlAttrs = computed(() => {
  if (props.as === undefined) return {};
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (!isRootAttr(name)) result[name] = value;
  }
  return result;
});

/*
 * 原生入口把宿主 attribute 名 camelize 后才交给组件：
 * data-testid 进到内层变成 datatestid，依赖这些钩子的选择器会失效。
 * 这一步必须在按前缀分流之后做，否则 data-testid 已经认不出来。
 */
function denormalizeNativeAttr(name: string) {
  const prefix = /^(data|aria)(?=[A-Z])/.exec(name)?.[1];
  if (!prefix) return name;
  const rest = name
    .slice(prefix.length)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
  return `${prefix}-${rest}`;
}

function toNativeAttrs(source: Record<string, unknown>) {
  if (!isCustomElement) return source;
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(source)) {
    result[denormalizeNativeAttr(name)] = value;
  }
  return result;
}

const finalRootAttrs = computed(() => toNativeAttrs(rootAttrs.value));
const finalControlAttrs = computed(() => toNativeAttrs(controlAttrs.value));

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

/*
 * 数量与角标：属性、插槽、原生 light DOM 三选一都算“有内容”。
 * 原生入口首次渲染时读不到插槽，所以那边先保留出口，交给 :empty 收口。
 */
const countValue = computed(() => {
  const value = props.count as string | number | null | false | undefined;
  return value !== undefined && value !== null && value !== false;
});
const badgeValue = computed(() => props.badge !== undefined);
/* Vue 入口里插槽在首次渲染就知道；原生入口由 isCustomElement 兜底 */
function hasSlot(name: "count" | "badge") {
  return slots[name] !== undefined;
}
const isUnavailable = computed(() => {
  const value = props.unavailable as boolean | string | null | undefined;
  return value !== false && value !== null;
});
const unavailableText = computed(() =>
  typeof props.unavailable === "string" ? props.unavailable : undefined,
);

/* 图标、数量、角标都只是画法；读屏拿到的是这一句完整的话 */
const spoken = computed(
  () =>
    props.label ??
    [
      props.name,
      countValue.value &&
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

/*
 * 禁用时拦截导航：路由链接组件的 click 在面层自己身上触发，
 * 冒泡阶段的 preventDefault 已经晚了，这里用捕获阶段先挡下来。
 * 只在链接被禁用时挂，正常链接和静态格都少一个监听器。
 */
function handleClickCapture(event: MouseEvent) {
  event.preventDefault();
}

/*
 * 只把当前形态真正用得上的属性交给面层。
 * 显式绑 undefined 会覆盖自定义链接组件自己的 href，所以按条件拼对象。
 */
const faceProps = computed(() => {
  const result: Record<string, unknown> = {
    ...finalControlAttrs.value,
    onClick: handleClick,
  };

  if (isLink.value && props.href !== undefined && !props.disabled) {
    result.href = props.href;
  }
  if (isLink.value && props.target !== undefined) result.target = props.target;
  if (isLink.value && props.rel !== undefined) result.rel = props.rel;
  if (isLink.value && props.disabled) {
    result.onClickCapture = handleClickCapture;
    result.role = "link";
    result["aria-disabled"] = "true";
  }
  if (tag.value === "button") {
    result.type = "button";
    result.disabled = props.disabled;
  }
  if (isLink.value && props.selected) result["aria-current"] = "true";
  if (tag.value === "button") result["aria-pressed"] = props.selected;
  if (tag.value !== "div") result["data-slot-control"] = "";

  return result;
});
</script>

<template>
  <div
    v-bind="finalRootAttrs"
    class="ef-item-slot"
    :class="[
      `ef-item-slot--${ratio === '4/5' ? 'portrait' : 'square'}`,
      $attrs.class,
    ]"
    :style="$attrs.style"
    :data-selected="selected ? '' : undefined"
    :data-rarity="rarity"
  >
    <component
      :is="tag"
      v-bind="faceProps"
      class="ef-item-slot__face"
      :class="{
        'is-interactive': interactive,
        'is-selected': selected,
        'is-disabled': disabled,
      }"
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

      <!-- 原生 light DOM 首次渲染读不到插槽，那边先留出口，交给 :empty 收口 -->
      <span
        v-if="badgeValue || hasSlot('badge') || isCustomElement"
        class="ef-item-slot__badge"
        :data-filled="isCustomElement && badgeValue ? '' : undefined"
        aria-hidden="true"
      >
        <slot name="badge">{{ badge }}</slot>
      </span>

      <Lock v-if="locked" :size="14" class="ef-item-slot__lock" />

      <span
        v-if="countValue || hasSlot('count') || isCustomElement"
        class="ef-item-slot__count"
        :data-filled="isCustomElement && countValue ? '' : undefined"
        aria-hidden="true"
      >
        <slot name="count">{{ count }}</slot>
      </span>

      <span v-if="isUnavailable" class="ef-item-slot__unavailable" aria-hidden="true">
        <slot name="unavailable">
          <span v-if="unavailableText !== undefined" class="ef-item-slot__unavailable-text">
            {{ unavailableText }}
          </span>
        </slot>
      </span>

      <span class="ef-item-slot__spoken sr-only">{{ spoken }}</span>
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
    /*
     * 主题切换时卡面的底色、文字和边框一起过渡，和参考的 transition-colors 对齐；
     * 只过渡边框会让亮/暗/反色切换时背景硬切。
     */
    transition:
      color var(--ef-duration-fast) var(--ef-ease-standard),
      background-color var(--ef-duration-fast) var(--ef-ease-standard),
      border-color var(--ef-duration-fast) var(--ef-ease-standard),
      outline-color var(--ef-duration-fast) var(--ef-ease-standard);

    &:hover { border-color: var(--ef-line-strong); }
  }

  &.is-selected.is-interactive:focus-visible { outline-offset: 6px; }

  &[disabled],
  &[aria-disabled="true"],
  /* 静态格没有 disabled 属性，靠类表达禁用；光标和按钮/链接一致 */
  &.is-disabled { cursor: not-allowed; }
}

/*
 * 原生自定义元素：数量 / 角标出口始终渲染，内容晚于挂载才投递进来。
 * 空出口不能占位，否则没有数量或角标时会多出一块空白或一个圆点。
 * 用属性直接给值时打 data-filled 标记，空字符串也是合法内容，不能被 :empty 收掉。
 */
.ef-item-slot__count:empty:not([data-filled]),
.ef-item-slot__badge:empty:not([data-filled]) {
  display: none;
}

/* 选中的那一刻括号从角上伸出来；取消时直接消失 */
.ef-item-slot[data-selected] {
  @include corner-brackets;

  &::after {
    animation: ef-bracket-in var(--ef-duration-fast) var(--ef-ease-exit) both;
  }
}

.ef-item-slot__rarity {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 40%;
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
  background-image: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--ef-ink) 60%, transparent) 0 0.75px,
    transparent 0 calc(var(--ef-hatch-size) * 0.7071)
  );
  mask-image: linear-gradient(to top, var(--ef-black), transparent);
}

/* 装饰层：不挡操作、不可选中；高对比与打印时整个去掉 */
.ef-item-slot__rarity,
.ef-item-slot__hatch {
  pointer-events: none;
  user-select: none;

  @media (forced-colors: active), print {
    display: none;
  }
}

.ef-item-slot__icon {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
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
  line-height: 1.25;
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
