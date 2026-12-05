<script lang="ts">
/* 方向键落点的纯函数单独导出，方便测试与复用。 */
import type { HTMLAttributes } from "vue";

export type SlotPosition = { top: number; left: number };

/*
 * 原生 div 属性面：公开类型里要有 id、role、aria-*、data-* 和其余事件监听器。
 * 下面三个处理函数已由组件接管，先从原生面摘掉再合并，避免同名类型冲突。
 * 这些属性只进类型，不注册成 props，继续作为 attrs 落到根节点（同参考的展开写法）。
 */
type ItemGridNativeProps = Omit<
  HTMLAttributes,
  "onKeydown" | "onKeyDown" | "onFocus" | "children"
> & {
  /** 原生 data-* 属性。 */
  [key: `data-${string}`]: unknown;
};

/*
 * defineProps 的完整形状：自有字段写在接口体里，编译器据此生成运行时 props；
 * 原生面被忽略标记跳过，不注册成 prop，继续走 $attrs。
 * $props 因此带上原生属性，src/types/props.ts 的 ItemGridProps 别名自动变宽。
 * 注意：这段说明不能出现忽略标记的字面文本——编译器会把紧邻的接口整份跳过，
 * 运行时连自有字段都变成 undefined。只保留 extends 前那一处行内标记。
 */
interface ItemGridProps extends /* @vue-ignore */ ItemGridNativeProps {
  /** 外部自己的键盘处理；先于网格逻辑调用。模板里写 keydown 监听会归一到这里。 */
  onKeydown?: (event: KeyboardEvent) => void;
  /**
   * 参考 React 写法的别名：`onKeyDown`。Vue 模板不会归一成这个拼写，
   * 只有 TSX / h() 直接传 onKeyDown 时才用得上；和 onKeydown 同时存在时各调一次。
   */
  onKeyDown?: (event: KeyboardEvent) => void;
  /** 外部自己的聚焦处理；网格内部任何格子聚焦时都会调用。 */
  onFocus?: (event: FocusEvent) => void;
}

/** 同一行的格子顶边应该一样高，留 2px 给小数像素。 */
const ROW_TOLERANCE = 2;

/**
 * 按下一个键之后该到哪一格。`positions` 是各格子的位置（文档顺序），返回目标下标；
 * 不该动的时候（已经在边上、不认识的键）返回 `current`。
 *
 * - ← → 在同一行里移动，到头不折行；
 * - ↑ ↓ 到上下一行里水平位置最近的那一格；
 * - Home / End 到行首行尾，带 Ctrl 是第一格和最后一格。
 */
export function nextSlotIndex(
  positions: readonly SlotPosition[],
  current: number,
  key: string,
  ctrl = false,
): number {
  const here = positions[current];
  if (!here) return current;

  // 按顶边把格子分成行；行内按左边排，左边一样时按文档顺序
  const order = positions
    .map((_, index) => index)
    .sort(
      (a, b) =>
        positions[a]!.top - positions[b]!.top ||
        positions[a]!.left - positions[b]!.left ||
        a - b,
    );
  const rows: number[][] = [];
  for (const index of order) {
    const row = rows.at(-1);
    if (
      row &&
      positions[index]!.top - positions[row[0]!]!.top <= ROW_TOLERANCE
    ) {
      row.push(index);
    } else {
      rows.push([index]);
    }
  }
  for (const row of rows) {
    row.sort((a, b) => positions[a]!.left - positions[b]!.left || a - b);
  }

  const rowIndex = rows.findIndex((row) => row.includes(current));
  const row = rows[rowIndex]!;
  const column = row.indexOf(current);

  const nearestIn = (target: number[] | undefined) => {
    if (!target) return current;
    let best = target[0]!;
    for (const index of target) {
      if (
        Math.abs(positions[index]!.left - here.left) <
        Math.abs(positions[best]!.left - here.left)
      ) {
        best = index;
      }
    }
    return best;
  };

  switch (key) {
    case "ArrowRight":
      return row[column + 1] ?? current;
    case "ArrowLeft":
      return row[column - 1] ?? current;
    case "ArrowDown":
      return nearestIn(rows[rowIndex + 1]);
    case "ArrowUp":
      return nearestIn(rows[rowIndex - 1]);
    case "Home":
      return ctrl ? rows[0]![0]! : row[0]!;
    case "End":
      return ctrl ? rows.at(-1)!.at(-1)! : row.at(-1)!;
    default:
      return current;
  }
}
</script>

<script setup lang="ts">
/*
 * 物品格的矩阵：一组 ItemSlot 排成自动填充的网格。
 *
 * 用法：
 *   <ItemGrid aria-label="物资">
 *     <ItemSlot v-for="item in items" :key="item.id" … @click="…" />
 *   </ItemGrid>
 *
 * 整个矩阵只占一个 Tab 停靠点，进去之后用方向键在格子之间走；
 * Home / End 到行首行尾，Ctrl+Home / Ctrl+End 到第一格和最后一格。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<ItemGridProps>();

const CONTROL = "[data-slot-control]";
/** 禁用的按钮聚焦不了；禁用的链接只是标了 aria-disabled。 */
const ENABLED = `${CONTROL}:not(:disabled):not([aria-disabled="true"])`;
const SELECTED = '[aria-pressed="true"], [aria-current]';
const KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
]);

