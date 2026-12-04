<script lang="ts">
/*
 * EndfieldSplashScreen 的公开类型。
 *
 * 进度由使用方给：value 0–100；不传是不确定进度。
 * 底图和标志都可以换成自己的：backdropSrc / logoSrc，或 #backdrop / #logo 插槽。
 */
export interface EndfieldSplashScreenProps {
  /** 真实进度 0–100；不传则显示不确定进度，也不显示数字。 */
  value?: number;
  /** 置为 false 开始退场：条走满 → 黄色铺满 → 整层淡出，结束后卸载。 */
  open?: boolean;
  /** 铺满视口并锁住页面（默认）；false 时铺满所在的定位容器。 */
  fullscreen?: boolean;
  /** 进度条的可访问名称。 */
  label?: string;
  /** 标志下面的一行标语。 */
  tagline?: string;
  /** 读数下面的状态字。 */
  status?: string;
  /** 自己的标志图片地址；不传则用原创的代码标记。 */
  logoSrc?: string;
  /** 标志的读屏名称。 */
  logoAlt?: string;
  /** 自己的底图地址；不传则用 CSS 画的暗色雾面与网格。 */
  backdropSrc?: string;
}
</script>

<script setup lang="ts">
/*
 * Game 入口的官网开屏页。
 *
 * 用法：
 *   <EndfieldSplashScreen :value="progress" :open="!ready" @reveal="entered = true" />
 *   <EndfieldSplashScreen :value="51" :fullscreen="false" />
 *   <EndfieldSplashScreen :logoSrc="myLogo" backdrop-src="/scene.jpg" />
 *
 * 排法与动画对齐设计规范：近黑底、贴边竖条进度、读数骑在条末端、
 * 标志偏右、微标与标语在下方；退场分三段（充填 0.5s、铺满 0.6s、停一下淡出 1s）。
 * 进度写在根的两个注册变量上，条、读数、模糊都由它们算，天然同拍。
 *
 * 不复制官方 Logo / 底图 / 立绘：默认标志是原创几何遮罩，默认底图是 CSS 渐变与噪点。
 * 官方素材由使用方通过 logoSrc / backdropSrc 自己提供。
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
} from "vue";

const props = withDefaults(
  defineProps<{
    value?: number;
    open?: boolean;
    fullscreen?: boolean;
    label?: string;
    tagline?: string;
    status?: string;
    logoSrc?: string;
    logoAlt?: string;
    backdropSrc?: string;
  }>(),
  {
    open: true,
    fullscreen: true,
    label: "加载中",
    tagline: "OVER THE FRONTIER / INTO THE FRONT",
    status: "Updating...",
    logoAlt: "SIGNAL FRONTIER",
  },
);

const emit = defineEmits<{
  /** 开始淡出、页面露出来的那一刻；页面自己的入场从这里起。 */
  reveal: [];
  /** 淡出结束、已经卸载之后。 */
  exited: [];
}>();

const rootRef = ref<HTMLElement | null>(null);

/* 挂载状态与“页面是否已经露出来”分开：退场动画期间还盖着页面 */
const mounted = ref(props.open);
const revealed = ref(false);
let revealFired = false;
let revealTimer: number | undefined;
let exitTimer: number | undefined;
let stopTransitionWatch: (() => void) | null = null;

const leaving = computed(() => mounted.value && !props.open);
const blocking = computed(() => mounted.value && (props.open || !revealed.value));

const indeterminate = computed(() => props.value === undefined);
const current = computed(() =>
  indeterminate.value ? 0 : Math.min(Math.max(props.value ?? 0, 0), 100),
);
/* 退场先把条走满：就绪就是 100%，铺满前那半秒留给它 */
const shown = computed(() => (props.open ? current.value : 100));
const travelling = computed(() => indeterminate.value && props.open);

const rootStyle = computed<CSSProperties>(() => ({
  "--ef-splash-progress": String(shown.value),
  "--ef-splash-percent": String(Math.round(shown.value)),
}));

/* --- 退场三段 ------------------------------------------------------ */

function clearExitTimers() {
  if (revealTimer !== undefined) window.clearTimeout(revealTimer);
  if (exitTimer !== undefined) window.clearTimeout(exitTimer);
  revealTimer = undefined;
  exitTimer = undefined;
  stopTransitionWatch?.();
  stopTransitionWatch = null;
}

function reveal() {
  if (revealFired) return;
  revealFired = true;
  revealed.value = true;
  emit("reveal");
}

