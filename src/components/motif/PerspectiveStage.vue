<script setup lang="ts">
/*
 * 五面单点透视 3D 展厅容器：顶棚、左右侧墙、退深地坪（含 3D 地板印记）与远景主墙。
 *
 * 用法：
 *   <PerspectiveStage left-code="SECTOR // W-01" right-code="SECTOR // E-04" motto="持续精进 · 共建生态">
 *     <div class="focal-wall">主墙内容</div>
 *   </PerspectiveStage>
 *   <PerspectiveStage>
 *     <template #left-wall>自定义左侧墙</template>
 *     <template #overlay>2D 互动浮层</template>
 *     <div>主墙内容</div>
 *   </PerspectiveStage>
 *
 * 颜色全部默认取 --ef-* 令牌，并开放 --ef-stage-* 表面变量供业务皮肤定制；
 * 离屏、后台标签页或系统开启减少动效时自动暂停大气动画，窄屏自动折叠为平面展墙。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import Hatch from "./Hatch.vue";

const props = withDefaults(
  defineProps<{
    /** 左侧裙墙编号铭文。 */
    leftCode?: string;
    /** 右侧裙墙编号铭文。 */
    rightCode?: string;
    /** 3D 地板印记文案；窄屏时自动降级到底部横带。 */
    motto?: string;
    /** 单点透视视距（px），默认 760。 */
    perspective?: number;
    /** 垂直灭点位置，默认 41%。 */
    originY?: string;
    /** 是否显示底边斜纹收边条。 */
    hatch?: boolean;
    /** 是否显示房间内光束与浮尘大气层。 */
    atmosphere?: boolean;
    /** 窄屏（<= 860px）是否折叠侧墙与地坪为平面主墙。 */
    mobileCollapse?: boolean;
  }>(),
  {
    leftCode: "",
    rightCode: "",
    motto: "",
    perspective: 760,
    originY: "41%",
    hatch: true,
    atmosphere: true,
    mobileCollapse: true,
  },
);

const stageRef = ref<HTMLElement | null>(null);
const motionPaused = ref(false); // 离屏、隐藏或减少动效时暂停所有装饰动画

const motes = [
  { id: 1, x: 14, y: 74, size: 3.5, dur: 9.2, delay: -1.4, z: -90, accent: true },
  { id: 2, x: 24, y: 58, size: 2.5, dur: 11.4, delay: -4.2, z: -170, accent: false },
  { id: 3, x: 35, y: 78, size: 3, dur: 10.6, delay: -2.8, z: -130, accent: true },
  { id: 4, x: 47, y: 66, size: 2.5, dur: 12.2, delay: -6.1, z: -210, accent: false },
  { id: 5, x: 58, y: 74, size: 3.5, dur: 9.8, delay: -3.5, z: -110, accent: true },
  { id: 6, x: 69, y: 56, size: 2.5, dur: 11.8, delay: -7.4, z: -190, accent: false },
  { id: 7, x: 78, y: 72, size: 3, dur: 10.2, delay: -5.1, z: -140, accent: true },
  { id: 8, x: 85, y: 60, size: 3, dur: 12.6, delay: -1.9, z: -100, accent: true },
  { id: 9, x: 30, y: 40, size: 2, dur: 13.0, delay: -8.2, z: -240, accent: false },
  { id: 10, x: 64, y: 38, size: 2.5, dur: 10.8, delay: -4.8, z: -160, accent: true },
];

const viewportStyle = computed(() => ({
  perspective: `${props.perspective}px`,
  perspectiveOrigin: `50% ${props.originY}`,
}));

let cleanupMotion: (() => void) | null = null;

onMounted(() => {
  const stage = stageRef.value;
  if (!stage || typeof window === "undefined") return;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let visible = true;

  const updateMotion = () => {
    motionPaused.value = document.hidden || !visible || Boolean(reducedMotion?.matches);
  };

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      updateMotion();
    });
    observer.observe(stage);
  }

  document.addEventListener("visibilitychange", updateMotion);
  reducedMotion?.addEventListener?.("change", updateMotion);
  updateMotion();

  cleanupMotion = () => {
    observer?.disconnect();
    document.removeEventListener("visibilitychange", updateMotion);
    reducedMotion?.removeEventListener?.("change", updateMotion);
  };
});

onBeforeUnmount(() => {
  cleanupMotion?.();
  cleanupMotion = null;
});
</script>

