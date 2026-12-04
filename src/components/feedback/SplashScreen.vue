<script lang="ts">
/*
 * 开屏页：照官网首次载入的那一页排的。
 * 近黑底，一根贴边的黄色进度条，读数跟着条的末端走；画面偏右是标志，
 * 下面一组微标、一条分隔线和一行标语。就绪后黄色铺满整屏，再整层淡出。
 *
 * 用法：
 *   <SplashScreen :value="progress" :open="!ready" @reveal="enter" @exited="done">
 *     <template #logo><img src="/own-mark.svg" alt="第七勘探队" /></template>
 *     <template #backdrop><img src="/scene.jpg" alt="" /></template>
 *   </SplashScreen>
 *
 *   <SplashScreen value="24" :fullscreen="false" tagline="FRONTIER ARCHIVE" />
 *
 * 标志和底图是插槽，库里不带任何图。横竖看它所在的那一块自己的宽高比；
 * 尺寸跟着那一块的宽度等比缩放，插槽里的东西可以用 --ef-splash-unit 跟着缩。
 * 只要一块盖住整页的等待、不要这些排场，用 Loader。
 */
export interface SplashScreenProps {
  /** 真实进度，0 – 100。不知道就不传：显示不确定进度，不显示数字。 */
  value?: number;
  /** 标志下面的标语；#tagline 插槽优先。 */
  tagline?: string;
  /** 标语上方那组微标里的微文字。纯氛围，对读屏隐藏；#caption 插槽优先。 */
  caption?: string;
  /** 代码画的那组微标；传 false 整组不要，#decor 插槽可以整组替换。 */
  decor?: boolean;
  /** 读数下面的状态字。默认 LOADING；#status 插槽优先。 */
  status?: string;
  /** 置为 false 开始退场：走满、铺满、淡出，结束后卸载。默认 true。 */
  open?: boolean;
  /** 铺满视口并锁住页面（默认）；关掉则铺满所在的定位容器。 */
  fullscreen?: boolean;
  /** 进度条的可访问名称。 */
  label?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";

const props = withDefaults(defineProps<SplashScreenProps>(), {
  decor: true,
  status: "LOADING",
  open: true,
  fullscreen: true,
  label: "加载中",
});

const emit = defineEmits<{
  /** 开始淡出、页面露出来的那一刻：页面自己的入场从这里起。 */
  reveal: [];
  /** 淡出结束、已经卸载之后。 */
  exited: [];
}>();

const rootRef = ref<HTMLDivElement | null>(null);
const mounted = ref(props.open);
const leaving = ref(false);
const revealed = ref(false);

let revealTimer: number | undefined;
let finishTimer: number | undefined;

/* 测试环境和系统开了“减少动态效果”时都等不到过渡：直接走终态 */
function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function clearExitTimers() {
  if (revealTimer !== undefined) window.clearTimeout(revealTimer);
  if (finishTimer !== undefined) window.clearTimeout(finishTimer);
  revealTimer = undefined;
  finishTimer = undefined;
}

function reveal() {
  if (!leaving.value || revealed.value) return;
  revealed.value = true;
  emit("reveal");
}

function finishExit() {
  clearExitTimers();
  if (!mounted.value) return;
  reveal(); // 没有过渡可等的环境里，卸载之前补上
  mounted.value = false;
  leaving.value = false;
  emit("exited");
}

/* 打开：挂回来、回到打开的样子；关闭：先走三段退场，再卸载 */
watch(
  () => props.open,
  (open) => {
    if (open) {
      clearExitTimers();
      mounted.value = true;
      leaving.value = false;
      revealed.value = false;
      return;
    }

    if (!mounted.value) return;

    leaving.value = true;
    revealed.value = false;

    if (prefersReducedMotion()) {
      reveal();
      finishExit();
      return;
    }

    // transitionstart / transitionend 等不到时的兜底：1.5s 放开页面，2.6s 卸载
    revealTimer = window.setTimeout(reveal, 1500);
    finishTimer = window.setTimeout(finishExit, 2600);
  },
  { immediate: true },
);

/* 淡出排在铺满之后：等的是整层 opacity 过渡真的开始，不是退场的开头 */
function onTransitionStart(event: TransitionEvent) {
  if (!leaving.value) return;
  if (event.target !== rootRef.value || event.propertyName !== "opacity") return;
  reveal();
}

function onTransitionEnd(event: TransitionEvent) {
  if (!leaving.value) return;
  if (event.target !== rootRef.value || event.propertyName !== "opacity") return;
  finishExit();
}

/* 页面到开始淡出才放开：黄色铺满的那一段页面还完全被盖着 */
const blocking = computed(() => mounted.value && (props.open || !revealed.value));

interface PageLock {
  overflow: string;
  focus: HTMLElement | null;
}

let pageLock: PageLock | null = null;

function lockPage() {
  if (pageLock || typeof document === "undefined") return;

  const page = document.documentElement;
  const active = document.activeElement;
  pageLock = {
    overflow: page.style.overflow,
    focus: active instanceof HTMLElement ? active : null,
  };
  page.style.overflow = "hidden";
  nextTick(() => rootRef.value?.focus({ preventScroll: true }));
}

function unlockPage() {
  if (!pageLock || typeof document === "undefined") return;

  document.documentElement.style.overflow = pageLock.overflow;
  const previous = pageLock.focus;
  pageLock = null;
  if (previous?.isConnected) previous.focus({ preventScroll: true });
}

watch(
  [() => props.fullscreen, blocking],
  ([fullscreen, isBlocking]) => {
    if (fullscreen && isBlocking) lockPage();
    else unlockPage();
  },
  { immediate: true, flush: "post" },
);

/* 整页模式：焦点留在开屏页上，不让 Tab 走到被盖住的内容里 */
function onKeydown(event: KeyboardEvent) {
  if (props.fullscreen && blocking.value && event.key === "Tab") {
    event.preventDefault();
  }
}

onBeforeUnmount(() => {
  clearExitTimers();
  unlockPage();
});

const indeterminate = computed(() => props.value === undefined);
const current = computed(() => {
  const value = props.value ?? 0;
  return Math.min(Math.max(value, 0), 100);
});

// 退场先把条走满：就绪就是百分之百，铺满前的那半秒留给它
const shown = computed(() => (props.open ? current.value : 100));
const travelling = computed(() => indeterminate.value && props.open);
const ariaValueNow = computed(() =>
  travelling.value ? undefined : shown.value,
);

/* 读数的两个变量一起走：位置用小数，数字用四舍五入后的整数 */
const rootStyle = computed<Record<string, string | number>>(() => ({
  "--ef-splash-progress": shown.value,
  "--ef-splash-percent": Math.round(shown.value),
}));

const rootClass = computed(() => [
  "ef-splash",
  props.fullscreen ? "ef-splash--fullscreen" : "ef-splash--contained",
  {
    "is-leaving": leaving.value,
    "is-revealed": revealed.value,
  },
]);

/* 两排方点画成一张图：一个个排成元素的话，小尺寸下间隔会忽宽忽窄 */
const dotCells = [0, 11].flatMap((y) =>
  [0, 11, 22, 33, 44, 55].map((x) => ({ x, y })),
);
</script>

<template>
  <div
    v-if="mounted"
    ref="rootRef"
    :class="rootClass"
    :style="rootStyle"
    tabindex="-1"
    data-theme="dark"
    :data-state="open ? 'open' : 'closing'"
    @keydown="onKeydown"
    @transitionstart="onTransitionStart"
    @transitionend="onTransitionEnd"
  >
    <!-- 一个单位是官网的 1rem：横排是宽度的 1/160，竖排是 1/67.5 -->
    <div class="ef-splash__stage">
      <div
        v-if="$slots.backdrop"
        class="ef-splash__backdrop ef-splash__enter ef-splash__enter--backdrop"
        aria-hidden="true"
      >
        <slot name="backdrop" />
      </div>

