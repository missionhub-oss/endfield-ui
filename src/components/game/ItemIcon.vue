<script lang="ts">
/*
 * ItemIcon 的公开类型与取值工具。
 *
 * 物品图不是一张图：底、主体、覆盖、瓶内内容、角标各一层，按固定顺序叠。
 * 使用方只传 URL；变换（配方缩放、宝石位移）通过 CSS 变量校准。
 */
import type { StyleValue } from "vue";

/** 主体图的两种游戏内变换。空字符串表示不处理。 */
export type ItemIconTrans = "" | "formula" | "bigGem";

/** 一个物品的完整图层。只有 iconUrl 是必须的。 */
export interface ItemIconLayers {
  iconUrl: string;
  iconBgUrl?: string;
  iconMarkUrl?: string;
  iconOverlayUrl?: string;
  iconContentUrl?: string;
  iconTrans?: ItemIconTrans;
  iconShowRarity?: boolean;
}

/** #image 插槽拿到的内容：想自己渲染 <img> 时用。 */
export interface ItemIconImageProps {
  src: string;
  alt: string;
  className: string;
  style?: StyleValue;
  loading: "lazy" | "eager";
  role: "background" | "art" | "overlay" | "content" | "mark";
}

/** 空图层：合并时当底，避免每个调用点重复写空串。 */
export const EMPTY_ITEM_ICON_LAYERS: Readonly<Required<ItemIconLayers>> = {
  iconUrl: "",
  iconBgUrl: "",
  iconMarkUrl: "",
  iconOverlayUrl: "",
  iconContentUrl: "",
  iconTrans: "",
  iconShowRarity: true,
};

/** 两种变换的出厂数值；CSS 变量没设时用它们。 */
export const ITEM_ICON_TRANSFORMS = {
  formula: { scale: 0.72, pivotX: 1, pivotY: 0.5 },
  bigGem: { scale: 1, offsetX: 3, offsetY: 4 },
} as const;

export type ItemIconTransformKey = keyof typeof ITEM_ICON_TRANSFORMS;

/**
 * 把变换写成 style。数值包在 var() 里，使用方可以在任意祖先上校准：
 *   --ef-game-iicon-formula-scale: .5
 *   --ef-game-iicon-bigGem-offset-x: 3
 */
export function itemIconTransformStyle(
  key: ItemIconTransformKey,
): Record<string, string> {
  const variable = (part: string, fallback: number) =>
    `var(--ef-game-iicon-${key}-${part}, ${fallback})`;

  if (key === "formula") {
    const values = ITEM_ICON_TRANSFORMS.formula;
    return {
      transform: `scale(${variable("scale", values.scale)})`,
      transformOrigin: `calc(${variable("pivot-x", values.pivotX)} * 100%) calc((1 - ${variable("pivot-y", values.pivotY)}) * 100%)`,
    };
  }

  const values = ITEM_ICON_TRANSFORMS.bigGem;
  return {
    transform: `translate(calc(${variable("offset-x", values.offsetX)} * 1%), calc(${variable("offset-y", values.offsetY)} * -1%)) scale(${variable("scale", values.scale)})`,
    transformOrigin: "50% 50%",
  };
}

/** 脏数据里的 iconTrans 只认两个合法值，其余一律当没有。 */
export function coerceItemIconTrans(value: unknown): ItemIconTrans {
  return value === "formula" || value === "bigGem" ? value : "";
}

/**
 * 从任意物品对象里捡出 icon* 字段。
 * 第二个参数用于 substrateIconUrl 这类前缀；非字符串层回落到空串。
 */
export function pickItemIconLayers(
  source: object | null | undefined,
  prefix = "icon",
): Required<ItemIconLayers> {
  const values = (source ?? {}) as Record<string, unknown>;
  type LayerKey = keyof Required<ItemIconLayers>;

  const key = (name: LayerKey) =>
    prefix === "icon"
      ? name
      : `${prefix}${name.slice(0, 1).toUpperCase()}${name.slice(1)}`;
  const stringValue = (name: LayerKey) => {
    const value = values[key(name)];
    return typeof value === "string" ? value : "";
  };
  const showRarity = values[key("iconShowRarity")];

  return {
    iconUrl: stringValue("iconUrl"),
    iconBgUrl: stringValue("iconBgUrl"),
    iconMarkUrl: stringValue("iconMarkUrl"),
    iconOverlayUrl: stringValue("iconOverlayUrl"),
    iconContentUrl: stringValue("iconContentUrl"),
    iconTrans: coerceItemIconTrans(values[key("iconTrans")]),
    iconShowRarity: typeof showRarity === "boolean" ? showRarity : true,
  };
}
</script>

