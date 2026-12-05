<script setup lang="ts">
/*
 * ResourceChip 演示：尺寸、有无图标、字符图标、空槽、读屏说明，
 * 以及使用方 class 覆盖默认尺寸与配色。
 * 资源图标由使用方提供；这里用原创的几何占位与字符。
 */
import ResourceChip from "./ResourceChip.vue";

const resources = [
  {
    label: "燃料 1,280",
    value: "1,280",
    path: "M8 2 13 5v6L8 14 3 11V5z",
  },
  {
    label: "矿样 64",
    value: "64",
    path: "M8 2l5 4-2 6H5L3 6z",
  },
  {
    label: "补给箱 7",
    value: "7",
    path: "M3 5h10v8H3zM3 5l2-2h6l2 2",
  },
];
</script>

<template>
  <div class="demo">
    <section>
      <h3>带图标</h3>
      <div class="row">
        <ResourceChip
          v-for="item in resources"
          :key="item.label"
          :label="item.label"
        >
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path :d="item.path" />
            </svg>
          </template>
          {{ item.value }}
        </ResourceChip>
      </div>
    </section>

    <section>
      <h3>没有图标</h3>
      <div class="row">
        <ResourceChip>12,480</ResourceChip>
        <ResourceChip size="sm">8,060</ResourceChip>
      </div>
    </section>

    <section>
      <h3>字符图标与空槽</h3>
      <div class="row">
        <ResourceChip label="样本 42">
          <template #icon>◆</template>
          42
        </ResourceChip>
        <ResourceChip size="sm" label="样本 9">
          <template #icon>◇</template>
          9
        </ResourceChip>
        <ResourceChip label="补给 3,600">
          <template #icon> </template>
          3,600
        </ResourceChip>
      </div>
    </section>

    <section>
      <h3>使用方覆盖尺寸与配色</h3>
      <div class="row">
        <ResourceChip class="hero" label="燃料 1,280">1,280</ResourceChip>
        <ResourceChip class="hero" label="补给箱 7">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M3 5h10v8H3zM3 5l2-2h6l2 2" />
            </svg>
          </template>
          7
        </ResourceChip>
      </div>
      <p class="note">// class 直接改高度、底色与字号，和参考的 className 合并顺序一致</p>
    </section>

    <section>
      <h3>小号</h3>
      <div class="row">
        <ResourceChip
          v-for="item in resources"
          :key="item.label"
          size="sm"
          :label="item.label"
        >
          <template #icon>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path :d="item.path" />
            </svg>
          </template>
          {{ item.value }}
        </ResourceChip>
        <ResourceChip size="sm">12,480</ResourceChip>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 40rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
/* 演示使用方 class：0 特异性让 h-8 / bg / text 这类覆盖真的生效 */
.hero {
  height: 2rem;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font-size: var(--ef-text-base);
}
.note {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