      <!-- 纵向位置和官网一样按宽度定，放不下时往上收 -->
      <div
        v-if="$slots.logo"
        class="ef-splash__logo ef-splash__enter ef-splash__enter--logo"
      >
        <slot name="logo" />
      </div>

      <div class="ef-splash__cluster ef-splash__enter ef-splash__enter--cluster">
        <!-- 三角标：三个朝下的小三角拼成一个倒三角 -->
        <svg
          v-if="decor && !$slots.decor"
          class="ef-splash__mark"
          viewBox="0 0 24 21"
          aria-hidden="true"
        >
          <path d="M0 0h11.6L5.8 10zM12.4 0H24l-5.8 10zM6.2 11h11.6L12 21z" />
        </svg>

        <!-- 代码画的微标：带框的加号、微文字、两排方点；#decor 可以整组替换 -->
        <div v-if="decor" class="ef-splash__decor" aria-hidden="true">
          <slot name="decor">
            <div class="ef-splash__default-decor">
              <svg
                class="ef-splash__plus"
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
              >
                <path d="M.5.5h11v11H.5zM6 3v6M3 6h6" />
              </svg>
              <p
                v-if="$slots.caption || caption !== undefined"
                class="ef-splash__caption"
              >
                <slot name="caption">{{ caption }}</slot>
              </p>
              <svg
                class="ef-splash__dots"
                viewBox="0 0 62 18"
                fill="currentColor"
              >
                <rect
                  v-for="(cell, index) in dotCells"
                  :key="index"
                  :x="cell.x"
                  :y="cell.y"
                  width="7"
                  height="7"
                />
              </svg>
            </div>
          </slot>
        </div>