<script setup lang="ts">
/*
 * 分层物品图标。
 *
 * 用法：
 *   <ItemIcon :layers="{ iconUrl }" alt="协议棱柱组" />
 *   <ItemIcon :layers="{ iconUrl, iconContentUrl }" alt="赤铜瓶" />
 *   <ItemIcon :layers="layers" alt="物品">
 *     <template #fallback>暂无图片</template>
 *   </ItemIcon>
 *
 * 图层顺序：背景 → 主体 → 覆盖（screen 混合）→ 瓶内内容（缩到 80/180）→ 角标。
 * 只有主体图带 alt；其余层是装饰，失败就静默消失。主图失败时显示 #fallback。
 *
 * 想接自己的图片组件（懒加载、CDN 适配）时用 #image 插槽；
 * 想换主图失败后的样子时用 #fallback。
 */
import { computed, reactive, watch } from "vue";

const props = withDefaults(
  defineProps<{
    /** 完整图层；只有 iconUrl 必填。 */
    layers: ItemIconLayers;
    /** 主体图的读屏名称。装饰层固定为空。 */
    alt: string;
    /** 原生 img 的 loading。 */
    loading?: "lazy" | "eager";
    /** 使用方提供了 #image 插槽时置 true；原生自定义元素里插槽会晚到，所以用显式布尔。 */
    imageSlot?: boolean;
  }>(),
  { loading: "lazy", imageSlot: false },
);

defineSlots<{
  fallback?: () => unknown;
  image?: (props: ItemIconImageProps) => unknown;
}>();

/* 变换类型收窄一次，模板里就不用反复判断脏值 */
const trans = computed(() => coerceItemIconTrans(props.layers.iconTrans));
const hasOverlay = computed(() => Boolean(props.layers.iconOverlayUrl));

/* formula 只缩主体；bigGem 有覆盖层时只移覆盖层，没有时移主体（设计规范） */
const artStyle = computed<StyleValue>(() => {
  if (trans.value === "formula") return itemIconTransformStyle("formula");
  if (trans.value === "bigGem" && !hasOverlay.value)
    return itemIconTransformStyle("bigGem");
  return undefined;
});
const overlayStyle = computed<StyleValue>(() =>
  trans.value === "bigGem" ? itemIconTransformStyle("bigGem") : undefined,
);

/* 瓶内内容在游戏里是 180 的坐标缩到 80 的瓶身 */
const contentStyle: StyleValue = {
  transform: `scale(${80 / 180})`,
  transformOrigin: "50% 50%",
};

/* 把可选层收成空串，模板里每一层都按“有地址 / 没地址”判断 */
const layerSrc = computed(() => ({
  bg: props.layers.iconBgUrl ?? "",
  art: props.layers.iconUrl,
  overlay: props.layers.iconOverlayUrl ?? "",
  content: props.layers.iconContentUrl ?? "",
  mark: props.layers.iconMarkUrl ?? "",
}));

/* 失败按“层”记，不按 URL：同一个 URL 用在两层时互不牵连 */
const failed = reactive<Record<string, string>>({});
const layerRoles = ["bg", "art", "overlay", "content", "mark"] as const;

/* 某一层的 URL 换了，就把那一层的失败记录清掉，换回新地址能恢复 */
watch(
  () => [
    props.layers.iconBgUrl,
    props.layers.iconUrl,
    props.layers.iconOverlayUrl,
    props.layers.iconContentUrl,
    props.layers.iconMarkUrl,
  ],
  (next, previous = []) => {
    next.forEach((src, index) => {
      if (src !== previous[index]) delete failed[layerRoles[index]!];
    });
  },
);

function hasFailed(role: string, src: string) {
  return failed[role] === src;
}

function markFailed(role: string, src: string) {
  failed[role] = src;
}
</script>

