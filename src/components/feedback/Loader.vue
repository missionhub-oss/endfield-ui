<script setup lang="ts">
/*
 * 加载页：近黑底、大号等宽百分比、一行标语、黄色进度条。只用于整页的首次加载。
 * 不伪造进度；内容就绪后立刻把 open 置为 false，不要为了播完动画而等待。
 *
 * 用法：
 *   <Loader :value="64" tagline="正在同步档案" />
 *   <Loader tagline="正在连接终端" />                 不传 value 就是不确定进度
 *   <Loader fullscreen={false} :value="40" />         铺满所在的定位容器，不锁页面
 *
 * 与 SplashScreen 的分工：Loader 是“内容还没到”时盖住页面的一层，会滑出、卸载；
 * SplashScreen 是品牌启动画面，属于另一组组件，这里不做。
 */
import { computed, nextTick, onBeforeUnmount, ref, watch, watchEffect } from "vue";

const props = withDefaults(
  defineProps<{
    /** 真实进度，0 – 100。不知道就不传：显示不确定进度，不显示数字。 */
    value?: number;
    /** 进度下方的一行标语。 */
    tagline?: string;
    /** 置为 false 时遮罩向上滑出，结束后卸载。默认 true。 */
    open?: boolean;
    /** 铺满视口并锁住页面（默认）；关掉则铺满所在的定位容器。 */
    fullscreen?: boolean;
    /** 进度条的可访问名称。 */
    label?: string;
  }>(),
  { open: true, fullscreen: true, label: "加载中" },
);

const emit = defineEmits<{
  /** 滑出结束、已经卸载之后。 */
  exited: [];
}>();

const mounted = ref(props.open);
const root = ref<HTMLElement | null>(null);
let cancelWait: (() => void) | undefined;

const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity; // 循环动画等不到头，不等

/** 等元素上正在跑的、有尽头的过渡与动画走完；没有就当场调。 */
function afterMotion(node: Element | null, done: () => void): () => void {
  let live = true;
  const finish = () => {
    if (live) done();
  };
  const running =
    typeof node?.getAnimations === "function" ? node.getAnimations().filter(ends) : [];
  if (running.length === 0) {
    finish();
  } else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(finish);
  }
  return () => {
    live = false;
  };
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      // 回头：撤掉等待，滑出去的过渡自己折回来
      cancelWait?.();
      cancelWait = undefined;
      mounted.value = true;
      return;
    }
    if (!mounted.value) return;

    await nextTick();
    const node = root.value;
    if (!node) {
      mounted.value = false;
      emit("exited");
      return;
    }
    cancelWait = afterMotion(node, () => {
      cancelWait = undefined;
      mounted.value = false;
      emit("exited");
    });
  },
  { immediate: true },
);

/* 整页模式：加载期间锁住页面滚动，把焦点收进来；开始退出时就放开 */
watchEffect((onCleanup) => {
  if (!props.fullscreen || !props.open) return;
  const page = document.documentElement;
  const previousOverflow = page.style.overflow;
  const previousFocus = document.activeElement;
  page.style.overflow = "hidden";
  void nextTick(() => {
    if (props.open) root.value?.focus({ preventScroll: true });
  });
  onCleanup(() => {
    page.style.overflow = previousOverflow;
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }
  });
});

const indeterminate = computed(() => props.value === undefined);
const current = computed(() =>
  indeterminate.value ? 0 : Math.min(Math.max(props.value as number, 0), 100),
);

function onKeyDown(event: KeyboardEvent) {
  // 整页加载时焦点留在加载页上，不让 Tab 走到被盖住的内容里
  if (props.fullscreen && props.open && event.key === "Tab") event.preventDefault();
}

onBeforeUnmount(() => {
  cancelWait?.();
});
</script>