        <span class="ef-splash__divider" aria-hidden="true" />

        <p
          v-if="$slots.tagline || tagline !== undefined"
          class="ef-splash__tagline"
        >
          <slot name="tagline">{{ tagline }}</slot>
        </p>
      </div>

      <div
        class="ef-splash__bar ef-splash__enter ef-splash__enter--bar"
        role="progressbar"
        :aria-label="label"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="ariaValueNow"
      >
        <span v-if="travelling" class="ef-splash__track">
          <span class="ef-splash__indeterminate" />
        </span>
        <span v-else class="ef-splash__fill" />

        <!-- 读数骑在条的末端上：一条没有高度的基线，数字在线上面，状态字在线下面 -->
        <div
          class="ef-splash__readout"
          :class="{ 'ef-splash__readout--travelling': travelling }"
          aria-hidden="true"
        >
          <!-- 数字是计数器画的：跟着整数变量补间，脚本不用一帧一帧去写 -->
          <p v-if="!indeterminate" class="ef-splash__percent">
            <span class="ef-splash__percent-stem" />
            <span class="ef-splash__percent-number" />
            <span class="ef-splash__percent-sign">%</span>
          </p>
          <p class="ef-splash__status">
            <span class="ef-splash__status-mark" />
            <slot name="status">{{ status }}</slot>
          </p>
        </div>
      </div>
    </div>

    <!-- 铺满：等条走满（0.5s）再从左往右盖过去，0.6s，先慢后快 -->
    <span v-if="leaving" class="ef-splash__cover" aria-hidden="true" />
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 根：一块局部的暗色主题，不跟页面主题走 ------------------------ */

.ef-splash {
  overflow: hidden;
  color: var(--ef-ink);
  background: var(--ef-surface);
  outline: none;
  container-type: size;
  transition:
    --ef-splash-progress
      calc(var(--ef-duration-fast) + var(--ef-duration-base))
      var(--ef-ease-exit),
    --ef-splash-percent
      calc(var(--ef-duration-fast) + var(--ef-duration-base))
      var(--ef-ease-exit);
}

.ef-splash--fullscreen {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-loader);
}

.ef-splash--contained {
  position: absolute;
  inset: 0;
}