function finish() {
  clearExitTimers();
  mounted.value = false;
  emit("exited");
}

/* 没有过渡可等（减少动态效果、测试环境）时，当场走完两段回调 */
function hasExitTransition() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    return false;
  }
  const node = rootRef.value;
  if (!node) return false;
  const duration = getComputedStyle(node).transitionDuration;
  return duration
    .split(",")
    .some((part) => Number.parseFloat(part) > 0);
}

async function beginExit() {
  /* 等 closing 属性、覆盖层和过渡都挂上 */
  await nextTick();
  /* 退场途中又被打开：这一轮作废 */
  if (props.open || !mounted.value) return;
  if (!hasExitTransition()) {
    reveal();
    finish();
    return;
  }

  const node = rootRef.value;
  const onStart = (event: TransitionEvent) => {
    if (event.target === node && event.propertyName === "opacity") reveal();
  };
  const onEnd = (event: TransitionEvent) => {
    if (event.target === node && event.propertyName === "opacity") finish();
  };
  node?.addEventListener("transitionstart", onStart);
  node?.addEventListener("transitionend", onEnd);
  stopTransitionWatch = () => {
    node?.removeEventListener("transitionstart", onStart);
    node?.removeEventListener("transitionend", onEnd);
  };

  /* 浏览器事件之外再兜一层定时器：后台标签页不保证 transitionend */
  revealTimer = window.setTimeout(reveal, 1400);
  exitTimer = window.setTimeout(finish, 2400);
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      clearExitTimers();
      mounted.value = true;
      revealed.value = false;
      revealFired = false;
      return;
    }
    if (mounted.value) void beginExit();
  },
);

/* --- 整页锁定 ------------------------------------------------------ */

/*
 * 退场开始到淡出之前页面一直盖着：继续锁滚动、收焦点、拦 Tab。
 * 到 revealed 才放开并把焦点还给原来的元素。
 */
watch(
  [() => props.fullscreen, blocking],
  ([fullscreen, isBlocking], _old, onCleanup) => {
    if (!fullscreen || !isBlocking || !mounted.value) return;
    const page = document.documentElement;
    const previousOverflow = page.style.overflow;
    const previousFocus = document.activeElement;
    page.style.overflow = "hidden";
    void nextTick(() => {
      if (blocking.value) rootRef.value?.focus({ preventScroll: true });
    });

    onCleanup(() => {
      page.style.overflow = previousOverflow;
      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        previousFocus !== document.body
      ) {
        previousFocus.focus({ preventScroll: true });
      }
    });
  },
  { immediate: true, flush: "post" },
);

function handleKeydown(event: KeyboardEvent) {
  /* 焦点留在开屏页上，不让 Tab 走到被盖住的内容里 */
  if (props.fullscreen && blocking.value && event.key === "Tab") {
    event.preventDefault();
  }
}

/* 首次挂载时 watch 的 immediate 早于模板 ref；这里补一次同步聚焦 */
onMounted(() => {
  if (props.fullscreen && blocking.value) {
    rootRef.value?.focus({ preventScroll: true });
  }
});

onBeforeUnmount(() => {
  clearExitTimers();
});
</script>

