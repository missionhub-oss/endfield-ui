<script lang="ts">
/*
 * 轻提示容器。包在应用最外层，里面的任何地方用 useToast() 弹出。
 *
 * 用法：
 *   <ToastProvider>
 *     <App />
 *   </ToastProvider>
 *
 *   const toast = useToast();
 *   toast("已保存");
 *   toast({ message: "已销毁 3 件物资", action: { label: "撤销", onClick: undo } });
 *   toast.dismiss();
 *
 * 公开类型与 useToast 从本文件一并导出，宿主入口的自动索引能直接拿到。
 */
import type { ToastPlacement } from "./useToast";

export type {
  ToastAction,
  ToastApi,
  ToastInput,
  ToastOptions,
  ToastPlacement,
  ToastTone,
} from "./useToast";
export { useToast } from "./useToast";

export interface ToastProviderProps {
  /** 出现在哪：视口底部居中（默认），或者视口正中（官网的做法）。 */
  placement?: ToastPlacement;
  /** 默认停留多久，毫秒。规范是 2 – 4 秒。 */
  duration?: number;
  /** 提示区域的可访问名称（按 F6 可以把焦点移进来）。 */
  label?: string;
  /** 关闭图标的可访问名称。 */
  closeLabel?: string;
  /** 同时最多显示几条；默认 1，和设计规范一样，新的替换旧的。 */
  max?: number;
}
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref, type Component } from "vue";
import { Close } from "../../icons/Close";
import { StatusDanger } from "../../icons/StatusDanger";
import { StatusInfo } from "../../icons/StatusInfo";
import { StatusSuccess } from "../../icons/StatusSuccess";
import { StatusWarning } from "../../icons/StatusWarning";
import {
  TOAST_INJECTION_KEY,
  type ToastAction,
  type ToastApi,
  type ToastInput,
  type ToastOptions,
  type ToastTone,
} from "./useToast";

const props = withDefaults(defineProps<ToastProviderProps>(), {
  placement: "bottom",
  duration: 3000,
  label: "通知",
  closeLabel: "关闭",
  max: 1,
});

/* 带操作的提示默认停留 8 秒：要留出读完再去点的工夫 */
const ACTION_DURATION = 8000;

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
  /** 已经算过默认值的停留时间；0 表示不自动消失。 */
  duration: number;
  /** 有操作或 duration: 0 时出现关闭图标。 */
  dismissible: boolean;
}

/* 和提示条一样，四种色调用四种不同外形的图标 */
const TONE_ICONS: Record<Exclude<ToastTone, "neutral">, Component> = {
  info: StatusInfo,
  success: StatusSuccess,
  warning: StatusWarning,
  danger: StatusDanger,
};

const items = ref<ToastItem[]>([]);
let counter = 0;

/* 计时器不放进响应式状态：暂停/恢复时只是清掉再排一个，不该触发重渲染 */
const timers = new Map<string, number>();
const remaining = new Map<string, number>();
const startedAt = new Map<string, number>();
const hovered = new Set<string>();
const focused = new Set<string>();

function iconFor(tone: ToastTone): Component | null {
  return tone === "neutral" ? null : TONE_ICONS[tone];
}

/* 警告与失败打断读屏当前在读的内容，其余的排队 */
function isUrgent(tone: ToastTone) {
  return tone === "warning" || tone === "danger";
}

function roleFor(tone: ToastTone): "alertdialog" | "dialog" {
  return isUrgent(tone) ? "alertdialog" : "dialog";
}

function clearTimer(id: string) {
  const timer = timers.get(id);
  if (timer !== undefined) window.clearTimeout(timer);
  timers.delete(id);
  remaining.delete(id);
  startedAt.delete(id);
  hovered.delete(id);
  focused.delete(id);
}

function startTimer(id: string, duration: number) {
  if (duration <= 0) return;

  window.clearTimeout(timers.get(id));
  remaining.set(id, duration);
  startedAt.set(id, Date.now());
  timers.set(
    id,
    window.setTimeout(() => {
      timers.delete(id);
      dismiss(id);
    }, duration),
  );
}

function pauseTimer(id: string) {
  const timer = timers.get(id);
  if (timer === undefined) return; // 本来就不计时（duration: 0）

  window.clearTimeout(timer);
  timers.delete(id);

  const elapsed = Date.now() - (startedAt.get(id) ?? Date.now());
  const left = (remaining.get(id) ?? 0) - elapsed;
  remaining.set(id, Math.max(0, left));
  startedAt.delete(id);
}