/* 退场：条走满 0.5s、铺满 0.6s、停一下，到第 1.4s 整层淡出 1s */
.ef-splash.is-leaving {
  opacity: 0;
  transition:
    --ef-splash-progress
      calc(var(--ef-duration-fast) + var(--ef-duration-base))
      var(--ef-ease-exit),
    --ef-splash-percent
      calc(var(--ef-duration-fast) + var(--ef-duration-base))
      var(--ef-ease-exit),
    opacity calc(var(--ef-duration-slower) + var(--ef-duration-slow))
      var(--ef-ease-standard)
      calc(var(--ef-duration-slower) * 2 + var(--ef-duration-fast));
}

/* 开始淡出才算放开：铺满的那一段页面还完全被盖着 */
.ef-splash.is-revealed { pointer-events: none; }

/* --- 缩放单位 ------------------------------------------------------ */

.ef-splash__stage {
  position: absolute;
  inset: 0;
  --_status: max(var(--ef-splash-unit), var(--ef-text-xs));
  --_tagline: max(calc(var(--ef-splash-unit) * 1.5), var(--ef-text-xs));
  --ef-splash-unit: 0.625cqw;
}

@container (orientation: portrait) {
  .ef-splash__stage { --ef-splash-unit: 1.4815cqw; }
}

/* --- 底图：随进度从模糊（8px）变清晰 -------------------------------- */

.ef-splash__backdrop {
  pointer-events: none;
  position: absolute;
  inset: 0;
  filter: blur(calc((100 - var(--ef-splash-progress)) * 0.08px));
}

.ef-splash__backdrop > :deep(*) {
  width: 100%;
  height: 100%;
}

.ef-splash__backdrop > :deep(img) { object-fit: cover; }

/* 氛围层：不挡点击、不可选中；高对比与打印时整层去掉 */
.ef-splash__backdrop,
.ef-splash__mark,
.ef-splash__decor,
.ef-splash__divider {
  pointer-events: none;
  user-select: none;

  @media (forced-colors: active) {
    display: none;
  }

  @media print {
    display: none;
  }
}

/* --- 标志 ---------------------------------------------------------- */

.ef-splash__logo {
  position: absolute;
  top: min(
    calc(var(--ef-splash-unit) * 27.625),
    calc(100% - var(--ef-splash-unit) * 44.25)
  );
  left: 64.4531%;
  display: flex;
  width: calc(var(--ef-splash-unit) * 16.5);
  height: calc(var(--ef-splash-unit) * 16.75);
  align-items: center;
  justify-content: center;
}

.ef-splash__logo > :deep(img),
.ef-splash__logo > :deep(svg) {
  width: 100%;
  height: 100%;
}

.ef-splash__logo > :deep(img) { object-fit: contain; }

@container (orientation: portrait) {
  .ef-splash__logo {
    top: min(calc(var(--ef-splash-unit) * 50), 41.667%);
    left: 50%;
    width: calc(var(--ef-splash-unit) * 19.3125);
    height: calc(var(--ef-splash-unit) * 20.9375);
    transform: translate(-50%, -50%);
  }
}

/* --- 微标组与标语 -------------------------------------------------- */

.ef-splash__cluster {
  position: absolute;
  top: min(
    calc(var(--ef-splash-unit) * 63.375),
    calc(100% - var(--ef-splash-unit) * 8.5)
  );
  right: calc(var(--ef-splash-unit) * 2);
  left: 64.4531%;
}

@container (orientation: portrait) {
  .ef-splash__cluster {
    top: auto;
    right: calc(var(--ef-splash-unit) * 4.625);
    bottom: calc(var(--ef-splash-unit) * 5.75);
    left: calc(var(--ef-splash-unit) * 4.625);
  }
}

/* 三角标在微标组左侧，竖排时放不下 */
.ef-splash__mark {
  position: absolute;
  top: calc(var(--ef-splash-unit) * -2.5);
  left: calc(var(--ef-splash-unit) * -3.375);
  width: calc(var(--ef-splash-unit) * 1.4375);
  height: calc(var(--ef-splash-unit) * 1.3125);
  fill: var(--ef-action);
}

