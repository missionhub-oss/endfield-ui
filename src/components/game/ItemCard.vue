<script lang="ts">
/*
 * ItemCard 的公开类型；用法示例写在下面 <script setup> 的文件头。
 *
 * kind 决定底纹；variant 决定底条上放名称还是库存数量。
 * action 传入后整张卡变成原生 button；非空 href 或 as 传入后变成链接。
 */
import type { Component, StyleValue, VNode } from "vue";
import type {
  ItemIconImageProps,
  ItemIconImageRenderer,
  ItemIconLayers,
} from "./ItemIcon.vue";

export type ItemCardKind = "weapon" | "item" | "enemy" | "";
export type ItemCardVariant = "banner" | "inventory";
/*
 * 原生 HTML 的布尔属性只能表达“有/无”：写 show-name="false" 时 Vue 的
 * Boolean 转换会保留字符串，仍是真值。这里显式接受字符串，把 "false" 当关闭。
 */
export type ItemCardShowName = boolean | "" | "true" | "false";

/** 选择行为。图标卡不传 action 时，物品卡会带上悬停预览标记。 */
export interface ItemCardAction {
  onSelect: () => void;
  ariaLabel?: string;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

/** 参考仓库的名字；旧名 ItemCardAction 继续可用。 */
export type ItemCardSelectionAction = ItemCardAction;

/** 参考仓库的链接适配器属性；children 是卡片本体节点，始终提供。 */
export interface ItemCardLinkProps {
  href: string;
  children: VNode[];
  className: string;
  "aria-label": string;
  "data-item-tooltip-id"?: string;
}

/** 自定义链接渲染器；返回的根节点自行应用 className、ARIA 与 tooltip 属性。 */
export type ItemCardLinkRenderer = (props: ItemCardLinkProps) => VNode;

/*
 * 组件自有的 props。运行时只注册这一层；公开类型在下面再叠 style。
 * 按 Input.vue 的范式拆两层：defineProps 的类型不 extends 导入类型，
 * 否则编译器会整段丢掉运行时 props，rarity / count 在原生入口永远是 undefined。
 */
export interface ItemCardOwnProps {
  kind: ItemCardKind;
  name: string;
  /** 主图地址。空串或加载失败都显示 #fallback。 */
  imageUrl: string;
  /** 0 或非有限值表示不画稀有度边框；icon.iconShowRarity=false 同样关闭。 */
  rarity: number;
  itemId?: string;
  /** 实际链接地址；组件不转换 Wiki 标题。 */
  href?: string;
  /** 卡面附加类名；Vue 里也可以直接用 class。 */
  className?: string;
  /**
   * 换成路由库的链接组件，例如 RouterLink；传了 as 就按链接处理，
   * 可以不传 href，to / replace 等路由参数经 attrs 转给链接组件。
   */
  as?: string | Component;
  /** 自定义链接渲染器；className、ARIA 与 tooltip 属性由返回的根节点使用。 */
  renderLink?: ItemCardLinkRenderer;
  variant?: ItemCardVariant;
  count?: number;
  /** 名称为 false 或字符串 "false" 时不显示；原生 HTML 布尔属性用字符串表达。 */
  showName?: ItemCardShowName;
  /** 额外图层；imageUrl 始终覆盖 iconUrl。 */
  icon?: ItemIconLayers;
  action?: ItemCardSelectionAction;
  ariaLabel?: string;
  /** 参考的 badges 节点；Vue 里用 #badges 插槽，槽位优先。 */
  badges?: VNode | string | number;
  /**
   * 参考的 fallback 节点；null 抑制默认 NO IMAGE，#fallback 插槽优先。
   * 不含 boolean：Vue 会把缺省的可选布尔 prop 投成 false，反而盖掉默认回退。
   */
  fallback?: VNode | string | number | null;
  /** 参考的 renderImage；Vue 里用 #image 插槽，渲染器仍可逐层接管。 */
  renderImage?: ItemIconImageRenderer;
  /** 参考的 renderName；Vue 里用 #name 插槽。 */
  renderName?: (name: string) => VNode | string;
  /** 参考的 renderCount；Vue 里用 #count 插槽。 */
  renderCount?: (count: number) => VNode | string;
}

/** 公开类型：自有 props + 卡面内联样式（Vue 里通常直接写 style）。 */
export interface ItemCardProps extends ItemCardOwnProps {
  style?: StyleValue;
}

export type { ItemIconLayers };
</script>

<script setup lang="ts">
/*
 * 物品卡片：稀有度底条 + 分层图标 + 名称/库存条。
 *
 * 用法：
 *   <ItemCard kind="item" name="协议棱柱组" :image-url="src" :rarity="4" />
 *   <ItemCard kind="item" name="赤铜瓶" :image-url="src" :rarity="3"
 *             :count="8" variant="inventory" />
 *   <ItemCard ... :action="{ onSelect, selected }" />
 *   <ItemCard ... href="/items/prism" />
 *   <ItemCard ... :as="RouterLink" to="/items/prism" />
 *   <ItemCard ... href="/items/prism" :render-link="LinkRenderer" />
 *
 * 自定义链接：renderLink 接收 href、children、className、aria-label、
 * data-item-tooltip-id；返回的根节点自行应用 class 与 ARIA。
 * as 是更轻的适配：to、replace、prefetch 等非卡面属性转给链接组件，
 * class / style / data-* / aria-* 仍留在卡片本体。
 *
 * 槽位（都可选）：
 *   #badges   右上角标
 *   #fallback 主图缺失时的占位，默认 “NO IMAGE”；传 :fallback="null" 可整体关掉
 *   #name     名称富文本；#count 数量富文本
 *   #image    透传给 ItemIcon 的图片渲染插槽（动态增删会跟着更新）
 *
 * 从参考迁移时也认 badges / fallback / renderImage / renderName / renderCount /
 * className 这些 props，槽位与 props 同时存在时槽位优先；className 与 class 合并到卡面。
 * 原生 HTML 写 show-name="false" 也会隐藏名称，和 Panel / Sparkline 的处理一致。
 *
 * 纹理由使用方提供；在任意祖先写 data-ef-game-images="off" 会关掉背景图，
 * 稀有度底边退回 3px 色带。
 *
 * Game 样式独立：底纹用本组 CSS 变量与语义面色的混合，不新增全局令牌。
 */
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  useAttrs,
  useSlots,
  type PropType,
} from "vue";
import ItemIcon, { EMPTY_ITEM_ICON_LAYERS } from "./ItemIcon.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ItemCardOwnProps>(), {
  variant: "banner",
  count: 0,
  showName: true,
});