function resumeTimer(id: string) {
  if (timers.has(id) || hovered.has(id) || focused.has(id)) return;
  const left = remaining.get(id);
  if (left !== undefined && left > 0) startTimer(id, left);
}

/* 指针停在上面、或者焦点在里面的时候不计时 */
function onEnter(id: string) {
  hovered.add(id);
  pauseTimer(id);
}

function onLeave(id: string) {
  hovered.delete(id);
  resumeTimer(id);
}

function onFocusIn(id: string) {
  focused.add(id);
  pauseTimer(id);
}

function onFocusOut(event: FocusEvent, id: string) {
  const next = event.relatedTarget as Node | null;
  const current = event.currentTarget as HTMLElement | null;
  if (next && current?.contains(next)) return; // 在操作和关闭之间移动，不算离开

  focused.delete(id);
  resumeTimer(id);
}

function removeToast(id: string) {
  clearTimer(id);
  items.value = items.value.filter((item) => item.id !== id);
}

function addToast(input: ToastInput): string {
  const options: ToastOptions = typeof input === "string" ? { message: input } : input;
  const id = `ef-toast-${++counter}`;

  const item: ToastItem = {
    id,
    message: options.message,
    tone: options.tone ?? "neutral",
    action: options.action,
    // 显式 duration 优先；带操作且没写时用 8 秒；否则用 Provider 的默认值
    duration: options.duration ?? (options.action ? ACTION_DURATION : props.duration),
    // 和设计规范一致：只有传入的操作或显式的 duration: 0 才给关闭图标
    dismissible: options.action !== undefined || options.duration === 0,
  };

  // 同时只留 max 条：新的替换最旧的那条，让两条在原位交替
  const limit = Math.max(1, Math.floor(props.max));
  while (items.value.length >= limit) {
    const oldest = items.value[0];
    if (!oldest) break;
    removeToast(oldest.id);
  }

  items.value = [...items.value, item];
  if (item.duration > 0) startTimer(item.id, item.duration);
  return id;
}

function dismiss(id?: string) {
  if (id === undefined) {
    // 不传 id 就关掉当前（最新）的一条
    const current = items.value[items.value.length - 1];
    if (current) removeToast(current.id);
    return;
  }
  removeToast(id);
}

function runAction(item: ToastItem) {
  item.action?.onClick();
  dismiss(item.id); // 操作执行完，这条随即关掉
}

/* 设计规范的写法是直接调用 toast(...)；额外挂上 toast / dismiss 方便解构 */
const api = Object.assign(
  (input: ToastInput) => addToast(input),
  {
    toast: (input: ToastInput) => addToast(input),
    dismiss,
  },
) as ToastApi;

provide(TOAST_INJECTION_KEY, api);

/* F6 把焦点送到提示区域：Teleport 到 body 末尾后，正常 Tab 很难走到 */
const region = ref<HTMLElement | null>(null);

function onWindowKeydown(event: KeyboardEvent) {
  if (event.key !== "F6" || items.value.length === 0) return;
  event.preventDefault();

  /*
   * 焦点落在最新一条提示本身，而不是零高度的视口：视口只有 0 高，
   * 焦点环画不出来；落在提示上，读屏先读整句，再按 Tab 到操作或关闭。
   */
  const nodes = region.value?.querySelectorAll<HTMLElement>(".ef-toast");
  nodes?.item(nodes.length - 1)?.focus();
}

onMounted(() => window.addEventListener("keydown", onWindowKeydown));

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onWindowKeydown);
  for (const id of [...timers.keys()]) clearTimer(id);
});
</script>

