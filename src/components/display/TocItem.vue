<script lang="ts">
import type { Component } from "vue";
import type { TocLevel } from "./Toc.vue";

export type TocItemProps = {
  /** #小节的 id。小节就是按 # 后面这一段找的。 */
  href?: string;
  /** 小节的 id。地址在路由库链接组件手里时用它。 */
  section?: string;
  /** 第几级，只影响缩进。默认 1。 */
  level?: TocLevel;
  /** 换成路由库的链接组件，例如 RouterLink。 */
  as?: string | Component;
};

const sectionOf = (href: string | undefined) => {
  const hash = href?.split("#")[1];
  if (!hash) return undefined;
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
};
</script>

<script setup lang="ts">
/*
 * 目录里的一项：一个指向小节的锚点链接。
 *
 *   <TocItem href="#bulletin">最新情报</TocItem>
 *   <TocItem href="#fieldwork" level="2">日常作业</TocItem>
 *
 * 缩进只分三级；当前项由父级 Toc 的 IntersectionObserver 决定，
 * 文字不加粗（加粗会让折行变掉、整列目录跟着跳），靠引线上的粗条标出来。
 */
import { computed, inject, onBeforeUnmount, onMounted, watch } from "vue";
import { tocContextKey } from "./Toc.vue";

const props = withDefaults(defineProps<TocItemProps>(), {
  level: 1,
});

const injected = inject(tocContextKey);
if (!injected) {
  throw new Error("TocItem 要直接放在 Toc 里面");
}
const context = injected;

const section = computed(() => props.section ?? sectionOf(props.href));
const current = computed(
  () => section.value !== undefined && section.value === context.active.value,
);
const tag = computed(() => props.as ?? "a");
const classes = computed(() => [
  "ef-toc__link",
  `ef-toc__link--level-${props.level}`,
  { "is-current": current.value },
]);

function onClick() {
  // 父级 Toc 负责钉住当前项并安排这一次平滑滚动
  if (section.value !== undefined) context.pick(section.value);
}

onMounted(() => context.notify());

onBeforeUnmount(() => context.notify());

watch(section, () => context.notify());
</script>

<template>
  <li>
    <component
      :is="tag"
      :href="href"
      :class="classes"
      :data-toc-section="section"
      :data-level="level"
      :aria-current="current ? 'location' : undefined"
      @click="onClick"
    >
      <slot />
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-toc__link {
  position: relative;
  display: block;
  padding-block: 0.5rem;
  padding-inline-end: 0.5rem;
  line-height: 1.375;
  overflow-wrap: anywhere;
  color: var(--ef-ink-secondary);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;

  &:hover {
    color: var(--ef-ink);
  }

  &[aria-current] {
    color: var(--ef-ink);
  }
}

/* 三级缩进：4 / 7 / 10 个 0.25rem */
.ef-toc__link--level-1 { padding-inline-start: 1rem; }
.ef-toc__link--level-2 { padding-inline-start: 1.75rem; }
.ef-toc__link--level-3 { padding-inline-start: 2.5rem; }

/* 量不到位置时的兜底：当前项自己画一条粗条。列表能画滑动条时让出来。 */
.ef-toc__link[aria-current]::before {
  content: "";
  position: absolute;
  inset-block: 0.25rem;
  left: 0;
  inline-size: 3px;
  background: var(--ef-ink);
}

.ef-toc__list[data-indicator] .ef-toc__link[aria-current]::before {
  display: none;
}

@media (forced-colors: active) {
  .ef-toc__link[aria-current]::before {
    background: Highlight;
  }
}
</style>
