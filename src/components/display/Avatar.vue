<script lang="ts">
/* 公开类型与纯函数：和组件一起从库入口导出。 */
import type { HTMLAttributes } from "vue";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

/* 组件自己的 props；运行时只声明这些，其余原生 <span> 属性继续走 $attrs。 */
type AvatarOwnProps = {
  /** 名字。没有图时显示首字，也是默认的可访问名称。 */
  name?: string;
  /** 图片地址。没给、没加载出来、加载失败时显示首字。 */
  src?: string | null;
  /** 可访问名称，默认取 name；传空串表示纯装饰。 */
  alt?: string;
  /** 32 / 40 / 56 / 80px，默认 md。 */
  size?: AvatarSize;
  /** 选中：外面一圈行动色的环。 */
  selected?: boolean;
};

/*
 * 连同原生 <span> 的属性一起接受，title / id / data-* / aria-* / 事件都有补全。
 * 原生属性只留在类型里，不生成运行时 prop，继续经 $attrs 落到根节点。
 */
export interface AvatarProps
  extends AvatarOwnProps,
    /* @vue-ignore */ HTMLAttributes {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}

/** 中文名取第一个字；拉丁字母的名字取前两个词的首字母。 */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  // 按码位展开，生僻字不会只拿到半个代理对
  const first = [...(words[0] ?? "")][0];
  if (!first) return "";
  if (!/[a-z]/i.test(first)) return first;
  const second = words.length > 1 ? ([...words[1]!][0] ?? "") : "";
  return (first + second).toUpperCase();
}
</script>

<script setup lang="ts">
/*
 * 头像：代表一个人或一个角色的圆形图，自己不能点。
 *
 * 用法：
 *   <Avatar name="陈知远" :src="portrait" size="lg" />
 *   <Avatar name="Mira Kessel" />
 *   <Avatar name="未授权的访客"><Lock /></Avatar>
 *   <Avatar name="林澈" alt="" />           旁边已经写了名字时
 *
 * 没有图、图还没加载出来或加载失败时显示名字的首字；#default 可以换成图标。
 * 选中时外面套一圈行动色的环。
 */
import { computed, ref, watch } from "vue";

/* 透传属性先落到根上，再写图片语义：外层批量下发 role / aria-* 时不会把语义改掉 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AvatarProps>(), {
  size: "md",
  selected: false,
});

/* 图片加载成功前一直显示 fallback，不会先闪一下空圆 */
const loadedSrc = ref<string | null>(null);

watch(
  () => props.src,
  (src) => {
    loadedSrc.value = null;
    if (!src || typeof Image === "undefined") return;
    const image = new Image();
    image.onload = () => {
      if (props.src === src) loadedSrc.value = src;
    };
    // 失败就保持首字，不画破图图标
    image.onerror = () => {
      if (props.src === src) loadedSrc.value = null;
    };
    image.src = src;
  },
  { immediate: true },
);

const resolvedAlt = computed(() => props.alt ?? props.name ?? "");
const decorative = computed(() => resolvedAlt.value === "");
const initials = computed(() => (props.name ? initialsOf(props.name) : ""));
/* null / 空串都当没有图：消费方的 ref<string | null> 仍会显示首字，不会留下空 <img> */
const hasImage = computed(() => Boolean(props.src) && loadedSrc.value === props.src);
</script>

<template>
  <span
    v-bind="$attrs"
    class="ef-avatar"
    :data-size="size"
    :data-selected="selected ? '' : undefined"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : resolvedAlt"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <!-- 图和首字只是同一个人的两种画法：加载成功后 fallback 整个退出 DOM，盒子里只剩一层 -->
    <img v-if="hasImage" class="ef-avatar__image" :src="src ?? undefined" alt="" />
    <span v-else class="ef-avatar__fallback" aria-hidden="true">
      <slot>{{ initials }}</slot>
    </span>
  </span>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 基础规则放进 :where，特异性 0：使用方一个 .size-24 / .rounded-none / .bg-* 就能替换默认值 */
:where(.ef-avatar) {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  overflow: clip;
  border-radius: 9999px;
  background: var(--ef-surface-muted);
  color: var(--ef-ink-secondary);
  font-weight: 500;
  line-height: 1;
  user-select: none;
}

:where(.ef-avatar[data-size="sm"]) { width: 2rem; height: 2rem; font-size: var(--ef-text-xs); }
:where(.ef-avatar[data-size="md"]) { width: 2.5rem; height: 2.5rem; font-size: var(--ef-text-sm); }
:where(.ef-avatar[data-size="lg"]) { width: 3.5rem; height: 3.5rem; font-size: var(--ef-text-lg); }
:where(.ef-avatar[data-size="xl"]) { width: 5rem; height: 5rem; font-size: var(--ef-text-2xl); }

/* 2px 间隔 + 3px 行动色 + 1px 墨线；墨线保证黄色在白底上也有边界 */
.ef-avatar[data-selected] {
  box-shadow:
    0 0 0 2px var(--ef-surface),
    0 0 0 5px var(--ef-action),
    0 0 0 6px var(--ef-ink);
}

.ef-avatar__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ef-avatar__fallback {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  line-height: 1;

  :deep(svg) {
    width: 50%;
    height: 50%;
  }
}

/* 高对比模式下阴影不画：换成一圈画在头像里面的系统选中色 */
@media (forced-colors: active) {
  .ef-avatar[data-selected] {
    border: 3px solid Highlight;
  }
}
</style>