<template>
  <section
    ref="stageRef"
    class="ef-perspective-stage"
    :class="{
      'ef-perspective-stage--paused': motionPaused,
      'ef-perspective-stage--collapsible': mobileCollapse,
    }"
    :data-motion="motionPaused ? 'paused' : 'running'"
  >
    <div class="ef-perspective-stage__viewport" :style="viewportStyle">
      <div class="ef-perspective-stage__room">
        <!-- 1. 顶棚平面 -->
        <div class="ef-perspective-stage__ceiling" aria-hidden="true">
          <slot name="ceiling">
            <div class="ef-perspective-stage__coffers" />
            <span class="ef-perspective-stage__beam ef-perspective-stage__beam--1" />
            <span class="ef-perspective-stage__beam ef-perspective-stage__beam--2" />
            <span class="ef-perspective-stage__beam ef-perspective-stage__beam--3" />
            <span class="ef-perspective-stage__skylight" />
          </slot>
        </div>

        <!-- 2. 左侧 3D 纵深墙 -->
        <div class="ef-perspective-stage__wall-left" aria-hidden="true">
          <slot name="left-wall">
            <div class="ef-perspective-stage__bay-frame">
              <div class="ef-perspective-stage__mullions" />
            </div>
            <div class="ef-perspective-stage__dado">
              <span class="ef-perspective-stage__dado-trim" />
              <span v-if="leftCode" class="ef-perspective-stage__dado-code">{{ leftCode }}</span>
            </div>
          </slot>
        </div>

        <!-- 3. 右侧 3D 纵深墙 -->
        <div class="ef-perspective-stage__wall-right" aria-hidden="true">
          <slot name="right-wall">
            <div class="ef-perspective-stage__bay-frame">
              <div class="ef-perspective-stage__panels" />
            </div>
            <div class="ef-perspective-stage__dado ef-perspective-stage__dado--right">
              <span class="ef-perspective-stage__dado-trim" />
              <span v-if="rightCode" class="ef-perspective-stage__dado-code">{{ rightCode }}</span>
            </div>
          </slot>
        </div>

        <!-- 4. 退深地坪平面与 3D 地板印记 -->
        <div class="ef-perspective-stage__floor">
          <slot name="floor">
            <div class="ef-perspective-stage__tiles" aria-hidden="true" />
            <div class="ef-perspective-stage__sunpool" aria-hidden="true" />
            <span class="ef-perspective-stage__scan" aria-hidden="true" />
          </slot>
          <div class="ef-perspective-stage__inscription">
            <slot name="floor-inscription">
              <template v-if="motto">
                <span class="ef-perspective-stage__bracket" aria-hidden="true" />
                <span class="ef-perspective-stage__rule" aria-hidden="true" />
                <p class="ef-perspective-stage__motto">{{ motto }}</p>
                <span class="ef-perspective-stage__rule" aria-hidden="true" />
                <span class="ef-perspective-stage__bracket" aria-hidden="true" />
              </template>
            </slot>
          </div>
        </div>

        <!-- 5. 远景主墙（承载默认插槽内容） -->
        <div class="ef-perspective-stage__backwall">
          <slot />
        </div>

        <!-- 6. 室内光束与 3D 浮尘 -->
        <div v-if="atmosphere" class="ef-perspective-stage__atmosphere" aria-hidden="true">
          <slot name="atmosphere">
            <div class="ef-perspective-stage__beam-light ef-perspective-stage__beam-light--a" />
            <div class="ef-perspective-stage__beam-light ef-perspective-stage__beam-light--b" />
            <span
              v-for="mote in motes"
              :key="mote.id"
              class="ef-perspective-stage__mote"
              :class="{ 'is-accent': mote.accent }"
              :style="{
                '--ef-mote-x': `${mote.x}%`,
                '--ef-mote-y': `${mote.y}%`,
                '--ef-mote-size': `${mote.size}px`,
                '--ef-mote-dur': `${mote.dur}s`,
                '--ef-mote-delay': `${mote.delay}s`,
                '--ef-mote-z': `${mote.z}px`,
              }"
            />
          </slot>
        </div>
      </div>

      <!-- 2D 互动浮层槽（如空间宠物或 HUD） -->
      <div class="ef-perspective-stage__overlay">
        <slot name="overlay" />
      </div>

      <!-- 窄屏降级铭文横带 -->
      <div v-if="motto" class="ef-perspective-stage__motto-mobile">
        <span class="ef-perspective-stage__motto-rule" aria-hidden="true" />
        <p>{{ motto }}</p>
        <span class="ef-perspective-stage__motto-rule" aria-hidden="true" />
      </div>
    </div>

    <Hatch v-if="hatch" class="ef-perspective-stage__hatch" />
  </section>