<template>
  <div
    v-if="mounted"
    ref="root"
    tabindex="-1"
    :data-state="open ? 'open' : 'closing'"
    :class="[
      'ef-loader',
      { 'is-fullscreen': fullscreen, 'is-closing': !open },
    ]"
    @keydown="onKeyDown"
  >
    <div class="ef-loader__body">
      <!-- 数字与 % 两种字号；确切的值由下面的进度条交给读屏 -->
      <p v-if="!indeterminate" aria-hidden="true" class="ef-loader__number">
        <span class="ef-loader__value">{{ Math.round(current) }}</span>
        <span class="ef-loader__percent">%</span>
      </p>

      <p class="ef-loader__tagline">
        <slot name="tagline"><template v-if="tagline">{{ tagline }}</template></slot>
      </p>

      <div
        role="progressbar"
        :aria-label="label"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="indeterminate ? undefined : current"
        class="ef-loader__bar"
      >
        <span
          v-if="indeterminate"
          class="ef-loader__fill ef-loader__fill--indeterminate"
        />
        <span
          v-else
          class="ef-loader__fill"
          :style="{ transform: `scaleX(${current / 100})` }"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 有意不随主题变：加载页是固定的近黑底 */
.ef-loader {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: var(--ef-neutral-950);
  color: var(--ef-neutral-0);
  outline: none;
  transition: translate var(--ef-duration-slower) var(--ef-ease-emphasis);
}

.ef-loader.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: var(--ef-z-loader);
}

.ef-loader:not(.is-fullscreen) {
  position: absolute;
  inset: 0;
}

/* 退出：整块向上滑出去，结束才卸载 */
.ef-loader.is-closing {
  pointer-events: none;
  translate: 0 -100%;
}

.ef-loader__body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
}

.ef-loader__number {
  font-family: var(--ef-font-tech);
  font-weight: 500;
  line-height: 1;
  @include tabular;
}

.ef-loader__value { font-size: var(--ef-text-4xl); }
.ef-loader__percent {
  font-size: var(--ef-text-2xl);
  font-weight: 400;
}

/* 行高跟字阶走：参考 text-base 是 1.6，宽容器 text-xl 是 1.1 */
.ef-loader__tagline {
  font-size: var(--ef-text-base);
  line-height: 1.6;
}
.ef-loader__tagline:empty { display: none; }

/* 轨道与 Progress 同一种画法：高对比下一圈线，填充用系统的“选中”色 */
.ef-loader__bar {
  position: relative;
  height: 0.375rem;
  overflow: hidden;
  border-radius: var(--ef-radius-sm);
  background: var(--ef-neutral-800);
}

.ef-loader__fill {
  position: absolute;
  /* 宽度铺满轨道，确定进度靠 scaleX 收到当前值；只定左边会缩成 0 宽 */
  inset: 0;
  background: var(--ef-action);
  transform-origin: left;
  transition: transform var(--ef-duration-base) var(--ef-ease-standard);
}

.ef-loader__fill--indeterminate {
  /* 去掉右边的 0，宽度才由 40% 决定，和参考的 left-0 w-2/5 一致 */
  right: auto;
  width: 40%;
  animation: ef-indeterminate 1.2s linear infinite alternate;
}

/* 容器宽到能放下时，数字、标语和留白一起涨一档 */
@container (min-width: 28rem) {
  .ef-loader__body { padding: 2.5rem; }
  .ef-loader__value { font-size: var(--ef-text-5xl); }
  .ef-loader__percent { font-size: var(--ef-text-4xl); }
  .ef-loader__tagline {
    font-size: var(--ef-text-xl);
    line-height: 1.1;
  }
}

/* 减少动态效果：不确定进度停在正中，不会被看成“进度 40%” */
@media (prefers-reduced-motion: reduce) {
  .ef-loader__fill--indeterminate {
    animation: none;
    translate: 75% 0;
  }
}

@media (forced-colors: active) {
  .ef-loader__bar {
    background: none;
    outline: 1px solid CanvasText;
    outline-offset: -1px;
  }

  .ef-loader__fill { background: Highlight; }
}
</style>