const emit = defineEmits<{
  /** 选择卡被按下：先调 action.onSelect，再冒这个事件。 */
  select: [];
}>();

const slots = useSlots();
const attrs = useAttrs();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);

const KIND_LABEL = { weapon: "武器", item: "物品", enemy: "敌人" } as const;

/* 空 kind 不生成实体卡，和设计规范一样返回 null */
const isItemKind = computed(
  () => props.kind === "weapon" || props.kind === "item" || props.kind === "enemy",
);

/* 原生自定义元素把属性当字符串传来；统一转数值，Vue 与原生入口共用一套判断 */
const rarityNumber = computed(() => Number(props.rarity));
const countNumber = computed(() => Number(props.count));

/* 只有正有限值才画边框；iconShowRarity=false 时整体关掉 */
const hasRarity = computed(
  () =>
    Number.isFinite(rarityNumber.value) &&
    rarityNumber.value > 0 &&
    (props.icon?.iconShowRarity ?? true),
);
const rarityLevel = computed(() =>
  Math.min(Math.max(Math.trunc(rarityNumber.value), 1), 6),
);

/* imageUrl 永远覆盖 icon.iconUrl；其余层保留 */
const layers = computed<ItemIconLayers>(() => ({
  ...EMPTY_ITEM_ICON_LAYERS,
  ...props.icon,
  iconUrl: props.imageUrl,
}));

const label = computed(
  () =>
    props.ariaLabel ||
    props.name ||
    KIND_LABEL[props.kind as keyof typeof KIND_LABEL] ||
    "物品",
);