</template>

<style scoped lang="scss">
.ef-perspective-stage {
  position: relative;
  overflow: clip;
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-stage-backdrop, var(--ef-surface-inverse));
  --ef-stage-z-back: -380px;
  --ef-stage-z-front: 120px;
  --ef-stage-wall-depth: 500px;
}

.ef-perspective-stage--paused,
.ef-perspective-stage--paused *,
.ef-perspective-stage--paused *::before,
.ef-perspective-stage--paused *::after {
  animation-play-state: paused;
}

:where(.ef-perspective-stage__viewport) {
  position: relative;
  width: 100%;
  height: var(--ef-stage-height, clamp(35rem, calc(100svh - 4rem), 65rem));
  overflow: hidden;
}

.ef-perspective-stage__room {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  pointer-events: none;
}

/* --- 1. 顶棚平面 ---------------------------------------------------- */
.ef-perspective-stage__ceiling {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: var(--ef-stage-wall-depth);
  transform-origin: center top;
  transform: translateZ(var(--ef-stage-z-front)) rotateX(-90deg);
  background: var(
    --ef-stage-ceiling-bg,
    linear-gradient(
      180deg,
      var(--ef-surface-inverse) 0%,
      color-mix(in srgb, var(--ef-surface-inverse) 86%, var(--ef-surface-muted)) 100%
    )
  );
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.ef-perspective-stage__coffers {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(
      to right,
      color-mix(in srgb, var(--ef-ink) 28%, transparent) 4px,
      color-mix(in srgb, var(--ef-action) 16%, transparent) 5px,
      transparent 5px
    ),
    linear-gradient(
      to bottom,
      color-mix(in srgb, var(--ef-ink) 24%, transparent) 3px,
      color-mix(in srgb, var(--ef-line) 20%, transparent) 4px,
      transparent 4px
    );
  background-size: 10rem 100%, 100% 6.875rem;
}

.ef-perspective-stage__beam {
  position: absolute;
  right: 0;
  left: 0;
  height: 1.5rem;
  background: var(--ef-stage-beam-bg, var(--ef-control));
  border-bottom: 2px solid var(--ef-stage-accent, var(--ef-action));
}

.ef-perspective-stage__beam--1 { top: 24%; }
.ef-perspective-stage__beam--2 { top: 56%; }
.ef-perspective-stage__beam--3 { top: 86%; }

.ef-perspective-stage__skylight {
  position: absolute;
  right: 22%;
  bottom: 7%;
  left: 22%;
  height: 0.25rem;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--ef-ink-inverse) 85%, transparent) 50%,
    transparent
  );
  opacity: 0.8;
}

/* --- 2 & 3. 左右 3D 纵深墙 ----------------------------------------- */
.ef-perspective-stage__wall-left,
.ef-perspective-stage__wall-right {
  position: absolute;
  top: 0;
  bottom: 0;
  width: var(--ef-stage-wall-depth);
  display: flex;
  flex-direction: column;
  background: var(--ef-stage-side-bg, var(--ef-surface-sunken));
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.ef-perspective-stage__wall-left {
  left: 0;
  transform-origin: left center;
  transform: translateZ(var(--ef-stage-z-front)) rotateY(90deg);
  border-right: 0.75rem solid var(--ef-stage-frame, var(--ef-line-strong));
}

.ef-perspective-stage__wall-right {
  right: 0;
  transform-origin: right center;
  transform: translateZ(var(--ef-stage-z-front)) rotateY(-90deg);
  border-left: 0.75rem solid var(--ef-stage-frame, var(--ef-line-strong));
}

.ef-perspective-stage__bay-frame {
  position: relative;
  flex: 1 1 auto;
  margin: 1rem;
  border: 0.25rem solid var(--ef-stage-frame, var(--ef-line-strong));
  background: var(--ef-surface-raised);
  overflow: hidden;
}

.ef-perspective-stage__mullions {
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
    to right,
    var(--ef-line-strong) 0 0.375rem,
    transparent 0.375rem 2.125rem
  );
}

.ef-perspective-stage__panels {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to bottom, var(--ef-line) 1px, transparent 1px),
    linear-gradient(to right, var(--ef-line) 1px, transparent 1px);
  background-size: 100% 3rem, 4.5rem 100%;
}

