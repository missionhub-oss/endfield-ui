<script lang="ts">
export type ImageViewerItemProps = {
  /** 这一张的标题，显示在大图下面；也用来给缩略图按钮起名。 */
  title?: string | number;
  /** 标题下面的一段说明。 */
  description?: string | number;
  /** 图的地址；不传就用 #default 里的内容。 */
  src?: string;
  /** src 的替代文字。 */
  alt?: string;
  /** 缩略图按钮的可访问名称。默认“查看大图：标题”，没有标题时报第几张。 */
  "aria-label"?: string;
};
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
 */
import {
  computed,
  defineComponent,
  h,
  inject,
  markRaw,
  onBeforeUnmount,
  reactive,
  useSlots,
  type ComponentPublicInstance,
  type VNode,
} from "vue";
import {
  imageViewerKey,
  type ImageViewerItemHandle,
} from "./ImageViewer.vue";

const props = defineProps<ImageViewerItemProps>();

const context = inject(imageViewerKey);
if (!context) {
  throw new Error("ImageViewerItem 要直接放在 ImageViewer 里面");
}

const slots = useSlots();

/* 缩略图和大图都渲染同一份内容：src 优先，其次默认插槽 */
function renderContent(): VNode[] {
  if (props.src) {
    return [h("img", { src: props.src, alt: props.alt ?? "" })];
  }
  return slots.default?.() ?? [];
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
    return props.title;
  },
  get description() {
    return props.description;
  },
  titleSlot: slots.title,
  descriptionSlot: slots.description,
  render: Content,
  thumbEl: null,
});

const unregister = context.register(handle);
onBeforeUnmount(unregister);

const position = computed(() => context.items.value.indexOf(handle));
const total = computed(() => context.items.value.length);
const ratio = computed(() => context.ratio.value);
const viewLabel = computed(() => context.viewLabel.value);
/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () =>
    (props as unknown as { ariaLabel?: string }).ariaLabel,
);

const name = computed(() => {
  const explicit = ariaLabel.value;
  if (explicit !== undefined) return explicit;
  const title = props.title;
  const label =
    title !== undefined && title !== ""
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
      <slot name="thumbnail">
        <component :is="Content" />
      </slot>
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
  cursor: pointer;
  @include focus-ring;

  :deep(img),
  :deep(svg),
  :deep(video) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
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
  transform: scaleX(0);
  transform-origin: left;
  background: var(--ef-action);
  transition: transform var(--ef-duration-base) var(--ef-ease-standard);
  pointer-events: none;
}

.ef-image-viewer-item__thumb:hover .ef-image-viewer-item__line,
.ef-image-viewer-item__thumb:focus-visible .ef-image-viewer-item__line {
  transform: scaleX(1);
}

@media (forced-colors: active) {
  .ef-image-viewer-item__line { background: Highlight; }
}
</style>
