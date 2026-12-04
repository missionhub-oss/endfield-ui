<script setup lang="ts">
/*
 * EndfieldSplashScreen 演示：横排、竖排、自定义标志/底图，以及
 * 充填 → 铺满 → 淡出的完整退场序列。全部 fullscreen=false，放在定比例的框里看。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import EndfieldSplashScreen from "./EndfieldSplashScreen.vue";
import { prism, splashLogo } from "./demo-art";

const progress = ref(0);
const done = ref(false);
const exited = ref(false);
const revealed = ref(false);
let timer: number | undefined;
let finishTimer: number | undefined;

function stop() {
  if (timer !== undefined) window.clearInterval(timer);
  if (finishTimer !== undefined) window.clearTimeout(finishTimer);
  timer = undefined;
  finishTimer = undefined;
}

function start() {
  stop();
  progress.value = 0;
  done.value = false;
  exited.value = false;
  revealed.value = false;
  timer = window.setInterval(() => {
    progress.value = Math.min(100, progress.value + 9);
    if (progress.value >= 100) {
      stop();
      finishTimer = window.setTimeout(() => (done.value = true), 350);
    }
  }, 220);
}

onMounted(start);
onBeforeUnmount(stop);

const staticValue = ref(51);
const portraitValue = ref(64);
</script>

<template>
  <div class="demo">
    <section>
      <h3>完整序列</h3>
      <div class="frame frame--wide">
        <div class="page">
          <span>页面内容</span>
          <small>reveal: {{ revealed }} · exited: {{ exited }}</small>
        </div>
        <EndfieldSplashScreen
          :value="progress"
          :open="!done"
          :fullscreen="false"
          @reveal="revealed = true"
          @exited="exited = true"
        />
      </div>
      <div class="controls">
        <button type="button" @click="start">重播</button>
        <span>{{ progress }}% · {{ done ? "退场" : "加载中" }}</span>
      </div>
    </section>

    <section>
      <h3>静态进度 / 横排</h3>
      <div class="frame frame--wide">
        <EndfieldSplashScreen :value="staticValue" :fullscreen="false" />
      </div>
      <label class="controls">
        <span>进度 {{ staticValue }}</span>
        <input v-model.number="staticValue" type="range" min="0" max="100" />
      </label>
    </section>

    <section>
      <h3>刚开始：底图还是模糊的</h3>
      <div class="frame frame--wide">
        <EndfieldSplashScreen :value="4" :fullscreen="false" />
      </div>
    </section>

    <section>
      <h3>竖排</h3>
      <div class="frame frame--portrait">
        <EndfieldSplashScreen :value="portraitValue" :fullscreen="false" />
      </div>
      <label class="controls">
        <span>进度 {{ portraitValue }}</span>
        <input v-model.number="portraitValue" type="range" min="0" max="100" />
      </label>
    </section>

    <section>
      <h3>不确定进度</h3>
      <div class="frame frame--wide">
        <EndfieldSplashScreen :fullscreen="false" status="Synchronizing..." />
      </div>
    </section>

    <section>
      <h3>自己的标志与底图</h3>
      <div class="frame frame--wide">
        <EndfieldSplashScreen
          :value="37"
          :fullscreen="false"
          :logoSrc="splashLogo"
          :backdropSrc="prism"
          logo-alt="第七勘探队"
          tagline="BEYOND THE SIGNAL / INTO THE UNKNOWN"
        />
      </div>
    </section>

    <section>
      <h3>关掉图片（data-ef-game-images="off"）</h3>
      <div class="frame frame--wide" data-ef-game-images="off">
        <EndfieldSplashScreen :value="51" :fullscreen="false" />
      </div>
    </section>

    <section>
      <h3>变量写 none：微标与三角标不画</h3>
      <div
        class="frame frame--wide"
        :style="{
          '--ef-game-splash-deco': 'none',
          '--ef-game-splash-mark': 'none',
        }"
      >
        <EndfieldSplashScreen :value="51" :fullscreen="false" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.frame {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
.frame--wide { aspect-ratio: 16 / 9; width: 100%; max-width: 56rem; }
.frame--portrait { width: 18.5rem; max-width: 100%; height: 40rem; }
.page {
  display: grid;
  height: 100%;
  place-content: center;
  gap: 0.5rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  text-align: center;
}
.page small { font-size: var(--ef-text-xs); }
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);
}
.controls button {
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
  cursor: pointer;
}
.controls input { width: 12rem; max-width: 100%; }
</style>
