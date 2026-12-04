<script lang="ts">
/*
 * 回到顶部的公开类型。
 */
export type BackToTopSize = "sm" | "md";

export type BackToTopProps = {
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
</script>

<script setup lang="ts">
/*
 * 回到顶部：滚过一段才出现的悬浮钮，点了回到最上面，焦点也跟着回去。
 *
 * 用法：
 *   <BackToTop />
 *   <BackToTop :target="scroller" :threshold="120" size="sm" class="absolute right-3 bottom-3" />
 *
 * 默认看整个页面、自己 fixed 在视口右下角；放进某个滚动容器时传 target，
 * 并用 class 把位置改成相对那个容器的。
 */
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { ArrowRight } from "../../icons/ArrowRight";

const props = withDefaults(defineProps<BackToTopProps>(), {
  ariaLabel: "回到顶部",
  threshold: 400,
  size: "md",
  type: "button",
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();

const visible = ref(false);
let bound: HTMLElement | Window | null = null;

/* 页面滚了看 window，容器滚了看容器；target 晚到时由 watch 重新绑 */
function measure() {
  const offset =
    props.target !== null && props.target !== undefined
      ? props.target.scrollTop
      : (window.scrollY ?? document.documentElement.scrollTop);
  visible.value = offset > props.threshold;
}

function unbind() {
  if (!bound) return;
  bound.removeEventListener("scroll", measure);
  bound = null;
}

function bind() {
  unbind();
  bound = props.target ?? window;
  bound.addEventListener("scroll", measure, { passive: true });
  measure();
}

onMounted(bind);
watch(() => props.target, bind);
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
  emit("click", event);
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
  background: var(--ef-surface-inverse);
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
  background: var(--ef-action);
  color: var(--ef-on-action);
}

.ef-back-to-top:active {
  background: var(--ef-action-pressed);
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

@media (forced-colors: active) {
  .ef-back-to-top {
    border: 1px solid ButtonText;
  }
}
</style>