<template>
  <div
    v-if="mounted"
    ref="rootRef"
    class="ef-splash"
    :class="{ 'is-passive': !blocking }"
    :style="rootStyle"
    :data-theme="'dark'"
    :data-state="open ? 'open' : 'closing'"
    :data-fullscreen="fullscreen ? 'true' : 'false'"
    tabindex="-1"
    @keydown="handleKeydown"
  >
    <div class="ef-splash__stage">
      <!-- 底图：CSS 占位或使用方自己的图；随进度从 8px 模糊变清晰 -->
      <div aria-hidden="true" class="ef-splash__backdrop">
        <slot name="backdrop">
          <img
            v-if="backdropSrc"
            :src="backdropSrc"
            alt=""
            class="ef-splash__backdrop-image"
          />
        </slot>
      </div>

      <!-- 标志盒：偏右；竖排居中。标志按宽度放满盒子，上下可探出 -->
      <div class="ef-splash__logo-box">
        <slot name="logo">
          <img
            v-if="logoSrc"
            :src="logoSrc"
            :alt="logoAlt"
            class="ef-splash__logo-image"
          />
          <span
            v-else
            role="img"
            :aria-label="logoAlt"
            class="ef-splash__logo-mark"
          />
        </slot>
      </div>

      <!-- 微标、分隔线、标语 -->
      <div class="ef-splash__deco-col">
        <div aria-hidden="true" class="ef-splash__deco">
          <span class="ef-splash__deco-text">
            <span class="ef-splash__deco-plus" />
            <span class="ef-splash__deco-caption">SIGNAL // FRONTIER</span>
            <span class="ef-splash__deco-dots" />
          </span>
          <span class="ef-splash__deco-mark" />
        </div>

        <span aria-hidden="true" class="ef-splash__divider" />

        <p class="ef-splash__tagline">{{ tagline }}</p>
      </div>

      <!-- 进度：贴边竖条；竖排时变成右下角的横条 -->
      <div
        class="ef-splash__progress"
        role="progressbar"
        :aria-label="label"
        :aria-valuemin="0"
        :aria-valuemax="100"
        :aria-valuenow="travelling ? undefined : shown"
      >
        <span v-if="travelling" class="ef-splash__indeterminate">
          <span class="ef-splash__indeterminate-bar" />
        </span>
        <span v-else class="ef-splash__fill" />

        <!-- 读数骑在条的末端：一条没有高度的基线，数字在上，状态字在下 -->
        <div
          class="ef-splash__readout"
          :class="{ 'is-travelling': travelling }"
          aria-hidden="true"
        >
          <p v-if="!indeterminate" class="ef-splash__percent">
            <span class="ef-splash__percent-tick" />
            <span class="ef-splash__percent-number" />
            <span class="ef-splash__percent-unit">%</span>
          </p>
          <p class="ef-splash__status">
            <span class="ef-splash__status-bracket" />
            {{ status }}
          </p>
        </div>
      </div>
    </div>

    <!-- 铺满：等条走满 0.5s，再用 0.6s 从左往右盖住（先慢后快） -->
    <span
      v-if="leaving"
      aria-hidden="true"
      class="ef-splash__cover"
    />
  </div>
</template>

<style scoped lang="scss">
/*
 * 开屏页的固定暗色：不是全局主题，只在这棵子树里声明。
 * 一个单位 = 这一块宽度的 1/160（竖排 1/67.5），所有位置随容器缩放。
 */
