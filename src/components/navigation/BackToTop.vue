<script lang="ts">
import type { ButtonHTMLAttributes } from "vue";

/** 48px（默认）或 40px 见方。 */
export type BackToTopSize = "sm" | "md";

/* 组件自己的 props；运行时只声明这些，其余原生属性继续走 attrs。 */
type BackToTopOwnProps = {
  /** 默认"回到顶部"。模板里写 aria-label。 */
  ariaLabel?: string;
  /** 看哪个滚动容器、回到谁的顶部。不传就是整个页面。 */
  target?: HTMLElement | null;
  /** 滚过多少像素才出现，默认 400。 */
  threshold?: number;
  /** 48px（默认）或 40px 见方。 */
  size?: BackToTopSize;
  type?: "button" | "submit" | "reset";
};

/*
 * 公开类型：连同原生 <button> 的属性一起接受，form / name / value / disabled 都有补全。
 * type 是自己的枚举，从原生属性里去掉，避免两个同名类型打架。
 */
export type BackToTopProps = BackToTopOwnProps &
  Omit<ButtonHTMLAttributes, "type">;
</script>

<script setup lang="ts">
/*
 * 回到顶部：滚过一段才出现的悬浮钮，点了回到最上面，焦点也跟着回去。
 *
 * 用法：
 *   <BackToTop />
 *   <BackToTop :target="scroller" :threshold="120" size="sm" class="in-corner" />
 *
 * 默认看整个页面、自己 fixed 在视口右下角；放进某个滚动容器时传 target，
 * 并用一个自己的 class 改成相对那个容器的 absolute（right/bottom: 0.75rem）。
 * 祖先有 transform、filter 或容器查询时 fixed 不再相对视口：把按钮放到那一栏的最后，
 * 用一个自己的 class 改成 position: sticky; bottom: 1rem; align-self: flex-end。
 */
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { ArrowRight } from "../../icons/ArrowRight";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

const props = withDefaults(defineProps<BackToTopOwnProps>(), {
  ariaLabel: "回到顶部",
  threshold: 400,
  size: "md",
  type: "button",
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();
const isCustomElement = useIsCustomElement();

const visible = ref(false);
let bound: HTMLElement | Window | null = null;
let observer: ResizeObserver | null = null;

/* 页面滚了看 window，容器滚了看容器；target 晚到时由 watch 重新绑 */
function measure() {
  const offset =
    props.target !== null && props.target !== undefined
      ? props.target.scrollTop
      : (window.scrollY ?? document.documentElement.scrollTop);
  visible.value = offset > props.threshold;
}

function unbind() {
  if (bound) {
    bound.removeEventListener("scroll", measure);
    bound = null;
  }
  window.removeEventListener("resize", measure);
  observer?.disconnect();
  observer = null;
}

function bind() {
  unbind();
  bound = props.target ?? window;
  bound.addEventListener("scroll", measure, { passive: true });
  /* 视口尺寸变了，浏览器可能钳制 scrollTop 而不派发 scroll */
  window.addEventListener("resize", measure);
  /* 内容晚到（图片、字体）时容器高度变了，同样可能钳制 scrollTop */
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(measure);
    observer.observe(props.target ?? document.body);
  }
  measure();
}

onMounted(bind);
watch(() => props.target, bind);
/* 阈值运行时变了要立刻重算，不用等下一次滚动 */
watch(() => props.threshold, measure);
onBeforeUnmount(unbind);

/**
 * 把焦点交给一个本来不能聚焦的元素：下一次 Tab 从它里面的头上开始。
 * 它不是控件，所以不画焦点环；焦点一走就把临时加的东西收回来。
 */
function handFocusTo(node: HTMLElement) {
  if (node.hasAttribute("tabindex")) {
    node.focus({ preventScroll: true });
    return;
  }
  const outline = node.style.outline;
  node.setAttribute("tabindex", "-1");
  node.style.outline = "none";
  node.focus({ preventScroll: true });
  node.addEventListener(
    "blur",
    () => {
      node.removeAttribute("tabindex");
      node.style.outline = outline;
    },
    { once: true },
  );
}

function handleClick(event: MouseEvent) {
  /* 自定义元素下原生冒泡已足够，再 emit 会导致宿主收到两次 */
  if (!isCustomElement) emit("click", event);
  if (event.defaultPrevented) return;

  const element = props.target ?? null;
  /* 脚本里显式要的平滑滚动不归 CSS 那条全局规则管，要自己看"减少动态效果" */
  const reduce =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const options: ScrollToOptions = {
    top: 0,
    behavior: reduce ? "instant" : "smooth",
  };

  if (element) element.scrollTo(options);
  else window.scrollTo(options);

  /* 滚到顶之后这个钮会消失：焦点留在它身上就丢了，下一次 Tab 会从页尾开始 */
  handFocusTo(element ?? document.body);
}
</script>

<template>
  <button
    :class="['ef-back-to-top', `ef-back-to-top--${size}`]"
    :type="type"
    :aria-label="ariaLabel"
    :data-visible="visible ? '' : undefined"
    :data-size="size"
    @click="handleClick"
  >
    <ArrowRight class="ef-back-to-top__arrow" />
  </button>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 位置写在 :where 里（零特异性）：使用方要用 class 把它改成 absolute / sticky 时，
 * 自己的类总能盖过来，不用提高选择器权重。
 */
:where(.ef-back-to-top) {
  position: fixed;
  right: calc(1rem + env(safe-area-inset-right));
  bottom: calc(1rem + env(safe-area-inset-bottom));
  z-index: var(--ef-z-float);
}

.ef-back-to-top {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  /* 直角方块：各浏览器 UA 对 button 的圆角不一样，显式压成 0 */
  border-radius: 0;
  background-color: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  box-shadow: var(--ef-shadow-md);
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    visibility var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /* 没出现时 visibility 是 hidden：Tab 到不了，读屏也读不到 */
  visibility: hidden;
  opacity: 0;
}

.ef-back-to-top[data-visible] {
  visibility: visible;
  opacity: 1;
}

.ef-back-to-top:hover {
  background-color: var(--ef-action);
  color: var(--ef-on-action);
}

.ef-back-to-top:active {
  background-color: var(--ef-action-pressed);
  color: var(--ef-on-action);
}

.ef-back-to-top--sm {
  width: 2.5rem;
  height: 2.5rem;
}

.ef-back-to-top--md {
  width: 3rem;
  height: 3rem;
}

.ef-back-to-top--sm .ef-back-to-top__arrow {
  width: 1.25rem;
  height: 1.25rem;
}

.ef-back-to-top--md .ef-back-to-top__arrow {
  width: 1.5rem;
  height: 1.5rem;
}

/* 直箭头转 90°，没有加新图标 */
.ef-back-to-top__arrow {
  rotate: -90deg;
}
</style>