.ef-perspective-stage__dado {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  height: 24%;
  padding-inline: 1.75rem;
  background: var(--ef-stage-dado-bg, var(--ef-surface-inverse));
  border-top: 0.25rem solid var(--ef-stage-frame, var(--ef-line-strong));
}

.ef-perspective-stage__dado--right {
  justify-content: flex-start;
}

.ef-perspective-stage__dado-trim {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: var(--ef-stage-accent, var(--ef-action));
  opacity: 0.75;
}

.ef-perspective-stage__dado-code {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 700;
  letter-spacing: 0.18em;
  color: color-mix(in srgb, var(--ef-ink-inverse) 60%, transparent);
}

/* --- 4. 退深地坪与 3D 地板印记 -------------------------------------- */
.ef-perspective-stage__floor {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: var(--ef-stage-wall-depth);
  transform-origin: center bottom;
  transform: translateZ(var(--ef-stage-z-front)) rotateX(90deg);
  background: var(
    --ef-stage-floor-bg,
    linear-gradient(180deg, var(--ef-surface-raised) 0%, var(--ef-surface-muted) 100%)
  );
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.ef-perspective-stage__tiles {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--ef-ink) 12%, transparent) 2px, transparent 2px),
    linear-gradient(to bottom, color-mix(in srgb, var(--ef-ink) 12%, transparent) 2px, transparent 2px);
  background-size: 7.5rem 100%, 100% 5.5rem;
}

.ef-perspective-stage__sunpool {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    118deg,
    color-mix(in srgb, var(--ef-action) 12%, transparent) 0%,
    transparent 55%
  );
}

.ef-perspective-stage__scan {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 10%, var(--ef-stage-accent, var(--ef-action)) 50%, transparent 90%);
  opacity: 0;
  animation: ef-stage-floor-sweep 7.6s linear infinite;
}

.ef-perspective-stage__inscription {
  position: absolute;
  right: 14%;
  bottom: 10.5rem;
  left: 14%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.75rem;
  padding-block: 0.9rem;
  border-top: 2px solid var(--ef-stage-motto-rule, color-mix(in srgb, var(--ef-action) 45%, transparent));
  border-bottom: 2px solid var(--ef-stage-motto-rule, color-mix(in srgb, var(--ef-action) 45%, transparent));
  background: var(
    --ef-stage-motto-bg,
    linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--ef-action) 10%, transparent) 50%, transparent 100%)
  );
}

.ef-perspective-stage__inscription:empty {
  display: none;
}

.ef-perspective-stage__bracket {
  width: 0.875rem;
  height: 0.875rem;
  border: 2px solid var(--ef-stage-accent, var(--ef-action));
  transform: rotate(45deg);
  flex-shrink: 0;
}

.ef-perspective-stage__rule {
  flex: 1 1 0;
  max-width: 7rem;
  height: 1px;
  background: var(--ef-stage-motto-rule, color-mix(in srgb, var(--ef-action) 45%, transparent));
}

.ef-perspective-stage__motto {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: clamp(1rem, 1.5vw, 1.35rem);
  font-weight: 700;
  letter-spacing: 0.28em;
  color: var(--ef-stage-motto-ink, var(--ef-ink));
  text-shadow: var(--ef-stage-motto-shadow, none);
  white-space: nowrap;
}

/* --- 5. 远景主墙（可交互焦点区） ------------------------------------ */
.ef-perspective-stage__backwall {
  position: absolute;
  inset: 0;
  transform: translateZ(var(--ef-stage-z-back));
  display: flex;
  flex-direction: column;
  background: var(--ef-stage-wall-bg, var(--ef-surface));
  border-inline: 0.75rem solid var(--ef-stage-wall-border, var(--ef-line-strong));
  pointer-events: auto;
  overflow: hidden;
}

/* --- 6. 室内光束与 3D 浮尘 ------------------------------------------ */
.ef-perspective-stage__atmosphere {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  pointer-events: none;
}

.ef-perspective-stage__beam-light {
  position: absolute;
  top: -15%;
  bottom: -15%;
  pointer-events: none;
}

.ef-perspective-stage__beam-light--a {
  left: 6%;
  width: 24%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--ef-stage-sun-strong, color-mix(in srgb, var(--ef-action) 10%, transparent)) 50%,
    transparent 100%
  );
  transform: translateZ(-160px) skewX(-28deg);
  animation: ef-stage-beam-a 11s ease-in-out infinite;
}