const gridRef = ref<HTMLElement | null>(null);

/* 漫游 tabindex：只有一格能被 Tab 停到。优先上次聚焦的，其次选中的，再次第一格 */
function syncTabstops() {
  const grid = gridRef.value;
  if (!grid) return;
  const enabled = [...grid.querySelectorAll<HTMLElement>(ENABLED)];
  const stop =
    enabled.find((control) => control === document.activeElement) ??
    enabled.find((control) => control.getAttribute("tabindex") === "0") ??
    enabled.find((control) => control.matches(SELECTED)) ??
    enabled[0];
  for (const control of grid.querySelectorAll<HTMLElement>(CONTROL)) {
    const next = control === stop ? "0" : "-1";
    if (control.getAttribute("tabindex") !== next) {
      control.setAttribute("tabindex", next);
    }
  }
}

let observer: MutationObserver | undefined;

onMounted(() => {
  syncTabstops();
  if (typeof MutationObserver === "undefined") return;
  // 格子增减、禁用状态变化后重定一次；只盯这些，自己改 tabindex 不会再触发
  observer = new MutationObserver(syncTabstops);
  observer.observe(gridRef.value!, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["disabled", "aria-disabled"],
  });
});

onBeforeUnmount(() => observer?.disconnect());

function handleFocus(event: FocusEvent) {
  callExternal(props.onFocus, event);
  const target = event.target;
  const root = event.currentTarget;
  if (!(target instanceof HTMLElement) || !(root instanceof HTMLElement)) return;
  if (!target.matches(CONTROL)) return;
  // 焦点到了哪一格（方向键走过去的，或者点的），停靠点就跟到哪一格
  for (const control of root.querySelectorAll<HTMLElement>(CONTROL)) {
    control.setAttribute("tabindex", control === target ? "0" : "-1");
  }
}

/*
 * 原生入口里 onkeydown / onfocus 这类属性传进来的是字符串而不是函数；
 * 直接调用会抛错，把整个矩阵的键盘导航一起打断，所以只调用真正的函数。
 */
function callExternal<T extends Event>(
  handler: ((event: T) => void) | undefined,
  event: T,
) {
  if (typeof handler === "function") handler(event);
}

function handleKeyDown(event: KeyboardEvent) {
  // 两个拼写都调：模板归一成 onKeydown，TSX / h() 照参考写 onKeyDown
  callExternal(props.onKeydown, event);
  callExternal(props.onKeyDown, event);
  if (event.defaultPrevented || !KEYS.has(event.key)) return;
  if (event.altKey || event.metaKey || event.shiftKey) return;
  const ctrl = event.ctrlKey;
  // Ctrl 只和 Home / End 配
  if (ctrl && event.key !== "Home" && event.key !== "End") return;

  const root = event.currentTarget;
  if (!(root instanceof HTMLElement)) return;
  const controls = [...root.querySelectorAll<HTMLElement>(ENABLED)];
  const current = controls.indexOf(document.activeElement as HTMLElement);
  if (current === -1) return;

  // 网格是自动填充的，一行几格随宽度变：按格子此刻的实际位置算
  const positions = controls.map((control) => {
    const rect = control.getBoundingClientRect();
    return { top: rect.top, left: rect.left };
  });
  const next = nextSlotIndex(positions, current, event.key, ctrl);

  // 走到边上不动的时候也拦下来，免得页面跟着滚
  event.preventDefault();
  if (next !== current) controls[next]?.focus();
}

/* Vue 的 ref 拿到的是组件实例；把根节点也挂出来，量尺寸、滚动、聚焦时不用再绕 $el。 */
defineExpose({ el: gridRef });
</script>

<template>
  <div
    ref="gridRef"
    class="ef-item-grid"
    role="group"
    @focusin="handleFocus"
    @keydown="handleKeyDown"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
/* 默认列数、间距和留白都压在零特异性里：按参考的习惯用 class 改网格时，
   使用方自己的类总能盖过来，不用提高选择器权重。 */
:where(.ef-item-grid) {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr));
  gap: 0.5rem;
  /* 四周留 4px 给选中格的角括号 */
  padding: 0.25rem;
}

/*
 * 原生入口的宿主 <ef-item-grid> 默认是 inline；参考里网格根是块级 div。
 * 块级化之后，宿主自己的 width / margin / border 才按块级盒算，不再多出行盒。
 * 根因在 src/web.ts 的统一宿主策略，这里先守住本组件（与 Panel / List / Kbd 同样做法）；
 * 元素选择器 + :where 的特异性为 0，使用方自己的 class 仍然盖得住。
 */
:global(:where(ef-item-grid)) {
  display: block;
}
</style>