@container (orientation: portrait) {
  .ef-splash__mark { display: none; }
}

/* 微标组挂在分隔线上方，底边对齐 */
.ef-splash__decor {
  pointer-events: none;
  position: absolute;
  bottom: 100%;
  left: 0;
}

.ef-splash__default-decor {
  display: flex;
  min-height: calc(var(--ef-splash-unit) * 4);
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(var(--ef-splash-unit) * 0.5);
  color: var(--ef-neutral-600);
}

.ef-splash__plus {
  width: calc(var(--ef-splash-unit) * 1.125);
  height: calc(var(--ef-splash-unit) * 1.125);
}

.ef-splash__caption {
  font-family: var(--ef-font-latin);
  font-size: max(calc(var(--ef-splash-unit) * 0.75), var(--ef-text-micro));
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.05em;
  color: var(--ef-ink-tertiary);
  text-transform: uppercase;
  white-space: pre-line;
}

@container (orientation: portrait) {
  .ef-splash__caption { display: none; }
}

.ef-splash__dots {
  width: calc(var(--ef-splash-unit) * 3.875);
  height: calc(var(--ef-splash-unit) * 1.125);
}

/* 两头渐隐的分隔线：横向探出去一截，和标语的左边对齐 */
.ef-splash__divider {
  display: block;
  width: calc(var(--ef-splash-unit) * 70);
  height: 2px;
  margin-top: calc(var(--ef-splash-unit) * 1.25);
  margin-bottom: calc(var(--ef-splash-unit) * 1);
  margin-left: calc(var(--ef-splash-unit) * -21.625);
  background: linear-gradient(
    to right,
    transparent,
    color-mix(in srgb, var(--ef-neutral-0) 10%, transparent),
    transparent
  );
}

.ef-splash__tagline {
  font-size: var(--_tagline);
  line-height: 1.35;
  overflow-wrap: anywhere;
}

/* --- 进度条：横排贴左缘从上往下长，竖排靠下从左往右长 ------------ */

.ef-splash__bar {
  position: absolute;
  top: 0;
  left: 0;
  width: calc(var(--ef-splash-unit) * 1.25);
  height: 100%;
}

@container (orientation: portrait) {
  .ef-splash__bar {
    top: auto;
    bottom: calc(
      var(--ef-splash-unit) * 17.75 +
        (var(--_status) - var(--ef-splash-unit)) * 1.25 +
        (var(--_tagline) - var(--ef-splash-unit) * 1.5) * 1.35
    );
    width: 82.4074%;
    height: calc(var(--ef-splash-unit) * 2.5);
  }
}

@media (forced-colors: active) {
  .ef-splash__bar {
    outline: 1px solid CanvasText;
    outline-offset: -1px;
  }
}