.ef-perspective-stage__beam-light--b {
  left: 28%;
  width: 18%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--ef-stage-sun-soft, color-mix(in srgb, var(--ef-ink) 5%, transparent)) 50%,
    transparent 100%
  );
  transform: translateZ(-240px) skewX(-28deg);
  animation: ef-stage-beam-b 14s ease-in-out infinite;
}

.ef-perspective-stage__mote {
  position: absolute;
  left: var(--ef-mote-x);
  top: var(--ef-mote-y);
  width: var(--ef-mote-size);
  height: var(--ef-mote-size);
  border-radius: var(--ef-radius-full);
  background: color-mix(in srgb, var(--ef-ink-inverse) 72%, transparent);
  transform: translateZ(var(--ef-mote-z));
  animation: ef-stage-mote-rise var(--ef-mote-dur) ease-in-out var(--ef-mote-delay) infinite;
}

.ef-perspective-stage__mote.is-accent {
  background: var(--ef-stage-accent, var(--ef-action));
  box-shadow: 0 0 10px color-mix(in srgb, var(--ef-stage-accent, var(--ef-action)) 70%, transparent);
}

/* --- 2D 浮层与窄屏降级铭文 ------------------------------------------ */
.ef-perspective-stage__overlay {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}

.ef-perspective-stage__overlay:empty {
  display: none;
}

.ef-perspective-stage__motto-mobile {
  display: none;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 0.75rem 1.25rem 1rem;
  background: var(--ef-stage-mobile-bar-bg, var(--ef-surface-sunken));

  p {
    margin: 0;
    font-family: var(--ef-font-tech);
    font-size: var(--ef-text-xs);
    font-weight: 700;
    letter-spacing: 0.2em;
    color: var(--ef-stage-motto-ink, var(--ef-ink));
    text-align: center;
  }
}

.ef-perspective-stage__motto-rule {
  width: clamp(2.25rem, 6vw, 5rem);
  height: 1px;
  background: var(--ef-stage-motto-rule, color-mix(in srgb, var(--ef-action) 45%, transparent));
}

.ef-perspective-stage__hatch {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 0.5625rem;
  border-top: 1px solid color-mix(in srgb, var(--ef-line) 85%, transparent);
  --hatch-color: color-mix(in srgb, var(--ef-ink) 8%, transparent);
  z-index: 5;
}

@keyframes ef-stage-beam-a {
  0%, 100% { transform: translate3d(-14px, 0, -160px) skewX(-28deg); opacity: 0.68; }
  50% { transform: translate3d(20px, 0, -160px) skewX(-26deg); opacity: 0.96; }
}

@keyframes ef-stage-beam-b {
  0%, 100% { transform: translate3d(18px, 0, -240px) skewX(-28deg); opacity: 0.5; }
  50% { transform: translate3d(-16px, 0, -240px) skewX(-30deg); opacity: 0.85; }
}

@keyframes ef-stage-floor-sweep {
  0% { top: 4%; opacity: 0; }
  12% { opacity: 0.65; }
  88% { opacity: 0.65; }
  100% { top: 96%; opacity: 0; }
}

@keyframes ef-stage-mote-rise {
  0% { transform: translate3d(0, 14px, var(--ef-mote-z)); opacity: 0; }
  22% { opacity: 0.88; }
  80% { opacity: 0.72; }
  100% { transform: translate3d(16px, -82px, var(--ef-mote-z)); opacity: 0; }
}

@media (max-width: 1120px) {
  .ef-perspective-stage {
    --ef-stage-z-back: -220px;
    --ef-stage-z-front: 80px;
    --ef-stage-wall-depth: 300px;
  }
}

@media (max-width: 860px) {
  .ef-perspective-stage--collapsible {
    .ef-perspective-stage__viewport {
      height: auto;
      perspective: none;
    }

    .ef-perspective-stage__room {
      position: relative;
      transform: none;
      transform-style: flat;
    }

    .ef-perspective-stage__ceiling,
    .ef-perspective-stage__wall-left,
    .ef-perspective-stage__wall-right,
    .ef-perspective-stage__floor,
    .ef-perspective-stage__atmosphere {
      display: none;
    }

    .ef-perspective-stage__backwall {
      position: relative;
      transform: none;
      border-inline-width: 0.375rem;
    }

    .ef-perspective-stage__motto-mobile {
      display: flex;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-perspective-stage__scan,
  .ef-perspective-stage__beam-light,
  .ef-perspective-stage__mote {
    animation: none;
  }
}
</style>
