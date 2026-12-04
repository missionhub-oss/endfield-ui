<script lang="ts">
import type { InjectionKey, Ref } from "vue";

export type ListVariant = "plain" | "band";

/** 行要知道自己是不是在行带里：选中的表达方式不同。 */
export const listVariantKey: InjectionKey<Readonly<Ref<ListVariant>>> =
  Symbol("ef-list-variant");
</script>

<script setup lang="ts">
/*
 * 列表行的容器，外圈不描边，里面只放 ListRow。
 *
 * 用法：
 *   <List aria-label="采样点">
 *     <ListRow end="42.5 m">管廊北段</ListRow>
 *     <ListRow selected end="118.0 m">第三岩层</ListRow>
 *   </List>
 *
 *   <List variant="band">…</List>   深色行带，选中行整行反转成白底
 */
import { computed, provide } from "vue";

const props = withDefaults(
  defineProps<{
    /**
     * plain 行间一条 1px 的线，默认；
     * band 浅色画布上一条条固定深色的行，行间留缝。
     */
    variant?: ListVariant;
  }>(),
  { variant: "plain" },
);

provide(
  listVariantKey,
  computed(() => props.variant),
);
</script>

<template>
  <ul class="ef-list" :class="`ef-list--${variant}`" :data-variant="variant">
    <slot />
  </ul>
</template>

<style scoped lang="scss">
.ef-list {
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--ef-ink);
}

/*
 * 与参考的 divide-y 一致：除最后一行外，直接子元素的下缘画 1px 线。
 * 只把组件类放进 :where：:not(:last-child) 保留 0,1,0 特异性，
 * 压过晚加载的 reset `* { border: 0 solid }`（0,0,0），分隔线不会消失；
 * 使用方的单个行级 class 仍是同一档特异性，后加载即可覆盖。
 * 不能把整条选择器放进 :where，那样是 0 特异性，会输给 reset。
 */
:where(.ef-list--plain) > :deep(:not(:last-child)) {
  border-bottom: 1px solid var(--ef-line);
}

/* 原生入口把行包进 <ef-list-row> 宿主；宿主默认 inline，撑不开整行和分隔线 */
:where(.ef-list--plain > :deep(:not(li))) {
  display: block;
}

/* 行带：凹陷的画布上一条条深色的行，行间留 6px 的缝 */
.ef-list--band {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.75rem;
  background-color: var(--ef-surface-sunken);
}
</style>