/* 不确定进度：一块固定长度的色块匀速往返；减少动态效果时停在正中 */
.ef-splash__track {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.ef-splash__indeterminate {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 40%;
  background: var(--ef-action);
  animation: ef-indeterminate-y 1.2s linear infinite alternate;
}

@container (orientation: portrait) {
  .ef-splash__indeterminate {
    top: 0;
    right: auto;
    bottom: 0;
    left: 0;
    width: 40%;
    height: auto;
    animation-name: ef-indeterminate;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-splash__indeterminate {
    animation: none;
    translate: 0 75%;
  }
}

@container (orientation: portrait) {
  @media (prefers-reduced-motion: reduce) {
    .ef-splash__indeterminate {
      translate: 75% 0;
    }
  }
}

.ef-splash__fill {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: calc(var(--ef-splash-progress) * 1%);
  background: var(--ef-action);
}

@container (orientation: portrait) {
  .ef-splash__fill {
    width: calc(var(--ef-splash-progress) * 1%);
    height: 100%;
  }
}

@media (forced-colors: active) {
  .ef-splash__indeterminate,
  .ef-splash__fill,
  .ef-splash__cover { background: Highlight; }
}

/* --- 读数：数字在线上面，状态字在线下面 ---------------------------- */

.ef-splash__readout {
  position: absolute;
  top: calc(var(--ef-splash-progress) * 1%);
  left: calc(var(--ef-splash-unit) * 3.125);
  height: 0;
  white-space: nowrap;
}

@container (orientation: portrait) {
  .ef-splash__readout {
    top: auto;
    bottom: calc(var(--ef-splash-unit) * -1.75);
    left: calc(var(--ef-splash-progress) * 1%);
    margin-left: calc(var(--ef-splash-unit) * 0.75);
  }
}

/* 没有数字的时候条的末端不在哪：状态字往下让一点，别贴着上沿 */
.ef-splash__readout--travelling {
  translate: 0 calc(var(--ef-splash-unit) * 3);
}

@container (orientation: portrait) {
  .ef-splash__readout--travelling { translate: none; }
}

.ef-splash__percent {
  position: absolute;
  bottom: calc(var(--ef-splash-unit) * 1.625);
  left: 0;
  line-height: 1;
  color: var(--ef-action);
}

.ef-splash__percent-stem {
  display: block;
  width: calc(var(--ef-splash-unit) * 0.5);
  height: calc(var(--ef-splash-unit) * 1.875);
  margin-bottom: calc(var(--ef-splash-unit) * 0.25);
  border-radius: calc(var(--ef-splash-unit) * 0.25);
  background: var(--ef-action);
}

.ef-splash__percent-number {
  font-size: calc(var(--ef-splash-unit) * 4.375);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
  counter-reset: ef-splash var(--ef-splash-percent);

  &::before { content: counter(ef-splash); }
}

.ef-splash__percent-sign {
  font-size: calc(var(--ef-splash-unit) * 3.25);
}

.ef-splash__status {
  position: absolute;
  top: calc(var(--ef-splash-unit) * -0.5);
  left: 0;
  font-size: var(--_status);
  line-height: 1.25;
  color: var(--ef-ink-tertiary);
}

.ef-splash__status-mark {
  display: block;
  width: calc(var(--ef-splash-unit) * 1.25);
  height: calc(var(--ef-splash-unit) * 0.5);
  border-right: calc(var(--ef-splash-unit) * 0.5) solid currentColor;
  border-left: calc(var(--ef-splash-unit) * 0.5) solid currentColor;
}

/* --- 铺满：从左边铺到右边，先慢后快 -------------------------------- */

.ef-splash__cover {
  position: absolute;
  inset: 0;
  background: var(--ef-action);
  transform-origin: left;
  animation: ef-fill var(--ef-duration-slower) cubic-bezier(1, 0, 0.7, 1)
    calc(var(--ef-duration-fast) + var(--ef-duration-base)) both;
}

/* --- 分段入场：底图、标志、微标组、进度条依次出现 ------------------ */

.ef-splash__enter {
  animation: ef-splash-enter
    calc(var(--ef-duration-fast) + var(--ef-duration-base))
    var(--ef-ease-exit) both;
}

/* 底图和进度条只淡入，不做位移 */
.ef-splash__enter--backdrop,
.ef-splash__enter--bar {
  animation-name: ef-splash-fade;
}

.ef-splash__enter--backdrop { animation-duration: var(--ef-duration-slower); }
.ef-splash__enter--logo { animation-delay: 60ms; }
.ef-splash__enter--cluster { animation-delay: 140ms; }
.ef-splash__enter--bar { animation-delay: 220ms; }

@keyframes ef-splash-enter {
  from {
    opacity: 0;
    translate: 0 var(--ef-motion-shift-lg);
  }
}

@keyframes ef-splash-fade {
  from { opacity: 0; }
}

/* 减少动态效果：直接终态，不做位移动画 */
@media (prefers-reduced-motion: reduce) {
  .ef-splash__enter {
    animation: none;
    opacity: 1;
    translate: none;
  }

  .ef-splash__cover { display: none; }

  .ef-splash.is-leaving {
    opacity: 0;
    transition: none;
  }
}
</style>