<template>
  <span class="ef-composite-item-icon">
    <!-- 背景：底板、稀有度框一类，不承担语义 -->
    <template v-if="layerSrc.bg && !hasFailed('bg', layerSrc.bg)">
      <slot
        v-if="imageSlot"
        name="image"
        :src="layerSrc.bg"
        alt=""
        class-name="ef-composite-item-icon__layer"
        :loading="loading"
        role="background"
      />
      <img
        v-else
        :src="layerSrc.bg"
        alt=""
        class="ef-composite-item-icon__layer"
        :loading="loading"
        decoding="async"
        draggable="false"
        @error="markFailed('bg', layerSrc.bg)"
      />
    </template>

    <!-- 主体：唯一带 alt 的一层；空地址或加载失败都走回退插槽 -->
    <template v-if="layerSrc.art && !hasFailed('art', layerSrc.art)">
      <slot
        v-if="imageSlot"
        name="image"
        :src="layerSrc.art"
        :alt="alt"
        class-name="ef-composite-item-icon__layer ef-composite-item-icon__art"
        :style="artStyle"
        :loading="loading"
        role="art"
      />
      <img
        v-else
        :src="layerSrc.art"
        :alt="alt"
        class="ef-composite-item-icon__layer ef-composite-item-icon__art"
        :style="artStyle"
        :loading="loading"
        decoding="async"
        draggable="false"
        @error="markFailed('art', layerSrc.art)"
      />
    </template>
    <slot v-else name="fallback" />
    <!-- 主图带着内容层和角标一起丢时，内容层仍然显示，和设计规范一致 -->

    <!-- 覆盖层：screen 混合，叠在主体上 -->
    <template
      v-if="layerSrc.overlay && !hasFailed('overlay', layerSrc.overlay)"
    >
      <slot
        v-if="imageSlot"
        name="image"
        :src="layerSrc.overlay"
        alt=""
        class-name="ef-composite-item-icon__layer ef-composite-item-icon__overlay"
        :style="overlayStyle"
        :loading="loading"
        role="overlay"
      />
      <img
        v-else
        :src="layerSrc.overlay"
        alt=""
        class="ef-composite-item-icon__layer ef-composite-item-icon__overlay"
        :style="overlayStyle"
        :loading="loading"
        decoding="async"
        draggable="false"
        @error="markFailed('overlay', layerSrc.overlay)"
      />
    </template>

    <!-- 瓶内内容：固定缩到 80/180，放在主体之上 -->
    <template
      v-if="layerSrc.content && !hasFailed('content', layerSrc.content)"
    >
      <slot
        v-if="imageSlot"
        name="image"
        :src="layerSrc.content"
        alt=""
        class-name="ef-composite-item-icon__layer"
        :style="contentStyle"
        :loading="loading"
        role="content"
      />
      <img
        v-else
        :src="layerSrc.content"
        alt=""
        class="ef-composite-item-icon__layer"
        :style="contentStyle"
        :loading="loading"
        decoding="async"
        draggable="false"
        @error="markFailed('content', layerSrc.content)"
      />
    </template>

    <!-- 角标：职业、属性一类，最上层 -->
    <template v-if="layerSrc.mark && !hasFailed('mark', layerSrc.mark)">
      <slot
        v-if="imageSlot"
        name="image"
        :src="layerSrc.mark"
        alt=""
        class-name="ef-composite-item-icon__layer"
        :loading="loading"
        role="mark"
      />
      <img
        v-else
        :src="layerSrc.mark"
        alt=""
        class="ef-composite-item-icon__layer"
        :loading="loading"
        decoding="async"
        draggable="false"
        @error="markFailed('mark', layerSrc.mark)"
      />
    </template>
  </span>
</template>

<style scoped lang="scss">
/* 图层的坐标都相对这个盒子；overflow 裁掉公式缩放探出去的部分 */
.ef-composite-item-icon {
  position: relative;
  isolation: isolate;
  display: block;
  overflow: hidden;
}

.ef-composite-item-icon__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}

/* 只有主体图接指针：物品卡的悬停目标由外层决定 */
.ef-composite-item-icon__art {
  pointer-events: auto;
}

/* 覆盖层是发光图，用 screen 叠在主体上 */
.ef-composite-item-icon__overlay {
  mix-blend-mode: screen;
}
</style>
