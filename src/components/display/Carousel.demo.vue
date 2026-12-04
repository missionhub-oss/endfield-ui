<script setup lang="ts">
/*
 * Carousel 演示：默认、进度短横 + 循环、宽幅、受控、幻灯片内链接、自动播放。
 * 画面用 CSS 渐变和网格占位，不引外部图片。
 */
import { ref } from "vue";
import Carousel from "./Carousel.vue";
import CarouselSlide from "./CarouselSlide.vue";

const scenes = [
  {
    title: "线路测绘",
    description: "沿着管廊布设信标，把走过的每一段记进图里。没测过的地方在图上是一片斜纹。",
  },
  {
    title: "物资调度",
    description: "把批次派往各个站点；延误超过两小时的会自动上报给值班调度。",
  },
  {
    title: "站点维护",
    description: "滤芯、电池、信标都有寿命。到期前三天，站点会出现在待办里。",
  },
  {
    title: "夜间值守",
    description: "深色的画面：翻页钮的白底有意不随主题变，压在哪种图上都看得见。",
  },
  {
    title: "档案归集",
    description: "到站满三十天的批次进档案，按站点和月份分开存放。",
  },
];

const index = ref(1);
const autoplay = ref(false);
/* 动态删减：当前张在本次更新里不能被短暂 inert 掉 */
const dynamicScenes = ref(scenes.slice());
const dynamicIndex = ref(scenes.length - 1);

function removeFirstScene() {
  if (dynamicScenes.value.length > 1) {
    dynamicScenes.value = dynamicScenes.value.slice(1);
  }
}

function restoreScenes() {
  dynamicScenes.value = scenes.slice();
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <div class="frame">
        <Carousel aria-label="玩法介绍">
          <CarouselSlide
            v-for="(scene, position) in scenes"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${position}`">
              <span class="scene__code">SCENE / {{ String(position + 1).padStart(2, "0") }}</span>
            </div>
          </CarouselSlide>
        </Carousel>
      </div>
    </section>

    <section>
      <h3>进度短横，首尾相接</h3>
      <div class="frame">
        <Carousel aria-label="玩法介绍" indicator loop>
          <CarouselSlide
            v-for="(scene, position) in scenes"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${position}`" />
          </CarouselSlide>
        </Carousel>
      </div>
    </section>

    <section>
      <h3>宽幅 21/9</h3>
      <div class="frame">
        <Carousel aria-label="站点全景" ratio="21/9" indicator>
          <CarouselSlide
            v-for="(scene, position) in scenes.slice(0, 3)"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${position}`" />
          </CarouselSlide>
        </Carousel>
      </div>
    </section>

    <section>
      <h3>受控：下标在外面</h3>
      <div class="frame stack">
        <Carousel aria-label="玩法介绍" v-model:index="index">
          <CarouselSlide
            v-for="(scene, position) in scenes"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${position}`" />
          </CarouselSlide>
        </Carousel>
        <div class="row">
          <button type="button" class="demo-button" @click="index = 0">回到第一张</button>
          <button type="button" class="demo-button" @click="index = scenes.length - 1">
            跳到最后一张
          </button>
          <span class="readout">index = {{ index }}</span>
        </div>
      </div>
    </section>

    <section>
      <h3>动态删减</h3>
      <div class="frame stack">
        <Carousel aria-label="动态删减演示" v-model:index="dynamicIndex">
          <CarouselSlide
            v-for="scene in dynamicScenes"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${scenes.indexOf(scene)}`" />
          </CarouselSlide>
        </Carousel>
        <div class="row">
          <button
            type="button"
            class="demo-button"
            :disabled="dynamicScenes.length <= 1"
            @click="removeFirstScene"
          >
            删掉第一张
          </button>
          <button type="button" class="demo-button" @click="restoreScenes">
            恢复五张
          </button>
          <span class="readout">index = {{ dynamicIndex }}</span>
        </div>
      </div>
    </section>

    <section>
      <h3>幻灯片里有链接</h3>
      <div class="frame">
        <Carousel aria-label="站点介绍">
          <CarouselSlide
            v-for="(scene, position) in scenes.slice(0, 3)"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${position}`">
              <a class="scene__link" :href="`#carousel-scene-${position + 1}`">
                了解{{ scene.title }}
              </a>
            </div>
          </CarouselSlide>
        </Carousel>
      </div>
    </section>

    <section>
      <h3>自动播放</h3>
      <div class="frame stack">
        <Carousel
          aria-label="玩法介绍"
          indicator
          loop
          :autoplay="autoplay"
          :autoplay-interval="2500"
        >
          <CarouselSlide
            v-for="(scene, position) in scenes"
            :key="scene.title"
            :title="scene.title"
            :description="scene.description"
          >
            <div class="scene" :class="`scene--${position}`" />
          </CarouselSlide>
        </Carousel>
        <label class="toggle">
          <input v-model="autoplay" type="checkbox" />
          <span>自动翻页（组件内有暂停钮，悬停或聚焦也会暂停）</span>
        </label>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.frame { max-width: 38rem; }
.stack { display: grid; gap: 0.75rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }

.scene {
  position: relative;
  background-color: var(--ef-surface-sunken);
  background-image:
    linear-gradient(var(--ef-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--ef-line) 1px, transparent 1px);
  background-size: 72px 72px;
}
.scene--0 { background-image: linear-gradient(135deg, var(--ef-neutral-700), var(--ef-neutral-900) 55%, var(--ef-neutral-800)); }
.scene--1 { background-image: linear-gradient(160deg, var(--ef-neutral-300), var(--ef-neutral-600)); }
.scene--2 { background-image: linear-gradient(120deg, var(--ef-neutral-800), var(--ef-neutral-500)); }
.scene--3 { background-image: linear-gradient(180deg, var(--ef-neutral-950), var(--ef-neutral-800)); }
.scene--4 { background-image: linear-gradient(135deg, var(--ef-neutral-200), var(--ef-neutral-700)); }

.scene__code {
  position: absolute;
  bottom: 0.75rem;
  right: 0.75rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.08em;
  color: color-mix(in srgb, var(--ef-neutral-0) 70%, transparent);
}
.scene__link {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  padding: 0.375rem 0.75rem;
  background: var(--ef-surface);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.scene__link:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}
.demo-button {
  padding: 0.5rem 0.875rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
}
.demo-button:hover { background: var(--ef-surface-muted); }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.toggle { display: inline-flex; align-items: center; gap: 0.5rem; font-size: var(--ef-text-sm); }
</style>
