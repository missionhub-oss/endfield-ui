<script lang="ts">
import type { LiHTMLAttributes } from "vue";

type ImageViewerItemOwnProps = {
  /** 这一张的标题，显示在大图下面；也用来给缩略图按钮起名。 */
  title?: string | number;
  /** 标题下面的一段说明。 */
  description?: string | number;
  /** 图的地址；不传就用 #default 里的内容。 */
  src?: string;
  /** src 的替代文字。 */
  alt?: string;
  /** 缩略图按钮的可访问名称。默认“查看大图：字符串标题”，没有字符串标题时报第几张。 */
  "aria-label"?: string;
};

/* 原生 data-* 不在 LiHTMLAttributes 里，单独补上。 */
type DataAttributes = {
  [key: `data-${string}`]: string | number | boolean | undefined;
};

/*
 * 公开类型：连同根 <li> 的原生属性一起接受，id / style / data-* / aria-* / 事件都有补全。
 * 运行时只声明自己的 props，其余继续走 attrs 落到根 <li>。
 */
export type ImageViewerItemProps = ImageViewerItemOwnProps &
  Omit<LiHTMLAttributes, "title" | "aria-label"> &
  DataAttributes;
</script>

<script setup lang="ts">
/*
 * 图片查看里的一张。直接放在 ImageViewer 里。
 *
 * 用法：
 *   <ImageViewerItem title="三号管廊入口" :src="photo" />
 *   <ImageViewerItem title="信标 B-12" description="仰拍。">
 *     <img :src="beacon" alt="" />
 *   </ImageViewerItem>
 *   <ImageViewerItem title="测绘图">
 *     <template #thumbnail><img :src="small" alt="" /></template>
 *     <img :src="large" alt="测绘图第十四幅" />
 *   </ImageViewerItem>
 *
 * 另给小图用 #thumbnail 槽（参考里是 thumbnail prop，Vue 这边对应槽位）。
 * 默认插槽同时给缩略图和大图层用；原生入口把子元素写在标签里就能显示。
 */
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  markRaw,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  reactive,
  ref,
  shallowRef,
  useSlots,
  type ComponentInternalInstance,
  type ComponentPublicInstance,
  type VNode,
} from "vue";
import { useIsCustomElement } from "../../composables/useIsCustomElement";
import {
  imageViewerKey,
  type ImageViewerItemHandle,
} from "./ImageViewer.vue";

const props = defineProps<ImageViewerItemOwnProps>();

const context = inject(imageViewerKey);
if (!context) {
  throw new Error("ImageViewerItem 要直接放在 ImageViewer 里面");
}

const slots = useSlots();
const isCustomElement = useIsCustomElement();

/*
 * 原生入口的 light DOM 插槽在 setup 时读不到：Vue 把它们收进宿主的 _slots，
 * 再由模板里的 <slot> 出口投回来。缩略图的三个出口因此常驻 DOM，
 * 谁有内容、谁优先，全部交给样式里的 :empty / :has 收口。
 *
 * `_slots` 是 Vue CE 运行时挂在实例 `ce` 上的内部字段，类型定义里没有，
 * 所以显式收窄，不做整块强转。
 */
const self = getCurrentInstance() as
  | (ComponentInternalInstance & {
      ce?: { _slots?: Record<string, Node[]> } | null;
    })
  | null;
const nativeSlots = self?.ce?._slots;
/* 默认 light DOM 里有元素节点：大图层要克隆一份，缩略图由匿名出口投影原件 */
const nativeDefault = (nativeSlots?.default ?? []).some(
  (node) => node.nodeType === 1,
);

/*
 * 挂载后才加的富文本槽也要跟上：记住最新的槽函数，只在“有/没有”翻转时通知父级。
 * 槽函数每次更新都会换引用，逐个同步会让父级反复重渲染。
 */
