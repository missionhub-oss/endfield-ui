<script setup lang="ts">
/*
 * 全部组件墙：一张无分类、无介绍的缩略图总表。
 *
 * 每个格子固定 720×520 的画布，按当前密度缩放；默认“全览”在 1920 宽屏上
 * 一屏能看完所有格子，右上角的“细看”可以放大到可读尺寸。
 * 悬浮格子上会显示组件名，但页面上不写任何说明。
 */
import { onBeforeUnmount, onMounted, shallowRef } from "vue";
import demos from "virtual:component-demos";
import { useTheme } from "../src/composables/useTheme";
import ComboTile from "./ComboTile.vue";

type Tile = { name: string; component: unknown };

const tiles = shallowRef<Tile[]>([]);
const dense = shallowRef(true);

/* 少数复杂组件占 2×2，混排时形成节奏；其余 1×1 */
const featureNames = new Set([
  "Table",
  "SideRail",
  "Calendar",
  "ItemGrid",
  "ImageViewer",
  "SplashScreen",
]);

onMounted(async () => {
  document.body.classList.add("wall-mode");
  const all = await Promise.all(
    demos.map(async (demo) => {
      const module = await demo.load();
      return { name: demo.name, component: module.default };
    }),
  );
  /* 第一格是组合展示：几个基础控件放在同一张画布里 */
  tiles.value = [{ name: "组合展示", component: ComboTile }, ...all];
});

onBeforeUnmount(() => {
  document.body.classList.remove("wall-mode");
});

const { theme, setTheme } = useTheme();
</script>

<template>
  <div class="wall" :class="{ 'wall--dense': dense }">
    <main class="wall__grid">
      <article
        v-for="tile in tiles"
        :key="tile.name"
        class="tile"
        :class="{ 'tile--feature': featureNames.has(tile.name) }"
        :data-name="tile.name"
        :title="tile.name"
      >
        <div class="tile__canvas">
          <component :is="tile.component" />
        </div>
      </article>
    </main>

    <div class="wall__controls">
      <button type="button" @click="dense = !dense">
        {{ dense ? "细看" : "全览" }}
      </button>
      <button
        type="button"
        :class="{ 'is-on': theme === 'light' }"
        @click="setTheme('light')"
      >
        LIGHT
      </button>
      <button
        type="button"
        :class="{ 'is-on': theme === 'dark' }"
        @click="setTheme('dark')"
      >
        DARK
      </button>
    </div>
  </div>
</template>
