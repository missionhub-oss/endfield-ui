/*
 * 圆角分段选择的选中片弹簧。
 *
 * RoundedToggle / RoundedSwitch 共用：选中片是一个绝对定位的圆角块，
 * 目标位置由 transform 给出。切换时不是 CSS 过渡，而是一段刚度 300、
 * 阻尼 30、质量 1 的位移响应——设计规范用 Web Animations API 采样 65 帧，
 * 这里照搬同一套公式，所以“弹一下再停”的手感一致。
 *
 * 调用：
 *   const highlight = useSpringHighlight(computed(() => `translateX(${index * 100}%)`))
 *   <span ref="highlight" :style="{ transform: target }" />
 *
 * 首次挂载不弹；减少动态效果时直接落到目标；容器尺寸变化时取消动画。
 */
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";

const DURATION = 650;
const SAMPLES = 65;

/** stiffness 300、damping 30、mass 1 的位移响应。 */
export function roundedSpringProgress(milliseconds: number) {
  const time = Math.max(0, milliseconds) / 1000;
  const frequency = Math.sqrt(75);
  return (
    1 -
    Math.exp(-15 * time) *
      (Math.cos(frequency * time) + (15 / frequency) * Math.sin(frequency * time))
  );
}

const offsets = Array.from({ length: SAMPLES + 1 }, (_, index) => ({
  offset: index / SAMPLES,
  time: (index / SAMPLES) * DURATION,
}));

function springPosition(time: number, start: number, end: number, velocity: number) {
  const seconds = time / 1000;
  const frequency = Math.sqrt(75);
  return (
    start +
    (end - start) * roundedSpringProgress(time) +
    (velocity * Math.exp(-15 * seconds) * Math.sin(frequency * seconds)) / frequency
  );
}

function springVelocity(time: number, start: number, end: number, velocity: number) {
  const seconds = time / 1000;
  const frequency = Math.sqrt(75);
  return (
    Math.exp(-15 * seconds) *
    (velocity * Math.cos(frequency * seconds) +
      ((300 * (end - start) - 15 * velocity) / frequency) *
        Math.sin(frequency * seconds))
  );
}

/* 只读 translateX：矩阵第 5 项，matrix3d 是第 13 项。 */
function translation(transform: string) {
  if (!transform || transform === "none") return 0;
  const matrix = transform.match(/^matrix\((.+)\)$/)?.[1]?.split(",");
  if (matrix) return Number.parseFloat(matrix[4] ?? "0");
  const matrix3d = transform.match(/^matrix3d\((.+)\)$/)?.[1]?.split(",");
  if (matrix3d) return Number.parseFloat(matrix3d[12] ?? "0");
  return 0;
}

export function useSpringHighlight(target: Ref<string | null>) {
  const element = ref<HTMLElement>();
  let previous: string | null = null;
  let animation: Animation | null = null;
  const movement = { start: 0, end: 0, velocity: 0 };
  let media: MediaQueryList | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let reduceMotion = () => {};

  function cancel() {
    animation?.cancel();
    animation = null;
  }

  watch(
    target,
    (next) => {
      const node = element.value;
      if (!node) {
        previous = next;
        return;
      }
      const before = previous;
      previous = next;
      if (!next) {
        cancel();
        return;
      }

      /* 有动画在跑时从当前帧接上；否则先把旧 transform 写回去量一次起点 */
      const from = animation
        ? getComputedStyle(node).transform
        : (() => {
            node.style.transform = before ?? next;
            return getComputedStyle(node).transform;
          })();
      const active = animation;
      const velocity =
        active?.playState === "running" && typeof active.currentTime === "number"
          ? springVelocity(
              active.currentTime,
              movement.start,
              movement.end,
              movement.velocity,
            )
          : 0;

      cancel();
      node.style.transform = next;
      if (!before || media?.matches || typeof node.animate !== "function") return;

      const start = translation(from);
      const end = translation(getComputedStyle(node).transform);
      if (Math.abs(end - start) < 0.01 && Math.abs(velocity) < 0.01) return;

      movement.start = start;
      movement.end = end;
      movement.velocity = velocity;
      const running = node.animate(
        offsets.map(({ offset, time }) => ({
          offset,
          transform: `translateX(${
            offset === 1 ? end : springPosition(time, start, end, velocity)
          }px)`,
        })),
        { duration: DURATION, easing: "linear" },
      );
      animation = running;
      running.onfinish = () => {
        if (animation === running) animation = null;
      };
    },
    { flush: "post" },
  );

  onMounted(() => {
    previous = target.value;
    media = window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
    reduceMotion = () => {
      if (media?.matches) cancel();
    };
    media?.addEventListener("change", reduceMotion);
    if (typeof ResizeObserver !== "undefined" && element.value) {
      resizeObserver = new ResizeObserver(cancel);
      resizeObserver.observe(element.value);
    }
  });

  onBeforeUnmount(() => {
    media?.removeEventListener("change", reduceMotion);
    resizeObserver?.disconnect();
    cancel();
  });

  return element;
}
