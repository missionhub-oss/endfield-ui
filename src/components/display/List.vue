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

.ef-list--plain > :deep(li + li) {
  border-top: 1px solid var(--ef-line);
}

/* 行带：凹陷的画布上一条条深色的行，行间留 6px 的缝 */
.ef-list--band {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.75rem;
  background: var(--ef-surface-sunken);
}
</style>