const hasTitleSlot = shallowRef(slots.title !== undefined);
const hasDescriptionSlot = shallowRef(slots.description !== undefined);
let liveTitleSlot = slots.title;
let liveDescriptionSlot = slots.description;
onUpdated(() => {
  liveTitleSlot = slots.title;
  liveDescriptionSlot = slots.description;
  const titlePresent = slots.title !== undefined;
  const descriptionPresent = slots.description !== undefined;
  if (titlePresent !== hasTitleSlot.value) hasTitleSlot.value = titlePresent;
  if (descriptionPresent !== hasDescriptionSlot.value) {
    hasDescriptionSlot.value = descriptionPresent;
  }
});

/* 参考只把 truthy 的标题/说明画出来：0、null、空串都不占一行 */
function caption(value: string | number | null | undefined) {
  return value === undefined || value === null || value === "" || value === 0
    ? undefined
    : value;
}

/* 原生默认插槽的节点原件留在缩略图里，大图层每次挂载取一份克隆 */
function cloneNativeContent(): Node | null {
  const source = (nativeSlots?.default ?? []).find(
    (node) => node.nodeType === 1,
  );
  return source ? source.cloneNode(true) : null;
}

/*
 * 大图层里的原生内容：DOM 节点不能直接当 vnode，挂载后塞进一个
 * display: contents 的壳里，尺寸规则仍然作用于它里面的图片。
 */
const NativeContent = markRaw(
  defineComponent({
    name: "EfImageViewerItemNativeContent",
    setup() {
      const host = ref<HTMLElement | null>(null);
      onMounted(() => {
        const node = cloneNativeContent();
        if (!host.value || !node) return;
        host.value.replaceChildren(node);
        /*
         * 克隆出来的图可能已经在缓存里：挂上就 complete，不会再发 load。
         * 大图层的图片要等 load 才淡入，这里补发一次，免得整张透明。
         */
        const images =
          node.nodeType === 1
            ? (node as Element).querySelectorAll("img")
            : [];
        const all =
          node instanceof HTMLImageElement ? [node, ...images] : [...images];
        for (const image of all) {
          if (image instanceof HTMLImageElement && image.complete) {
            image.dispatchEvent(new Event("load"));
          }
        }
      });
      return () =>
        h("span", {
          ref: host,
          class: "ef-image-viewer-item__native",
        });
    },
  }),
);

/* 大图层内容：src 优先，其次默认插槽；原生入口再兜一份 light DOM 克隆 */
function renderContent(): VNode[] {
  if (props.src) {
    return [h("img", { src: props.src, alt: props.alt ?? "" })];
  }
  const content = slots.default?.();
  if (content && content.length > 0) return content;
  if (isCustomElement && nativeDefault) return [h(NativeContent)];
  return [];
}

const Content = markRaw(
  defineComponent({
    name: "EfImageViewerItemContent",
    setup() {
      return () => renderContent();
    },
  }),
);

const handle = reactive<ImageViewerItemHandle>({
  get title() {
    // 参考只看真值：0 / null / 空串都不显示，免得大图层下面孤零零挂一个“0”
    return caption(props.title);
  },
  get description() {
    return caption(props.description);
  },
  get titleSlot() {
    return hasTitleSlot.value ? liveTitleSlot : undefined;
  },
  get descriptionSlot() {
    return hasDescriptionSlot.value ? liveDescriptionSlot : undefined;
  },
  render: Content,
  thumbEl: null,
});

const unregister = context.register(handle);
onBeforeUnmount(unregister);

const position = computed(() => context.items.value.indexOf(handle));
/*
 * SSR / 无 JS 首屏时 items 还没登记完，名称里的总数要读父级本帧插槽的张数；
 * 客户端挂载后两者一致，取大的那个不会把总数报小。
 */
const total = computed(() =>
  Math.max(context.items.value.length, context.renderedCount()),
);
const ratio = computed(() => context.ratio.value);
const viewLabel = computed(() => context.viewLabel.value);
/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () =>
    (props as unknown as { ariaLabel?: string }).ariaLabel,
);