/* 选择卡的读屏名称把禁用原因接在后面，用户不用猜为什么点不动 */
const actionLabel = computed(() =>
  [props.action?.ariaLabel || label.value, props.action?.disabledReason]
    .filter(Boolean)
    .join(" · "),
);

const renderedName = computed(() => props.name || "—");

/*
 * 原生 HTML 的布尔属性只有“有/无”，show-name="false" 到组件里是字符串。
 * 和 Panel / Sparkline 一样，把字符串 "false" 也当作关闭。
 */
const isNameVisible = computed(
  () => props.showName !== false && props.showName !== "false",
);

/*
 * 参考仓库的函数式 props：槽位优先，没有槽时用这里的小渲染器接手。
 * fallback 传 null 时与参考的 fallback={null} 一样抑制默认 NO IMAGE。
 */
const NameContent = defineComponent({
  name: "ItemCardNameContent",
  setup() {
    return () =>
      props.renderName ? props.renderName(props.name) : renderedName.value;
  },
});

const BadgesContent = defineComponent({
  name: "ItemCardBadgesContent",
  setup() {
    return () => props.badges ?? null;
  },
});

/*
 * renderImage 是参考的逐层适配器；ItemIcon 只认 #image 插槽。
 * 这层小壳把插槽收到的图片参数原样转交给使用方的渲染函数。
 */
const ImageLayer = defineComponent({
  name: "ItemCardImageLayer",
  props: {
    image: {
      type: Object as PropType<ItemIconImageProps>,
      required: true,
    },
  },
  setup(layerProps) {
    return () => props.renderImage?.(layerProps.image) ?? null;
  },
});

const CountContent = defineComponent({
  name: "ItemCardCountContent",
  setup() {
    return () => {
      if (props.renderCount) return props.renderCount(countNumber.value);
      return countNumber.value > 0 ? String(countNumber.value) : "\u00a0";
    };
  },
});

/*
 * fallback 传了就用使用方的节点；null 表示连默认占位也不要。
 * 未传（undefined）时才画默认的 NO IMAGE。
 */
const FallbackContent = defineComponent({
  name: "ItemCardFallbackContent",
  setup() {
    return () => {
      if (props.fallback !== undefined) return props.fallback;
      return h("span", { class: "ef-item-card-fallback" }, "NO IMAGE");
    };
  },
});

/*
 * 名称宽度按“半角 0.5、全角 1”估算，再用容器宽度反推字号。
 * 长名字自动缩，最多 14px，最少 9px；短名字保持 14px。
 */
function nameFontSize(name: string) {
  let em = 0;
  for (const character of name) {
    em += (character.codePointAt(0) ?? 0) < 0x2e80 ? 0.5 : 1;
  }
  return em > 0 ? `clamp(9px, calc(100cqw / ${em}), 14px)` : undefined;
}
const nameStyle = computed(() =>
  props.variant === "banner" ? { fontSize: nameFontSize(props.name) } : undefined,
);

/* 插槽 prop 也叫 name；用对象转发，避免和 <slot name="name"> 的动态插槽名冲突 */
const nameSlotProps = computed(() => ({ name: props.name }));

/* 原生自定义元素里插槽晚到，交给 ItemIcon 的是显式布尔，而不是在模板里读 $slots */
/* 插槽对象不是响应式的；必须在渲染时读，动态增删 #image 才会跟着更新 */
function hasImageSlot() {
  return Boolean(slots.image);
}

/* 使用方传了 renderImage 时，也要打开 ItemIcon 的图片适配器出口 */
function usesImageSlot() {
  return hasImageSlot() || Boolean(props.renderImage);
}

/* badges prop 与槽位一致：假值不渲染空盒，槽位优先 */
const hasBadges = computed(() => Boolean(props.badges));

/* 选择卡不上悬停标记；普通物品卡与链接都带上 itemId 供 ItemHoverCardLayer 使用 */
const tooltipId = computed(() =>
  !props.action && props.kind === "item" ? props.itemId : undefined,
);

