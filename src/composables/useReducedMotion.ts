/*
 * 系统是否开启了“减少动态效果”。
 *
 * 用法：
 *   const reduced = useReducedMotion()
 *   if (reduced.value) jumpToEnd()
 *
 * CSS 的动画/过渡已经由 theme.css 末尾的全局规则统一处理；这个组合式函数
 * 只给脚本自己一帧一帧计算的动效（滚动数字、自动轮播）用。
 */
import { onBeforeUnmount, readonly, ref } from "vue";

const QUERY = "(prefers-reduced-motion: reduce)";

export function useReducedMotion() {
  const reduced = ref(false);
  let media: MediaQueryList | undefined;
  let onChange: (() => void) | undefined;

  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    media = window.matchMedia(QUERY);
    reduced.value = media.matches;
    onChange = () => (reduced.value = media!.matches);
    media.addEventListener("change", onChange);
  }

  onBeforeUnmount(() => {
    if (media && onChange) media.removeEventListener("change", onChange);
  });

  return readonly(reduced);
}