.ef-splash {
  --ef-game-splash-action: var(--ef-action, #fffa00);

  position: relative;
  overflow: hidden;
  background: var(--ef-surface, #141414);
  color: var(--ef-ink, #fafafa);
  outline: none;
  container-type: size;
  transition:
    --ef-splash-progress 500ms var(--ef-ease-exit),
    --ef-splash-percent 500ms var(--ef-ease-exit);
}

/* 整页模式铺满视口；非整页模式铺满所在的定位容器 */
.ef-splash[data-fullscreen="true"] {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-loader, 1000);
}

.ef-splash[data-fullscreen="false"] {
  position: absolute;
  inset: 0;
}

/* 退场：覆盖层还盖着时不能点到背后的页面 */
.ef-splash[data-state="closing"] {
  opacity: 0;
  transition:
    --ef-splash-progress 500ms var(--ef-ease-exit),
    --ef-splash-percent 500ms var(--ef-ease-exit),
    opacity 1s var(--ef-ease-standard) 1.4s;
}

.ef-splash.is-passive {
  pointer-events: none;
}

/* --- 舞台与三个分段入场 -------------------------------------------- */

.ef-splash__stage {
  position: absolute;
  inset: 0;
  --ef-game-splash-unit: 0.625cqw;
  --ef-game-splash-status-size: max(
    var(--ef-game-splash-unit),
    var(--ef-text-xs)
  );
  --ef-game-splash-tagline-size: max(
    calc(var(--ef-game-splash-unit) * 1.5),
    var(--ef-text-xs)
  );
}

.ef-splash__logo-box {
  position: absolute;
  top: min(
    calc(var(--ef-game-splash-unit) * 27.625),
    calc(100% - var(--ef-game-splash-unit) * 44.25)
  );
  left: 64.4531%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(var(--ef-game-splash-unit) * 16.5);
  height: calc(var(--ef-game-splash-unit) * 16.75);
  animation: ef-game-splash-enter 500ms var(--ef-ease-exit) both;
}

.ef-splash__deco-col {
  position: absolute;
  top: min(
    calc(var(--ef-game-splash-unit) * 63.375),
    calc(100% - var(--ef-game-splash-unit) * 8.5)
  );
  right: calc(var(--ef-game-splash-unit) * 2);
  left: 64.4531%;
  animation: ef-game-splash-enter 500ms var(--ef-ease-exit) 100ms both;
}

.ef-splash__progress {
  position: absolute;
  top: 0;
  left: 0;
  width: calc(var(--ef-game-splash-unit) * 1.25);
  height: 100%;
  animation: ef-game-splash-enter 500ms var(--ef-ease-exit) 200ms both;
}

/* --- 底图 ---------------------------------------------------------- */

.ef-splash__backdrop {
  position: absolute;
  inset: 0;
  filter: blur(calc((100 - var(--ef-splash-progress)) * 0.08px));
  background-color: #07090a;
  --ef-game-splash-backdrop-pattern:
    radial-gradient(
      120% 78% at 72% 20%,
      rgb(255 250 0 / 7%),
      transparent 56%
    ),
    linear-gradient(
      168deg,
      transparent 51.6%,
      rgb(255 255 255 / 4%) 51.8%,
      transparent 52.1%
    ),
    linear-gradient(
      192deg,
      transparent 59.5%,
      rgb(255 255 255 / 3%) 59.7%,
      transparent 60%
    ),
    repeating-linear-gradient(
      90deg,
      rgb(255 255 255 / 3.5%) 0 1px,
      transparent 1px 4rem
    ),
    repeating-linear-gradient(
      0deg,
      rgb(255 255 255 / 2.5%) 0 1px,
      transparent 1px 4rem
    ),
    linear-gradient(180deg, #050708 0%, #101517 42%, #050606 100%);
  background-image: var(
    --ef-game-splash-bg,
    var(--ef-game-splash-backdrop-pattern)
  );
  background-position: center;
  background-size: cover;
}

/* 噪点：原创 data: SVG，不引用官方纹理 */
.ef-splash__backdrop::after {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: 0.16;
  mix-blend-mode: overlay;
  content: "";
  pointer-events: none;
}

.ef-splash__backdrop-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* --- 标志 ---------------------------------------------------------- */

/*
 * 默认标志是原创几何遮罩：只有形状，颜色跟着 currentColor 走。
 * 使用方传 logoSrc 或 #logo 时完全替换它。
 */
.ef-splash__logo-mark {
  display: block;
  flex: none;
  width: 100%;
  aspect-ratio: 214 / 233;
  background-color: currentColor;
  mask: var(
      --ef-game-splash-logo,
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 214 233'%3E%3Cpath d='M18 0h62l104 119-33 40L18 0Z'/%3E%3Cpath d='M18 84h54l71 82-32 40L18 84Z'/%3E%3Cpath d='M18 170h42l34 39-24 24L18 170Z'/%3E%3Cpath d='M122 0h74v39h-74z'/%3E%3C/svg%3E")
    )
    center / contain no-repeat;
}

.ef-splash__logo-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

/* --- 微标 ---------------------------------------------------------- */

.ef-splash__deco {
  position: relative;
  display: block;
  width: calc(var(--ef-game-splash-unit) * 8.8125);
  height: calc(var(--ef-game-splash-unit) * 4);
  margin-left: calc(var(--ef-game-splash-unit) * -0.5);
}

/* 微标组的内容：带框加号、微文字、两排方点 */
.ef-splash__deco-text {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  color: #626262;
}

.ef-splash__deco-plus {
  position: relative;
  display: block;
  width: calc(var(--ef-game-splash-unit) * 1.125);
  height: calc(var(--ef-game-splash-unit) * 1.125);
  border: 1px solid currentColor;
}

/* 方框里的加号用两条渐变线画，不额外加 DOM */
.ef-splash__deco-plus::before,
.ef-splash__deco-plus::after {
  position: absolute;
  width: calc(var(--ef-game-splash-unit) * 0.75);
  height: 1px;
  margin: calc(var(--ef-game-splash-unit) * 0.5) 0 0
    calc(var(--ef-game-splash-unit) * 0.125);
  background: currentColor;
  content: "";
}

.ef-splash__deco-plus::after {
  transform: rotate(90deg);
}

.ef-splash__deco-caption {
  color: #666;
  font-family: var(--ef-font-latin);
  font-size: max(calc(var(--ef-game-splash-unit) * 0.75), var(--ef-text-micro));
  font-weight: 500;
  letter-spacing: 0.08em;
  line-height: 1.2;
  text-transform: uppercase;
  white-space: pre-line;
}

/* 两排方点：一格 11 份宽、7 份是点；横着排六个 */
.ef-splash__deco-dots {
  display: block;
  width: calc(var(--ef-game-splash-unit) * 3.875);
  height: calc(var(--ef-game-splash-unit) * 1.125);
  background:
    linear-gradient(90deg, #626262 63.6%, transparent 0) left top / 17.742%
      38.9% repeat-x,
    linear-gradient(90deg, #626262 63.6%, transparent 0) left bottom / 17.742%
      38.9% repeat-x;
}

/* 三角标：三个朝下的小三角拼成一个倒三角，代码画 */
.ef-splash__deco-mark {
  position: absolute;
  top: calc(var(--ef-game-splash-unit) * 1.5);
  left: calc(var(--ef-game-splash-unit) * -2.875);
  width: calc(var(--ef-game-splash-unit) * 1.4375);
  height: calc(var(--ef-game-splash-unit) * 1.3125);
  background: #fffa00;
  clip-path: polygon(
    0 0,
    48.3% 0,
    24.2% 47.6%,
    0 0,
    51.7% 0,
    100% 0,
    75.8% 47.6%,
    51.7% 0,
    25.8% 52.4%,
    74.2% 52.4%,
    50% 100%,
    25.8% 52.4%,
    0 0
  );
}

/* 分隔线：比标语向左探出 21.625 个单位，两头渐隐 */
.ef-splash__divider {
  display: block;
  width: calc(var(--ef-game-splash-unit) * 70);
  height: 2px;
  margin: calc(var(--ef-game-splash-unit) * 1.25) 0
    calc(var(--ef-game-splash-unit) * 1) calc(var(--ef-game-splash-unit) * -21.625);
  background: linear-gradient(
    90deg,
    transparent,
    rgb(255 255 255 / 10%) 50%,
    transparent
  );
}

.ef-splash__tagline {
  margin: 0;
  font-size: var(--ef-game-splash-tagline-size);
  line-height: 1.35;
  overflow-wrap: anywhere;
}

/* --- 进度条 -------------------------------------------------------- */

.ef-splash__fill {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: calc(var(--ef-splash-progress) * 1%);
  background: var(--ef-game-splash-action);
}

.ef-splash__indeterminate {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.ef-splash__indeterminate-bar {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 40%;
  background: var(--ef-game-splash-action);
  animation: ef-game-splash-indeterminate-y 1.4s var(--ef-ease-emphasis) infinite;
}

/* 读数骑在条的末端：零高度基线，数字在上，状态字在下 */
.ef-splash__readout {
  position: absolute;
  top: calc(var(--ef-splash-progress) * 1%);
  left: calc(var(--ef-game-splash-unit) * 3.125);
  height: 0;
  white-space: nowrap;
}

/* 不确定进度没有“末端”，状态字往下让一点，别贴着上沿 */
.ef-splash__readout.is-travelling {
  transform: translateY(calc(var(--ef-game-splash-unit) * 3));
}

.ef-splash__percent {
  position: absolute;
  bottom: calc(var(--ef-game-splash-unit) * 1.625);
  left: 0;
  margin: 0;
  color: var(--ef-game-splash-action);
  line-height: 1;
}

/* 数字上方的短竖块 */
.ef-splash__percent-tick {
  display: block;
  width: calc(var(--ef-game-splash-unit) * 0.5);
  height: calc(var(--ef-game-splash-unit) * 1.875);
  margin-bottom: calc(var(--ef-game-splash-unit) * 0.25);
  border-radius: calc(var(--ef-game-splash-unit) * 0.25);
  background: var(--ef-game-splash-action);
}

/* 数字由计数器画：它跟着 --ef-splash-percent 补间，脚本不用逐帧写 */
.ef-splash__percent-number {
  font-size: calc(var(--ef-game-splash-unit) * 4.375);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ef-splash__percent-number::before {
  counter-reset: ef-game-splash var(--ef-splash-percent);
  content: counter(ef-game-splash);
}

.ef-splash__percent-unit {
  font-size: calc(var(--ef-game-splash-unit) * 3.25);
}

.ef-splash__status {
  position: absolute;
  top: calc(var(--ef-game-splash-unit) * -0.5);
  left: 0;
  margin: 0;
  color: #666;
  font-size: var(--ef-game-splash-status-size);
  line-height: 1.25;
}

/* 状态字上方的双竖线记号 */
.ef-splash__status-bracket {
  display: block;
  width: calc(var(--ef-game-splash-unit) * 1.25);
  height: calc(var(--ef-game-splash-unit) * 0.5);
  border-right: calc(var(--ef-game-splash-unit) * 0.5) solid currentColor;
  border-left: calc(var(--ef-game-splash-unit) * 0.5) solid currentColor;
}

/* --- 铺满 ---------------------------------------------------------- */

.ef-splash__cover {
  position: absolute;
  inset: 0;
  background: var(--ef-game-splash-action);
  transform-origin: left;
  animation: ef-game-splash-fill 600ms cubic-bezier(1, 0, 0.7, 1) 500ms both;
}

/* --- 竖排 ---------------------------------------------------------- */

@container (orientation: portrait) {
  .ef-splash__stage {
    --ef-game-splash-unit: 1.4815cqw;
  }

  .ef-splash__backdrop {
    background-image: var(
      --ef-game-splash-bg-portrait,
      var(--ef-game-splash-bg, var(--ef-game-splash-backdrop-pattern))
    );
  }

  .ef-splash__logo-box {
    top: min(calc(var(--ef-game-splash-unit) * 50), 41.667%);
    left: 50%;
    width: calc(var(--ef-game-splash-unit) * 19.3125);
    height: calc(var(--ef-game-splash-unit) * 20.9375);
    transform: translate(-50%, -50%);
  }

  .ef-splash__deco-col {
    top: auto;
    right: calc(var(--ef-game-splash-unit) * 4.625);
    bottom: calc(var(--ef-game-splash-unit) * 5.75);
    left: calc(var(--ef-game-splash-unit) * 4.625);
  }

  /* 竖排不画三角标；微文字也让位给底部的进度条 */
  .ef-splash__deco-mark,
  .ef-splash__deco-caption {
    display: none;
  }

  .ef-splash__progress {
    top: auto;
    bottom: calc(
      var(--ef-game-splash-unit) * 14.475 +
        var(--ef-game-splash-status-size) * 1.25 +
        var(--ef-game-splash-tagline-size) * 1.35
    );
    width: 82.4074%;
    height: calc(var(--ef-game-splash-unit) * 2.5);
  }

  .ef-splash__fill {
    width: calc(var(--ef-splash-progress) * 1%);
    height: 100%;
  }

  .ef-splash__indeterminate-bar {
    top: 0;
    bottom: 0;
    left: 0;
    width: 40%;
    height: auto;
    animation-name: ef-game-splash-indeterminate-x;
  }

  .ef-splash__readout {
    top: auto;
    bottom: calc(var(--ef-game-splash-unit) * -1.75);
    left: calc(var(--ef-splash-progress) * 1%);
    margin-left: calc(var(--ef-game-splash-unit) * 0.75);
  }

  .ef-splash__readout.is-travelling {
    transform: none;
  }
}

/* --- 动效与降级 ---------------------------------------------------- */

@keyframes ef-game-splash-enter {
  from {
    opacity: 0;
    translate: 0 8px;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}

@keyframes ef-game-splash-indeterminate-y {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(150%);
  }
}

@keyframes ef-game-splash-indeterminate-x {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(150%);
  }
}

@keyframes ef-game-splash-fill {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  /* 不确定进度停在可见位置；铺满层不播动画 */
  .ef-splash__indeterminate-bar {
    animation: none;
    transform: translateY(75%);
  }

  .ef-splash__cover {
    display: none;
  }
}

@container (orientation: portrait) {
  @media (prefers-reduced-motion: reduce) {
    .ef-splash__indeterminate-bar {
      transform: translateX(75%);
    }
  }
}

/* 高对比模式：底图、噪点、微标撤掉；进度条用系统色 */
@media (forced-colors: active) {
  .ef-splash {
    background: Canvas;
    color: CanvasText;
  }

  .ef-splash__backdrop {
    display: none;
  }

  .ef-splash__logo-mark {
    background-color: CanvasText;
    forced-color-adjust: none;
  }

  .ef-splash__progress {
    outline: 1px solid CanvasText;
    outline-offset: -1px;
  }

  .ef-splash__fill,
  .ef-splash__indeterminate-bar,
  .ef-splash__cover {
    background: Highlight;
  }

  .ef-splash__percent,
  .ef-splash__status {
    color: CanvasText;
  }

  .ef-splash__deco,
  .ef-splash__divider {
    display: none;
  }
}
</style>
