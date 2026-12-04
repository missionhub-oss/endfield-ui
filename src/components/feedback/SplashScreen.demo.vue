<script setup lang="ts">
/*
 * SplashScreen 演示：横排、竖排、不确定进度、底图、只有进度，
 * 以及“充填 → 铺满 → 淡出”的完整退场和整页模式。
 * 标志是原创占位，不引官方图片。
 */
import { defineComponent, h, onBeforeUnmount, ref } from "vue";
import Button from "../action/Button.vue";
import SplashScreen from "./SplashScreen.vue";

/* 演示用的原创标志：一块被斜切了一刀的方块，下面是虚构的队名 */
const DemoMark = defineComponent({
  name: "SplashDemoMark",
  setup() {
    return () =>
      h(
        "svg",
        { viewBox: "0 0 132 134", role: "img", "aria-label": "第七勘探队" },
        [
          h("path", { d: "M26 6h80v80H26z", fill: "currentColor" }),
          h("path", {
            d: "M26 86 106 6v24L50 86z",
            class: "demo-mark-cut",
          }),
          h(
            "text",
            {
              x: 66,
              y: 120,
              "text-anchor": "middle",
              fill: "currentColor",
              "font-size": 15,
              "font-weight": 800,
              "letter-spacing": 2,
              class: "demo-mark-word",
            },
            "SEVENTH",
          ),
        ],
      );
  },
});

const progress = ref(0);
const open = ref(false);
const note = ref("");
let timer: number | undefined;

const fullProgress = ref(0);
const fullOpen = ref(false);
const fullNote = ref("");
let fullTimer: number | undefined;

function stopTimer() {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
}

function stopFullTimer() {
  if (fullTimer !== undefined) window.clearInterval(fullTimer);
  fullTimer = undefined;
}

function startSequence() {
  stopTimer();
  progress.value = 0;
  open.value = true;
  note.value = "";

  timer = window.setInterval(() => {
    progress.value = Math.min(100, progress.value + 9);
    if (progress.value >= 100) {
      stopTimer();
      open.value = false;
    }
  }, 220);
}

function startFullscreen() {
  stopFullTimer();
  fullProgress.value = 0;
  fullOpen.value = true;
  fullNote.value = "";

  fullTimer = window.setInterval(() => {
    fullProgress.value = Math.min(100, fullProgress.value + 9);
    if (fullProgress.value >= 100) {
      stopFullTimer();
      fullOpen.value = false;
    }
  }, 220);
}

onBeforeUnmount(() => {
  stopTimer();
  stopFullTimer();
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>横排</h3>
      <div class="frame frame--wide">
        <div class="frame__page">页面内容</div>
        <SplashScreen
          :value="51"
          :fullscreen="false"
          tagline="SEVENTH SURVEY TEAM / FIELD ARCHIVE"
          caption="ENDFIELD-VUE&#10;REV 2026.12"
        >
          <template #logo><DemoMark /></template>
        </SplashScreen>
      </div>
    </section>

    <section>
      <h3>竖排</h3>
      <p class="hint">横竖看的是它所在的那一块，不是视口；竖排不显示三角标与微文字。</p>
      <div class="frame frame--portrait">
        <div class="frame__page">页面内容</div>
        <SplashScreen
          :value="51"
          :fullscreen="false"
          tagline="SEVENTH SURVEY TEAM / FIELD ARCHIVE"
          caption="ENDFIELD-VUE&#10;REV 2026.12"
        >
          <template #logo><DemoMark /></template>
        </SplashScreen>
      </div>
    </section>

    <section>
      <h3>不确定进度</h3>
      <div class="frame frame--wide">
        <div class="frame__page">页面内容</div>
        <SplashScreen
          :fullscreen="false"
          status="CONNECTING"
          tagline="WAITING FOR THE FRONTIER"
        >
          <template #logo><DemoMark /></template>
        </SplashScreen>
      </div>
    </section>

    <section>
      <h3>带底图</h3>
      <p class="hint">底图随进度从模糊（8px）变清晰。</p>
      <div class="frame frame--wide">
        <div class="frame__page">页面内容</div>
        <SplashScreen
          :value="24"
          :fullscreen="false"
          tagline="SEVENTH SURVEY TEAM / FIELD ARCHIVE"
        >
          <template #logo><DemoMark /></template>
          <template #backdrop><div class="demo-backdrop" /></template>
        </SplashScreen>
      </div>
    </section>

    <section>
      <h3>只有进度</h3>
      <div class="frame frame--wide">
        <div class="frame__page">页面内容</div>
        <SplashScreen :value="51" :fullscreen="false" :decor="false" />
      </div>
    </section>

    <section>
      <h3>充填后揭示</h3>
      <p class="hint">进度到 100 把 open 置为 false：走满、铺满、淡出，后面的两秒多是它自己走的。</p>
      <div class="frame frame--wide">
        <div class="frame__page">页面内容</div>
        <SplashScreen
          :value="progress"
          :open="open"
          :fullscreen="false"
          tagline="SEVENTH SURVEY TEAM / FIELD ARCHIVE"
          caption="ENDFIELD-VUE&#10;REV 2026.12"
          @reveal="note = '页面露出来了'"
          @exited="note = '开屏页已经卸载'"
        >
          <template #logo><DemoMark /></template>
          <template #backdrop><div class="demo-backdrop" /></template>
        </SplashScreen>
      </div>
      <div class="row">
        <Button variant="light" size="sm" @click="startSequence">重播</Button>
        <span class="note" aria-live="polite">{{ note }}</span>
      </div>
    </section>

    <section>
      <h3>整页</h3>
      <p class="hint">铺满视口、锁住页面；开始淡出之前，页面还完全被黄色盖着。</p>
      <div class="row">
        <Button variant="action" @click="startFullscreen">打开整页开屏</Button>
        <span class="note" aria-live="polite">{{ fullNote }}</span>
      </div>
      <SplashScreen
        :value="fullProgress"
        :open="fullOpen"
        tagline="SEVENTH SURVEY TEAM / FIELD ARCHIVE"
        caption="ENDFIELD-VUE&#10;REV 2026.12"
        @reveal="fullNote = '页面露出来了'"
        @exited="fullNote = '开屏页已经卸载'"
      >
        <template #logo><DemoMark /></template>
        <template #backdrop><div class="demo-backdrop" /></template>
      </SplashScreen>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.hint {
  max-width: 42rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.note { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }

.frame {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
.frame--wide { width: 100%; max-width: 56rem; aspect-ratio: 16 / 9; }
.frame--portrait { width: 18.5rem; max-width: 100%; height: 40rem; }
.frame__page {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

/* 演示用的底图：两张渐变叠出来的暗色场景，不引外部图片 */
.demo-backdrop {
  width: 100%;
  height: 100%;
  background:
    radial-gradient(
      circle at 30% 20%,
      color-mix(in srgb, var(--ef-neutral-600) 45%, transparent),
      transparent 60%
    ),
    linear-gradient(160deg, var(--ef-neutral-800), var(--ef-neutral-950));
}

.demo :deep(.demo-mark-cut) { fill: var(--ef-surface); }
.demo :deep(.demo-mark-word) {
  font-family: var(--ef-font-display);
  letter-spacing: 0.12em;
}
</style>