<template>
  <slot />

  <Teleport to="body">
    <div
      ref="region"
      :class="['ef-toast__viewport', `ef-toast__viewport--${placement}`]"
      role="region"
      :aria-label="label"
      aria-keyshortcuts="F6"
      tabindex="-1"
      aria-live="polite"
      aria-relevant="additions"
    >
      <!-- 新旧两条在同一个位置交替：旧的原地淡出，新的升上来 -->
      <TransitionGroup name="ef-toast">
        <div
          v-for="item in items"
          :key="item.id"
          class="ef-toast"
          :class="`ef-toast--${item.tone}`"
          :data-type="item.tone"
          data-theme="dark"
          :role="roleFor(item.tone)"
          :aria-live="isUrgent(item.tone) ? 'assertive' : undefined"
          :aria-labelledby="`${item.id}-message`"
          tabindex="-1"
          @mouseenter="onEnter(item.id)"
          @mouseleave="onLeave(item.id)"
          @focusin="onFocusIn(item.id)"
          @focusout="onFocusOut($event, item.id)"
        >
          <div
            class="ef-toast__content"
            :class="{ 'ef-toast__content--dismissible': item.dismissible }"
          >
            <component
              :is="iconFor(item.tone)"
              v-if="item.tone !== 'neutral'"
              :size="16"
              :class="['ef-toast__icon', `ef-toast__icon--${item.tone}`]"
            />
            <p :id="`${item.id}-message`" class="ef-toast__message">{{ item.message }}</p>

            <!-- 一个操作，比如“撤销”；点了执行并关掉这一条 -->
            <button
              v-if="item.action"
              type="button"
              class="ef-toast__action"
              @click="runAction(item)"
            >
              {{ item.action.label }}
            </button>

            <!-- 有操作或 duration: 0 时才给关闭图标 -->
            <button
              v-if="item.dismissible"
              type="button"
              class="ef-toast__close"
              :aria-label="closeLabel"
              @click="dismiss(item.id)"
            >
              <Close :size="16" />
            </button>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 视口：固定的一条，本身不挡点击 -------------------------------- */

.ef-toast__viewport:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.ef-toast__viewport {
  pointer-events: none;
  position: fixed;
  right: 1rem;
  left: 1rem;
  z-index: var(--ef-z-toast);
  height: 0;
  font-size: var(--ef-text-base);
  line-height: 1.4;
}

.ef-toast__viewport--bottom { bottom: 1.5rem; }
.ef-toast__viewport--center { top: 50%; }

/* --- 提示条：黑底白字，不随主题变 -------------------------------- */

.ef-toast {
  pointer-events: auto;
  position: absolute;
  left: 50%;
  width: max-content;
  max-width: 100%;
  color: var(--ef-white);
  background: color-mix(in srgb, var(--ef-black) 80%, transparent);
  box-shadow: var(--ef-shadow-sm);
  transform: translateX(-50%);
  @include focus-ring-inset;

  /* 高对比模式下阴影不画、底色换成页面色：靠一圈系统字色的线才有边界 */
  @media (forced-colors: active) {
    border: 1px solid CanvasText;
  }
}

.ef-toast__viewport--bottom .ef-toast { bottom: 0; }

.ef-toast__viewport--center .ef-toast {
  top: 0;
  transform: translate(-50%, -50%);
}

/* --- 内容 ---------------------------------------------------------- */

.ef-toast__content {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-block: 0.625rem;
  padding-right: 1.25rem;
  padding-left: 1.25rem;
}

.ef-toast__content--dismissible { padding-right: 0.5rem; }

.ef-toast__icon { flex-shrink: 0; }
.ef-toast__icon--info { color: var(--ef-info); }
.ef-toast__icon--success { color: var(--ef-success); }
.ef-toast__icon--warning { color: var(--ef-warning); }
.ef-toast__icon--danger { color: var(--ef-danger); }

.ef-toast__message {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* 操作：一条下划线，颜色取深色主题里的强调字色 */
.ef-toast__action {
  flex-shrink: 0;
  border-bottom: 1px solid currentColor;
  color: var(--ef-accent-ink);
  font-size: var(--ef-text-sm);
  font-weight: 500;
  @include focus-ring;

  &:active { opacity: 0.8; }
}

/* 关闭：32px 的方形点击区，图形 16px */
.ef-toast__close {
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: var(--ef-ink-secondary);
  @include focus-ring;

  &:hover { color: var(--ef-ink); }
}

/* --- 进出场 -------------------------------------------------------- */

/* 淡入淡出 200ms；底部的进场位移 300ms，写在 translate 上，和定位的 transform 各管各的 */
.ef-toast-enter-active {
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit);
}

.ef-toast-leave-active {
  pointer-events: none;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-toast-enter-from,
.ef-toast-leave-to { opacity: 0; }

/* 底部的从下面来；正中没有“从哪来”，只淡入 */
.ef-toast-enter-from { translate: 0 var(--ef-motion-shift-lg); }
.ef-toast__viewport--center .ef-toast-enter-from { translate: none; }

/* 减少动态效果：去掉位移，只留几乎瞬间的透明度变化 */
@media (prefers-reduced-motion: reduce) {
  .ef-toast-enter-from { translate: none; }

  .ef-toast-enter-active,
  .ef-toast-leave-active {
    transition-duration: var(--ef-duration-instant);
  }
}
</style>