/* aria-pressed 只在显式传了 selected 时出现，false / true 都是有效状态 */
const pressed = computed(() => {
  const selected = props.action?.selected;
  return selected === undefined ? undefined : String(selected);
});

/*
 * 自定义链接：把卡片本体作为 children 传给 renderLink，
 * 链接根节点由使用方决定，class / ARIA / tooltip 都显式交付。
 */
const LinkHost = defineComponent({
  name: "ItemCardLinkHost",
  inheritAttrs: false,
  setup(_, { slots }) {
    return () => {
      const renderLink = props.renderLink;
      if (!renderLink) return null;
      return renderLink({
        href: props.href ?? "",
        children: slots.default?.() ?? [],
        className: "ef-item-card-link",
        "aria-label": label.value,
        "data-item-tooltip-id": tooltipId.value,
      });
    };
  },
});

const isButton = computed(() => Boolean(props.action));

/*
 * action 优先于链接；as 本身表示“按链接渲染”，RouterLink 可以只收 to 不收 href。
 * 空串 href 且没有 as 时，和参考一样退回普通 div。
 */
const isLink = computed(
  () => !props.action && (Boolean(props.href) || props.as !== undefined),
);

/* renderLink 只在真有 href 时接管；否则 as 仍可单独用 to 渲染 */
const usesRenderLink = computed(
  () => isLink.value && Boolean(props.renderLink) && Boolean(props.href),
);

const rootTag = computed(() => {
  if (isButton.value) return "button";
  if (usesRenderLink.value) return LinkHost;
  if (isLink.value) return props.as ?? "a";
  return "div";
});

/* 选择/链接卡才有外层；普通卡的根节点就是卡片本体 */
const isInteractive = computed(() => isButton.value || isLink.value);

const rootClass = computed(() =>
  isButton.value
    ? "ef-item-card-action"
    : isLink.value
      ? "ef-item-card-link"
      : "ef-item-card",
);

/*
 * 参考只把 className / style / data-* 交给内层卡片；
 * id、aria-*、hidden、tabindex 这些描述可聚焦控件的属性留在外层按钮/链接上。
 */
const CARD_ATTRS = new Set<string>([
  "autocapitalize", "contenteditable", "dir", "draggable", "enterkeyhint",
  "exportparts", "inputmode", "is", "itemid", "itemprop", "itemref",
  "itemscope", "itemtype", "lang", "nonce", "part", "popover", "slot",
  "spellcheck", "title", "translate", "writingsuggestions",
]);

/* 外层焦点根收语义属性；class/style/data-* 和普通卡面属性归内层 */
const isCardAttr = (name: string) =>
  name === "class" ||
  name === "style" ||
  name.startsWith("data-") ||
  name.startsWith("on") ||
  CARD_ATTRS.has(name);

/* renderLink 自己决定根节点，额外属性只能留在卡片上 */
function linkAttrs() {
  if (!isLink.value || usesRenderLink.value) return {};
  return {
    /* href 只在非空时交给根节点；undefined 会盖掉 as 组件从 to 生成的地址 */
    ...(props.href ? { href: props.href } : {}),
    ...Object.fromEntries(
      Object.entries(attrs).filter(([name]) => !isCardAttr(name)),
    ),
  };
}

/* 按钮没有链接参数，但 id / aria-* / hidden / tabindex 同样要落在焦点根 */
function buttonAttrs() {
  if (!isButton.value) return {};
  return Object.fromEntries(
    Object.entries(attrs).filter(([name]) => !isCardAttr(name)),
  );
}

/* 普通卡根就是卡面；交互卡只把卡面属性交给内层 .ef-item-card */
function cardAttrs() {
  if (!isInteractive.value) return attrs;
  if (usesRenderLink.value) return attrs;
  return Object.fromEntries(
    Object.entries(attrs).filter(([name]) => isCardAttr(name)),
  );
}

/* 根节点按形态取对应的一摞属性 */
function rootAttrs() {
  if (isButton.value) return buttonAttrs();
  if (isLink.value) return linkAttrs();
  return cardAttrs();
}