const name = computed(() => {
  const explicit = ariaLabel.value;
  // 参考用 ?? 回退：null / undefined 才落到位置名，空串是使用方明确给的名字
  if (explicit !== undefined && explicit !== null) return explicit;
  const title = caption(props.title);
  // 参考只拿字符串标题命名；数字标题照样显示，但读屏报第几张
  const label =
    typeof title === "string"
      ? title
      : `第 ${position.value + 1} 张，共 ${total.value} 张`;
  return `${viewLabel.value}：${label}`;
});

function setThumb(element: Element | ComponentPublicInstance | null) {
  handle.thumbEl = element instanceof HTMLButtonElement ? element : null;
}

function open() {
  if (position.value >= 0) context?.open(position.value);
}
</script>

<template>
  <li class="ef-image-viewer-item">
    <button
      :ref="setThumb"
      type="button"
      class="ef-image-viewer-item__thumb"
      :data-ratio="ratio"
      :aria-label="name"
      aria-haspopup="dialog"
      @click="open"
    >
      <!--
        三个出口常驻，优先级由样式决定：小图槽 > src > 默认插槽。
        原生入口的插槽晚到，所以不能用 $slots 提前删节点。
      -->
      <span class="ef-image-viewer-item__thumb-slot" data-thumbnail>
        <slot name="thumbnail" />
      </span>
      <img
        v-if="src"
        class="ef-image-viewer-item__thumb-src"
        data-src
        :src="src"
        :alt="alt ?? ''"
      />
      <span class="ef-image-viewer-item__thumb-slot" data-default>
        <slot />
      </span>
      <!-- 悬停：底边强调线从左充出，同媒体卡。不放大、不提亮 -->
      <span class="ef-image-viewer-item__line" aria-hidden="true" />
    </button>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-image-viewer-item { min-width: 0; }

.ef-image-viewer-item__thumb {
  position: relative;
  display: block;
  width: 100%;
  overflow: clip;
  padding: 0;
  border: 0;
  border-radius: var(--ef-radius-md);
  background: var(--ef-surface-muted);
  @include focus-ring;

  /* 出口本身不生成盒子，内容直接成为按钮里的一层 */
  > [data-thumbnail],
  > [data-default] { display: contents; }

  /* 空出口不占位：原生插槽晚到后由 :empty 自动收掉 */
  > [data-thumbnail]:empty,
  > [data-default]:empty { display: none; }

  /* 另给了小图：src 和默认内容都退场，只显示小图 */
  &:has(> [data-thumbnail]:not(:empty)) > [data-src],
  &:has(> [data-thumbnail]:not(:empty)) > [data-default] { display: none; }

  /* 没有小图时 src 优先；默认插槽只在前两者都缺席时出现 */
  &:has(> [data-src]) > [data-default] { display: none; }

  :deep(img),
  :deep(svg),
  :deep(video) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* 大图层里的原生内容壳不生成盒子，尺寸规则仍落在里面的图片上 */
  :deep(.ef-image-viewer-item__native) { display: contents; }
}

.ef-image-viewer-item__thumb[data-ratio="16/9"] { aspect-ratio: 16 / 9; }
.ef-image-viewer-item__thumb[data-ratio="4/3"] { aspect-ratio: 4 / 3; }
.ef-image-viewer-item__thumb[data-ratio="1/1"] { aspect-ratio: 1 / 1; }
.ef-image-viewer-item__thumb[data-ratio="3/4"] { aspect-ratio: 3 / 4; }

.ef-image-viewer-item__line {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 0.25rem;
  scale: 0 1;
  transform-origin: left;
  background: var(--ef-action);
  transition: scale var(--ef-duration-base) var(--ef-ease-standard);
  pointer-events: none;
}

.ef-image-viewer-item__thumb:hover .ef-image-viewer-item__line,
.ef-image-viewer-item__thumb:focus-visible .ef-image-viewer-item__line {
  scale: 1 1;
}

@media (forced-colors: active) {
  .ef-image-viewer-item__line { background: Highlight; }
}
</style>
