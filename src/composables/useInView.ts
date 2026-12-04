/*
 * 元素第一次进入视口后返回 true，之后不再变回 false；用于只播一次的入场。
 *
 * 用法：
 *   const { target, inView } = useInView({ rootMargin: "0px" });
 *   <div ref="target" :class="{ 'is-playing': inView }">…</div>
 *
 * 浏览器没有 IntersectionObserver 时直接给 true，失败方向是“看见”，不是空白。
 */
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";

export type UseInViewOptions = {
  /** 为 true 时不观察，始终返回 false。 */
  disabled?: boolean;
  rootMargin?: string;
  threshold?: number;
};

export function useInView(options: UseInViewOptions = {}) {
  const { disabled = false, rootMargin = "0px", threshold = 0 } = options;
  const target = ref<Element | null>(null);
  const inView = ref(false);
  let observer: IntersectionObserver | undefined;

  function stop() {
    observer?.disconnect();
    observer = undefined;
  }

  function watchTarget() {
    stop();
    if (disabled || inView.value) return;

    const node = target.value;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      inView.value = true;
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          inView.value = true;
          stop();
        }
      },
      { rootMargin, threshold },
    );
    observer.observe(node);
  }

  onMounted(watchTarget);
  watch(target, watchTarget);
  watch(
    () => disabled,
    (next) => {
      if (next) stop();
      else watchTarget();
    },
  );
  onBeforeUnmount(stop);

  return { target: target as Ref<Element | null>, inView };
}