function handleSelect() {
  if (!props.action || props.action.disabled) return;
  props.action.onSelect();
  emit("select");
}
</script>

<template>
  <component
    :is="rootTag"
    v-if="isItemKind"
    v-bind="rootAttrs()"
    :class="isInteractive ? rootClass : [rootClass, className]"
    :type="isButton ? 'button' : undefined"
    :disabled="isButton ? action?.disabled : undefined"
    :aria-label="isButton ? actionLabel : isLink ? label : undefined"
    :aria-pressed="isButton ? pressed : undefined"
    :data-kind="isInteractive ? undefined : kind"
    :data-variant="isInteractive ? undefined : variant"
    :data-rarity="
      isInteractive ? undefined : hasRarity ? rarityLevel : undefined
    "
    :data-item-tooltip-id="isButton ? undefined : tooltipId"
    :data-selected="action?.selected ? '' : undefined"
    v-on="isButton ? { click: handleSelect } : {}"
  >
    <template v-if="isInteractive">
      <div
        v-bind="cardAttrs()"
        class="ef-item-card"
        :class="className"
        :data-kind="kind"
        :data-variant="variant"
        :data-rarity="hasRarity ? rarityLevel : undefined"
      >
        <div class="ef-item-card-tile">
          <!-- 底纹是纯装饰：kind 决定色相，亮暗由最近的语义面色决定 -->
          <span aria-hidden="true" class="ef-item-card-background" />

          <div class="ef-item-card-art">
            <ItemIcon
              :layers="layers"
              :alt="name"
              class="ef-item-card-icon"
              :loading="'lazy'"
              :image-slot="usesImageSlot()"
            >
              <template v-if="usesImageSlot()" #image="image">
                <slot name="image" v-bind="image">
                  <ImageLayer :image="image" />
                </slot>
              </template>
              <template #fallback>
                <slot name="fallback">
                  <FallbackContent />
                </slot>
              </template>
            </ItemIcon>
          </div>

          <!-- 没有角标就不落空盒子；原生自定义元素的插槽晚到，那边保留容器 -->
          <div
            v-if="slots.badges || hasBadges || isCustomElement"
            class="ef-item-card-badges"
          >
            <slot name="badges">
              <BadgesContent />
            </slot>
          </div>

          <div class="ef-item-card-strip">
            <!-- 稀有度底边：1–6 档各有自己的边图变量，默认退回色带 -->
            <span aria-hidden="true" class="ef-item-card-edge" />
            <div class="ef-item-card-strip-content">
              <span v-if="variant === 'inventory'" class="ef-item-card-count">
                <slot name="count" :count="countNumber">
                  <CountContent />
                </slot>
              </span>
              <span
                v-else
                class="ef-item-card-name"
                :style="nameStyle"
                :title="name"
              >
                <template v-if="isNameVisible">
                  <slot name="name" v-bind="nameSlotProps">
                    <NameContent />
                  </slot>
                </template>
                <template v-else>&nbsp;</template>
              </span>
            </div>
          </div>
        </div>

        <!-- 库存卡的名字在卡片外面，最多两行 -->
        <span
          v-if="variant === 'inventory' && isNameVisible"
          class="ef-item-card-caption"
          :title="name"
        >
          <slot name="name" v-bind="nameSlotProps">
            <NameContent />
          </slot>
        </span>
      </div>

      <span v-if="action?.disabledReason" class="ef-item-card-disabled-reason">
        {{ action.disabledReason }}
      </span>
    </template>

    <!-- 普通卡不套壳：卡片本体直接就是根节点 -->
    <template v-else>
      <div class="ef-item-card-tile">
        <span aria-hidden="true" class="ef-item-card-background" />

        <div class="ef-item-card-art">
          <ItemIcon
            :layers="layers"
            :alt="name"
            class="ef-item-card-icon"
            :loading="'lazy'"
            :image-slot="usesImageSlot()"
          >
            <template v-if="usesImageSlot()" #image="image">
              <slot name="image" v-bind="image">
                <ImageLayer :image="image" />
              </slot>
            </template>
            <template #fallback>
              <slot name="fallback">
                <FallbackContent />
              </slot>
            </template>
          </ItemIcon>
        </div>

        <div
          v-if="slots.badges || hasBadges || isCustomElement"
          class="ef-item-card-badges"
        >
          <slot name="badges">
            <BadgesContent />
          </slot>
        </div>

        <div class="ef-item-card-strip">
          <span aria-hidden="true" class="ef-item-card-edge" />
          <div class="ef-item-card-strip-content">
            <span v-if="variant === 'inventory'" class="ef-item-card-count">
              <slot name="count" :count="countNumber">
                <CountContent />
              </slot>
            </span>
            <span
              v-else
              class="ef-item-card-name"
              :style="nameStyle"
              :title="name"
            >
              <template v-if="isNameVisible">
                <slot name="name" v-bind="nameSlotProps">
                  <NameContent />
                </slot>
              </template>
              <template v-else>&nbsp;</template>
            </span>
          </div>
        </div>
      </div>

      <span
        v-if="variant === 'inventory' && isNameVisible"
        class="ef-item-card-caption"
        :title="name"
      >
        <slot name="name" v-bind="nameSlotProps">
          <NameContent />
        </slot>
      </span>
    </template>
  </component>
