<script lang="ts">
/*
 * ItemCard 的公开类型。
 *
 * kind 决定底纹；variant 决定底条上放名称还是库存数量。
 * action 传入后整张卡变成原生 button；href 传入后变成链接。
 */
import type { Component } from "vue";
import type { ItemIconLayers } from "./ItemIcon.vue";

export type ItemCardKind = "weapon" | "item" | "enemy" | "";
export type ItemCardVariant = "banner" | "inventory";

/** 选择行为。图标卡不传 action 时，物品卡会带上悬停预览标记。 */
export interface ItemCardAction {
  onSelect: () => void;
  ariaLabel?: string;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export interface ItemCardProps {
  kind: ItemCardKind;
  name: string;
  /** 主图地址。空串或加载失败都显示 #fallback。 */
  imageUrl: string;
  /** 0 或非有限值表示不画稀有度边框；icon.iconShowRarity=false 同样关闭。 */
  rarity: number;
  itemId?: string;
  /** 实际链接地址；组件不转换 Wiki 标题。 */
  href?: string;
  /** 换成路由库的链接组件，例如 RouterLink。 */
  as?: string | Component;
  variant?: ItemCardVariant;
  count?: number;
  showName?: boolean;
  /** 额外图层；imageUrl 始终覆盖 iconUrl。 */
  icon?: ItemIconLayers;
  action?: ItemCardAction;
  ariaLabel?: string;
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
 *
 * 槽位（都可选）：
 *   #badges   右上角标
 *   #fallback 主图缺失时的占位，默认 “NO IMAGE”
 *   #name     名称富文本；#count 数量富文本
 *   #image    透传给 ItemIcon 的图片渲染插槽
 *
 * Game 样式独立：底纹用本组 CSS 变量与语义面色的混合，不新增全局令牌。
 */
import { computed, useSlots } from "vue";
import ItemIcon, { EMPTY_ITEM_ICON_LAYERS } from "./ItemIcon.vue";

const props = withDefaults(
  defineProps<{
    kind: ItemCardKind;
    name: string;
    imageUrl: string;
    rarity: number;
    itemId?: string;
    href?: string;
    as?: string | Component;
    variant?: ItemCardVariant;
    count?: number;
    showName?: boolean;
    icon?: ItemIconLayers;
    action?: ItemCardAction;
    ariaLabel?: string;
  }>(),
  {
    variant: "banner",
    count: 0,
    showName: true,
  },
);

const emit = defineEmits<{
  /** 选择卡被按下：先调 action.onSelect，再冒这个事件。 */
  select: [];
}>();

const slots = useSlots();

const KIND_LABEL = { weapon: "武器", item: "物品", enemy: "敌人" } as const;

/* 空 kind 不生成实体卡，和设计规范一样返回 null */
const isItemKind = computed(
  () => props.kind === "weapon" || props.kind === "item" || props.kind === "enemy",
);

/* 只有正有限值才画边框；iconShowRarity=false 时整体关掉 */
const hasRarity = computed(
  () =>
    Number.isFinite(props.rarity) &&
    props.rarity > 0 &&
    (props.icon?.iconShowRarity ?? true),
);
const rarityLevel = computed(() =>
  Math.min(Math.max(Math.trunc(props.rarity), 1), 6),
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
const hasImageSlot = computed(() => Boolean(slots.image));

/* action 优先于 href；两者都没有才是普通 div */
const rootTag = computed(() => {
  if (props.action) return "button";
  if (props.href !== undefined) return props.as ?? "a";
  return "div";
});

const isButton = computed(() => rootTag.value === "button");
const isLink = computed(() => !props.action && props.href !== undefined);

/* 选择卡不上悬停标记；普通物品卡与链接都带上 itemId 供 ItemHoverCardLayer 使用 */
const tooltipId = computed(() =>
  !props.action && props.kind === "item" ? props.itemId : undefined,
);

/* aria-pressed 只在显式传了 selected 时出现，false / true 都是有效状态 */
const pressed = computed(() => {
  const selected = props.action?.selected;
  return selected === undefined ? undefined : String(selected);
});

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
    class="ef-item-card"
    :class="{
      'ef-item-card-action': isButton,
      'ef-item-card-link': isLink,
    }"
    :type="isButton ? 'button' : undefined"
    :href="isLink ? href : undefined"
    :disabled="isButton ? action?.disabled : undefined"
    :aria-label="isButton ? actionLabel : isLink ? label : undefined"
    :aria-pressed="isButton ? pressed : undefined"
    :data-kind="kind"
    :data-variant="variant"
    :data-rarity="hasRarity ? rarityLevel : undefined"
    :data-item-tooltip-id="tooltipId || undefined"
    :data-selected="action?.selected ? '' : undefined"
    @click="isButton ? handleSelect() : undefined"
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
          :image-slot="hasImageSlot"
        >
          <template #image="image">
            <slot name="image" v-bind="image" />
          </template>
          <template #fallback>
            <slot name="fallback">
              <span class="ef-item-card-fallback">NO IMAGE</span>
            </slot>
          </template>
        </ItemIcon>
      </div>

      <div class="ef-item-card-badges">
        <slot name="badges" />
      </div>

      <div class="ef-item-card-strip">
        <!-- 稀有度色带画在名称条底下，1–6 档共用一个变量 -->
        <span aria-hidden="true" class="ef-item-card-edge" />
        <div class="ef-item-card-strip-content">
          <span v-if="variant === 'inventory'" class="ef-item-card-count">
            <slot name="count" :count="count">
              {{ count > 0 ? count : "\u00a0" }}
            </slot>
          </span>
          <span
            v-else
            class="ef-item-card-name"
            :style="nameStyle"
            :title="name"
          >
            <template v-if="showName">
              <slot name="name" v-bind="nameSlotProps">{{ renderedName }}</slot>
            </template>
            <template v-else>&nbsp;</template>
          </span>
        </div>
      </div>
    </div>

    <!-- 库存卡的名字在卡片外面，最多两行 -->
    <span
      v-if="variant === 'inventory' && showName"
      class="ef-item-card-caption"
      :title="name"
    >
      <slot name="name" v-bind="nameSlotProps">{{ renderedName }}</slot>
    </span>

    <span v-if="action?.disabledReason" class="ef-item-card-disabled-reason">
      {{ action.disabledReason }}
    </span>
  </component>
</template>

<style scoped lang="scss">
@use "./rarity" as *;

/*
 * 卡片根：宽度、主题色、稀有度变量。
 * 选择卡 / 链接和普通卡共用同一层，省掉设计规范里“外层按钮 + 内层 div”的两层宽度传递。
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
  color: var(--ef-game-item-ink);
}

/* 库存卡窄一档，名字在下面 */
.ef-item-card[data-variant="inventory"] {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 6rem;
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
 * 三种底纹都不引用官方纹理：一层种类色、一层纸面、一层细斜纹。
 * color-mix 的底色取最近的 --ef-surface*，所以暗色/反转主题会跟着变，
 * 但色相仍由 Game 自己的三个变量决定。
 */
.ef-item-card-background {
  background-color: var(--ef-surface-muted, #e6e6e6);
  background-position: center;
  background-size: cover;
}

/* 有稀有度时才在底部透一层颜色，没稀有度的卡保持中性 */
.ef-item-card[data-rarity] .ef-item-card-background {
  box-shadow: inset 0 -2.5rem 2rem -2rem
    color-mix(in srgb, var(--ef-game-item-rarity) 38%, transparent);
}

.ef-item-card[data-kind="item"] .ef-item-card-background {
  background-image:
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
    );
}

.ef-item-card[data-kind="weapon"] .ef-item-card-background {
  background-image:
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
    );
}

.ef-item-card[data-kind="enemy"] .ef-item-card-background {
  background-image:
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

.ef-item-card[data-rarity] .ef-item-card-edge {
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

.ef-item-card-strip-content {
  position: relative;
  display: flex;
  justify-content: center;
}

.ef-item-card-name,
.ef-item-card-count {
  color: var(--ef-game-item-ink);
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
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  transform: translateY(2px);
}

.ef-item-card-caption {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(--ef-game-item-ink);
  font-size: 0.75rem;
  line-height: 0.9375rem;
  text-align: center;
}

/* --- 交互态 -------------------------------------------------------- */

/* 选择卡与库存卡共用同一层按钮，去掉浏览器默认外观即可 */
.ef-item-card-action {
  appearance: none;
  display: flex;
  flex-direction: column;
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
  outline: 2px solid var(--ef-game-item-accent);
  outline-offset: 2px;
}

.ef-item-card-action:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ef-item-card-disabled-reason {
  display: block;
  margin-top: 0.25rem;
  color: var(--ef-game-item-muted);
  font-size: 0.75rem;
  line-height: 1.625;
}

/* 链接保留卡片宽度，只去下划线 */
.ef-item-card-link {
  display: block;
  text-decoration: none;
  transition: filter 150ms ease;
}

.ef-item-card-link[data-variant="inventory"] {
  display: flex;
}

.ef-item-card-action:focus-visible,
.ef-item-card-link:focus-visible {
  border-radius: 0.375rem;
  outline: 2px solid var(--ef-game-item-accent);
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