</template>

<style scoped lang="scss">
@use "./rarity" as *;

/*
 * 卡片根：普通卡直接就是这个节点，选择/链接卡才由外层按钮或链包包住。
 * 宽度、主题色、稀有度变量都由这里决定。
 *
 * 可覆盖：--ef-game-itemcard-ink / muted / accent / count-color / count-size，
 * 以及 --ef-game-itemcard-bg-item|weapon|enemy、--ef-game-itemcard-edge-1..6。
 * 参考主题的 -default 背景变量也认，方便使用方自带素材。
 */
.ef-item-card {
  --ef-game-item-ink: var(--ef-ink, #191919);
  --ef-game-item-muted: var(--ef-ink-secondary, #737373);
  --ef-game-item-accent: var(--ef-accent-ink, #d4bd00);
  --ef-game-item-bg-item: #8fb7b1;
  --ef-game-item-bg-weapon: #b79a7c;
  --ef-game-item-bg-enemy: #b0847d;

  @include rarity-vars(--ef-game-item-rarity);

  box-sizing: border-box;
  width: 7rem;
  max-width: 100%;
  margin-inline: auto;
}

/* 库存卡窄一档，名字在下面 */
.ef-item-card[data-variant="inventory"] {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 6rem;
}

/*
 * 选择卡 / 链接的外层：收缩到内容宽、靠行首；
 * 长禁用原因可以把它撑宽，内层卡片仍保持 112px / 96px。
 */
.ef-item-card-action,
.ef-item-card-link {
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  margin-inline: 0;
}

/* --- 方块本体 ------------------------------------------------------ */

.ef-item-card-tile {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 0.375rem;
}

.ef-item-card-background,
.ef-item-card-edge {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/*
 * 官方纹理不随库分发；这里用原创渐变代替。
 * 使用方可用 --ef-game-itemcard-bg-item / weapon / enemy 换成自己的图，
 * 也可以沿用参考主题的 -default 变量；两者都没设时才用渐变。
 */
.ef-item-card-background {
  background-color: var(--ef-surface-muted, #e6e6e6);
  background-position: center;
  background-size: cover;
}

.ef-item-card[data-kind="item"] .ef-item-card-background {
  background-image: var(
    --ef-game-itemcard-bg-item,
    var(
      --ef-game-itemcard-bg-item-default,
      radial-gradient(
        90% 70% at 50% 30%,
        color-mix(in srgb, var(--ef-game-item-bg-item) 42%, transparent),
        transparent 72%
      ),
      repeating-linear-gradient(
        118deg,
        color-mix(in srgb, var(--ef-ink, #191919) 6%, transparent) 0 1px,
        transparent 1px 0.375rem
      ),
      linear-gradient(
        155deg,
        color-mix(in srgb, var(--ef-surface-muted, #e6e6e6) 55%, var(--ef-game-item-bg-item)),
        color-mix(in srgb, var(--ef-surface, #fff) 82%, var(--ef-ink, #191919) 18%)
      )
    )
  );
}

.ef-item-card[data-kind="weapon"] .ef-item-card-background {
  background-image: var(
    --ef-game-itemcard-bg-weapon,
    var(
      --ef-game-itemcard-bg-weapon-default,
      radial-gradient(
        80% 66% at 58% 26%,
        color-mix(in srgb, var(--ef-game-item-bg-weapon) 48%, transparent),
        transparent 70%
      ),
      repeating-linear-gradient(
        -32deg,
        color-mix(in srgb, var(--ef-ink, #191919) 7%, transparent) 0 1px,
        transparent 1px 0.5rem
      ),
      linear-gradient(
        145deg,
        color-mix(in srgb, var(--ef-surface-muted, #e6e6e6) 50%, var(--ef-game-item-bg-weapon)),
        color-mix(in srgb, var(--ef-surface, #fff) 78%, var(--ef-ink, #191919) 22%)
      )
    )
  );
}

.ef-item-card[data-kind="enemy"] .ef-item-card-background {
  background-image: var(
    --ef-game-itemcard-bg-enemy,
    var(
      --ef-game-itemcard-bg-enemy-default,
      radial-gradient(
        78% 70% at 50% 32%,
        color-mix(in srgb, var(--ef-game-item-bg-enemy) 46%, transparent),
        transparent 70%
      ),
      repeating-linear-gradient(
        90deg,
        color-mix(in srgb, var(--ef-ink, #191919) 5%, transparent) 0 1px,
        transparent 1px 0.4375rem
      ),
      linear-gradient(
        160deg,
        color-mix(in srgb, var(--ef-surface-muted, #e6e6e6) 48%, var(--ef-game-item-bg-enemy)),
        color-mix(in srgb, var(--ef-surface, #fff) 80%, var(--ef-ink, #191919) 20%)
      )
    )
  );
}

/* 图案区给底部名称条留出 12px */
.ef-item-card-art {
  position: relative;
  z-index: 10;
  box-sizing: border-box;
  aspect-ratio: 1;
  padding: 0.25rem 0.25rem 0.75rem;
}

.ef-item-card-icon {
  width: 100%;
  height: 100%;
}

.ef-item-card-fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: rgb(255 255 255 / 70%);
  font-family: monospace;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* 右上角标：不接指针，避免挡住卡片的悬停/点击 */
.ef-item-card-badges {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.125rem;
  pointer-events: none;
}

/* 没有角标时不要把空的绝对定位盒留在卡面上 */
.ef-item-card-badges:empty {
  display: none;
}

/* --- 底部名称条 ---------------------------------------------------- */

.ef-item-card-strip {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  container-type: inline-size;
  overflow: hidden;
  padding: 0.75rem 0.375rem 0.375rem;
}

/* 默认只有一层纸面渐隐；有稀有度时才加颜色 */
.ef-item-card-edge {
  background-image: linear-gradient(
    to top,
    color-mix(in srgb, var(--ef-surface, #fff) 62%, transparent),
    transparent
  );
  background-repeat: no-repeat;
  background-position: bottom;
  background-size: 100% 100%;
}

/*
 * 参考的整条底边是官方 webp，不随库分发；默认退回 3px 色带。
 * 使用方可用 --ef-game-itemcard-edge-1..6 换成自己的图或渐变。
 */
@each $level, $_color in $rarity-colors {
  .ef-item-card[data-rarity="#{$level}"] .ef-item-card-edge {
    background-image: var(
      --ef-game-itemcard-edge-#{$level},
      linear-gradient(
        to top,
        var(--ef-game-item-rarity) 0 0.1875rem,
        transparent 0.1875rem
      ),
      linear-gradient(
        to top,
        color-mix(in srgb, var(--ef-surface, #fff) 62%, transparent),
        transparent
      )
    );
  }
}

/*
 * 关掉图片：任意祖先或卡片自身带 data-ef-game-images="off" 时，
 * 背景只剩底色，稀有度底边退回 3px 色带，和参考的 off 模式一致。
 */
.ef-item-card[data-kind]
  .ef-item-card-background:is(
    [data-ef-game-images="off"],
    [data-ef-game-images="off"] *
  ) {
  background-image: none;
}

@each $level, $_color in $rarity-colors {
  .ef-item-card[data-rarity="#{$level}"]
    .ef-item-card-edge:is(
      [data-ef-game-images="off"],
      [data-ef-game-images="off"] *
    ) {
    background-image:
      linear-gradient(
        to top,
        var(--ef-game-item-rarity) 0 0.1875rem,
        transparent 0.1875rem
      ),
      linear-gradient(
        to top,
        color-mix(in srgb, var(--ef-surface, #fff) 62%, transparent),
        transparent
      );
  }
}

.ef-item-card-strip-content {
  position: relative;
  display: flex;
  justify-content: center;
}

.ef-item-card-name,
.ef-item-card-count {
  color: var(
    --ef-game-itemcard-ink,
    var(--ef-game-item-ink, var(--ef-ink, #191919))
  );
  font-size: 0.875rem;
  font-weight: 700;
  text-align: center;
}

.ef-item-card-name {
  width: 100%;
  overflow: hidden;
  line-height: 1.09375rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-item-card-count {
  color: var(
    --ef-game-itemcard-count-color,
    var(
      --ef-game-itemcard-ink,
      var(--ef-game-item-ink, var(--ef-ink, #191919))
    )
  );
  font-size: var(--ef-game-itemcard-count-size, 0.875rem);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  transform: translateY(2px);
}

.ef-item-card-caption {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(
    --ef-game-itemcard-ink,
    var(--ef-game-item-ink, var(--ef-ink, #191919))
  );
  font-size: 0.75rem;
  line-height: 0.9375rem;
  text-align: center;
}

/* --- 交互态 -------------------------------------------------------- */

/* 选择卡外层：去掉浏览器默认外观，内层卡片负责排版 */
.ef-item-card-action {
  appearance: none;
  display: block;
  padding: 0;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.ef-item-card-action[data-selected] {
  outline: 2px solid
    var(
      --ef-game-itemcard-accent,
      var(--ef-game-item-accent, var(--ef-accent-ink, #d4bd00))
    );
  outline-offset: 2px;
}

.ef-item-card-action:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ef-item-card-disabled-reason {
  display: block;
  margin-top: 0.25rem;
  color: var(
    --ef-game-itemcard-muted,
    var(--ef-game-item-muted, var(--ef-ink-secondary, #737373))
  );
  font-size: 0.75rem;
  line-height: 1.625;
}

/* 链接只去下划线；宽度和行首对齐由上面的 fit-content 规则处理 */
.ef-item-card-link {
  display: block;
  text-decoration: none;
  transition: filter 150ms ease;
}

.ef-item-card-action:focus-visible,
.ef-item-card-link:focus-visible {
  border-radius: 0.375rem;
  outline: 2px solid
    var(--ef-game-itemcard-accent, var(--ef-focus, #373537));
  outline-offset: 2px;
}

@media (hover: hover) {
  .ef-item-card-link:hover,
  .ef-item-card-action:enabled:hover {
    filter: brightness(1.1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-item-card-link {
    transition: none;
  }
}

/* 高对比模式：底纹全撤，用一圈实线保住卡片边界 */
@media (forced-colors: active) {
  .ef-item-card-tile {
    border: 1px solid CanvasText;
  }

  .ef-item-card-background,
  .ef-item-card-edge {
    display: none;
  }

  .ef-item-card-name,
  .ef-item-card-count,
  .ef-item-card-caption {
    color: CanvasText;
  }

  .ef-item-card-action:disabled {
    color: GrayText;
  }

  .ef-item-card-action[data-selected] {
    outline-color: Highlight;
  }

  .ef-item-card-action:focus-visible,
  .ef-item-card-link:focus-visible {
    outline-color: ButtonText;
  }
}
</style>
