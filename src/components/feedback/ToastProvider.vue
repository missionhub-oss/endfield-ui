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
 * 消息和操作标签可以给任意节点；操作标签给函数时，函数拿到 close，
 * 由自定义节点自己决定何时关掉这一条。
 *
 * 原生入口：<ef-toast-provider> 挂载后可直接 element.toast(...) / element.dismiss()，
 * 方法由 defineExpose 同步到自定义元素上，页面不需要再包一层 Vue。
 *
 * 公开类型与 useToast 从本文件一并导出，宿主入口的自动索引能直接拿到。
 */
import type { VNodeChild } from "vue";
import { useToast as useBaseToast } from "./useToast";
import type { ToastPlacement, ToastTone } from "./useToast";

/* 语气与位置仍由共享模块定义；这里只把消息 / 操作标签放宽到节点 */
export type { ToastPlacement, ToastTone };

/* 模块级递增：同一页偶尔挂了两份 Provider 时，DOM id 也不会撞，aria-labelledby 不会串 */
let toastCounter = 0;

export interface ToastAction {
  /**
   * 操作按钮里的内容。给节点时放进内置按钮，点击后执行 onClick 再关掉这一条；
   * 给函数时拿到 close，节点原样渲染，由它自己决定怎么操作和关闭。
   */
  label: VNodeChild | ((close: () => void) => VNodeChild);
  /** 点内置操作按钮后先执行它，再关掉这一条；自定义节点自己处理操作与关闭，不走这里。 */
  onClick?: () => void;
}

export interface ToastOptions {
  /** 提示正文：一句话，或者任意节点（粗体、链接、图标都行）。 */
  message: VNodeChild;
  /** 文字前的小图形；底色不变。默认 neutral：没有图形。 */
  tone?: ToastTone;
  /** 一个操作，比如“撤销”。带操作时默认多停一会儿，并出现关闭图标。 */
  action?: ToastAction;
  /** 停留多久，毫秒。0 是一直留着，直到被关掉或被下一条替换。 */
  duration?: number;
}

/** toast() 的入参：直接给内容，或者给完整选项。 */
export type ToastInput = VNodeChild | ToastOptions;

/**
 * 命令式接口。
 * 既可直接调用（设计规范的写法），也可取 .toast / .dismiss（解构更方便）。
 */
export interface ToastApi {
  (input: ToastInput): string;
  toast(input: ToastInput): string;
  /** 关掉指定的一条；不传 id 就全部关掉。 */
  dismiss(id?: string): void;
}

/**
 * 共享模块的类型还停留在纯文本；运行时由本 Provider 拓宽。
 * 宿主入口从本文件导出，使用时拿到的是节点版本。
 */
export function useToast(): ToastApi {
  return useBaseToast() as unknown as ToastApi;
}

export interface ToastProviderProps {
  /** 出现在哪：视口底部居中（默认），或者视口正中（官网的做法）。 */
  placement?: ToastPlacement;
  /** 默认停留多久，毫秒。规范是 2 – 4 秒。 */
  duration?: number;
  /** 提示区域的可访问名称（按 F6 可以把焦点移进来）。 */
  label?: string;
  /** 关闭图标的可访问名称。 */
  closeLabel?: string;
  /** 同时最多显示几条；默认 1，和设计规范一样，新的替换旧的。最多 3 条，再多按 3 条处理。 */
  max?: number;
}
</script>

<script setup lang="ts">
import {
  cloneVNode,
  computed,
  isVNode,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
  type Component,
  type ComponentPublicInstance,
  type FunctionalComponent,
} from "vue";
import { Close } from "../../icons/Close";
import { StatusDanger } from "../../icons/StatusDanger";
import { StatusInfo } from "../../icons/StatusInfo";
import { StatusSuccess } from "../../icons/StatusSuccess";
import { StatusWarning } from "../../icons/StatusWarning";
import { TOAST_INJECTION_KEY, type ToastApi as BaseToastApi } from "./useToast";

const props = withDefaults(defineProps<ToastProviderProps>(), {
  placement: "bottom",
  duration: 3000,
  label: "通知",
  closeLabel: "关闭",
  max: 1,
});

/* 带操作的提示默认停留 8 秒：要留出读完再去点的工夫 */
const ACTION_DURATION = 8000;

/* 划走阈值和阻尼：参考基元按 40px 判断划够了没有 */
const SWIPE_THRESHOLD = 40;
/* 反向撤销：越过阈值后回退至少 10px 就当作反悔，松手回原位 */
const REVERSE_CANCEL_THRESHOLD = 10;
const OPPOSITE_DAMPING = 0.5;

/* max 上限：多条要向上堆叠，三层以上在矮视口会顶出屏幕；参考本身只显示一条 */
const MAX_TOASTS = 3;

/* 淡出时长和 --ef-duration-fast 一致；退场期间不急着恢复计时 */
const LEAVE_DURATION = 200;

interface ToastItem {
  id: string;
  tone: ToastTone;
  /** 已经算过默认值的停留时间；0 表示不自动消失。 */
  duration: number;
  /** 有操作或 duration: 0 时出现关闭图标。 */
  dismissible: boolean;
  /** 拖动时相对原位的横移，px。 */
  swipeX: number;
  /** 拖动时相对原位的纵移，px。 */
  swipeY: number;
  /** 正在拖动：过渡整个关掉，位置贴着指针。 */
  swiping: boolean;
  /** 拖动方向：给消费方 CSS 的 data-swipe-direction 钩子用。 */
  swipeDirection: "right" | "down" | null;
  /** 量出来的高度：叠放时旧的按新条的高度往上让位。 */
  height: number;
}

interface SwipeState {
  pointerId: number;
  startX: number;
  startY: number;
  /** 第一次移动只用来重新起算，补上 iOS 按下到第一个 move 之间的延迟。 */
  firstMove: boolean;
  /** 锁成单轴：横向只走右，纵向只走下。 */
  axis: "x" | "y" | null;
  /** 相对拖拽起点走过的最远正向位移，用来判断有没有越过阈值、以及回退了多少。 */
  peak: number;
  /** 已经反悔：松手不能把提示划走。 */
  cancelled: boolean;
}

/* 和提示条一样，四种色调用四种不同外形的图标 */
const TONE_ICONS: Record<Exclude<ToastTone, "neutral">, Component> = {
  info: StatusInfo,
  success: StatusSuccess,
  warning: StatusWarning,
  danger: StatusDanger,
};

/* 把任意节点原样渲染；函数组件不额外包一层 DOM，字号和颜色照常继承 */
const VNodeContent: FunctionalComponent<{ content: VNodeChild }> = (props) =>
  props.content;

const items = ref<ToastItem[]>([]);

/* VNode 与操作对象不进响应式数组：避免深层解包，也避免把组件做成响应式代理 */
const messages = new Map<string, VNodeChild>();
const actions = new Map<string, ToastAction>();
/* 隐藏播报区用的独立副本：入队时克隆一次，模板每次渲染复用同一个节点 */
const announcerMessages = new Map<string, VNodeChild>();

/* 计时器不放进响应式状态：暂停/恢复时只是清掉再排一个，不该触发重渲染 */
const timers = new Map<string, number>();
const remaining = new Map<string, number>();
const startedAt = new Map<string, number>();
/* 拖动状态同理：只用来算指针位移，不需要进渲染 */
const swipes = new Map<string, SwipeState>();
/* 量高度：ResizeObserver 在 jsdom 里没有，量不到就按自身高度估算 */
const toastElements = new Map<string, HTMLElement>();
/* 模板 ref 函数按 id 复用：拖动时每帧重渲染不能每次都换一个新回调 */
const toastRefs = new Map<
  string,
  (element: Element | ComponentPublicInstance | null) => void
>();
let resizeObserver: ResizeObserver | null = null;

const region = ref<HTMLElement | null>(null);
const regionHovered = ref(false);
const regionFocused = ref(false);
/* 手指按住期间也算展开：关闭按钮和读屏的展开态跟悬停一致 */
const touchExpanded = ref(false);
const windowActive = ref(true);
/* 关闭按钮自己的焦点：有焦点时从 aria-hidden 里放出来 */
const closeFocusedId = ref<string | null>(null);
/* F6 进来之前焦点在哪：关掉提示后要还回去 */
const prevFocusElement = ref<HTMLElement | null>(null);
/* 正在淡出的条：指针这时移出区域，要等它们走完再恢复计时 */
const leaving = new Set<string>();
const leaveTimers = new Map<string, number>();
/* 指针已经离开，但因为退场或触摸还没真正恢复计时 */
let mouseLeavePending = false;
/* 手指按住期间不恢复计时：等到 pointerup / pointercancel */
let touchActive = false;

/* 悬停、键盘焦点或手指按住时，关闭按钮才进读屏的可访问树 */
const regionExpanded = computed(
  () => regionHovered.value || regionFocused.value || touchExpanded.value,
);

/* 有焦点的条才允许 Tab 守卫把焦点送进来（守卫只在 F6 之后的 Tab 链里出现） */
const showFocusGuards = computed(
  () => prevFocusElement.value !== null && items.value.length > 0,
);
/* 警告与失败另用一份隐藏的 role=alert 播报，和参考一样 */
/* 递归的 VNode 类型会让 filter 的泛型实例化过深，改为手写循环 */
const urgentItems = computed(() => {
  const urgent: ToastItem[] = [];
  for (const item of items.value) {
    if (isUrgent(item.tone)) urgent.push(item);
  }
  return urgent;
});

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

function messageFor(id: string): VNodeChild {
  return messages.get(id) ?? null;
}

function actionFor(id: string): ToastAction | undefined {
  return actions.get(id);
}

function clearTimer(id: string) {
  const timer = timers.get(id);
  if (timer !== undefined) window.clearTimeout(timer);
  timers.delete(id);
  remaining.delete(id);
  startedAt.delete(id);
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
  // 指针停在区域上、焦点在区域里、手指按住、或者窗口在后台，都不继续计时
  if (
    timers.has(id) ||
    regionHovered.value ||
    regionFocused.value ||
    touchExpanded.value ||
    !windowActive.value
  ) {
    return;
  }
  const left = remaining.get(id);
  if (left !== undefined && left > 0) startTimer(id, left);
}

function pauseAll() {
  for (const item of items.value) pauseTimer(item.id);
}

function resumeAll() {
  for (const item of items.value) resumeTimer(item.id);
}

/* 最近一次交互是不是键盘：jsdom 的 :focus-visible 对 aria-hidden 按钮会误判，用它兜底 */
let keyboardModality = false;

/* 和参考的 isFocusVisible 对齐：只有键盘来源的焦点才算“展开” */
function isFocusVisible(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element.matches(":focus-visible")) return true;
  // 指针按下之后的焦点不算键盘焦点；浏览器里这条分支不会被主动走到
  return keyboardModality && document.activeElement === element;
}

/* 悬停在提示区域上：所有条一起暂停，和参考的视口行为一致 */
function onRegionEnter() {
  mouseLeavePending = false; // 指针又回来了，取消等待中的恢复
  // 参考在悬停时暂停、并让关闭按钮进入可访问树；重复进入不重复暂停
  if (regionHovered.value) return;
  regionHovered.value = true;
  pauseAll();
}

/* 指针在提示上移动也算悬停：替换出来的新条可能已经在计时 */
function onRegionMove() {
  // 参考把 mousemove 和 mouseenter 走同一个处理：每次都确保处于悬停态
  onRegionEnter();
}

/* 手指按住时也算展开，并暂停所有计时；松手或取消后按记录恢复 */
function onRegionPointerDown(event: PointerEvent) {
  if (event.pointerType !== "touch") return;
  touchActive = true;
  touchExpanded.value = true;
  mouseLeavePending = false;
  pauseAll();
}

/* 指针/触摸在区域里离开或抬起时都走这里：鼠标悬停另有 mouseleave 管 */
function onRegionPointerEnd(event: PointerEvent) {
  if (event.pointerType !== "touch") return;
  releaseTouch();
}

/* 手指抬起：收起触摸展开态，没被指针/焦点接住就恢复计时 */
function releaseTouch() {
  if (!touchActive && !touchExpanded.value) return;
  touchActive = false;
  touchExpanded.value = false;
  flushMouseLeave();
  resumeAll(); // touchExpanded 已落下，这里能真正恢复；同时被悬停/焦点挡住时 resumeTimer 会跳过
}

/* 退场中的条先记下来：指针这时移出区域，要等淡出结束再恢复计时 */
function trackLeaving(id: string) {
  if (leaving.has(id)) return;
  leaving.add(id);
  // 一个 id 只排一个兜底计时器；TransitionGroup 的 after-leave 没来也能按时释放
  const timer = window.setTimeout(() => {
    leaveTimers.delete(id);
    finishLeaving(id);
  }, LEAVE_DURATION);
  leaveTimers.set(id, timer);
}

function finishLeaving(id: string) {
  const timer = leaveTimers.get(id);
  if (timer !== undefined) window.clearTimeout(timer);
  leaveTimers.delete(id);
  leaving.delete(id);
  flushMouseLeave();
}

/* 把 transition 状态同步成消费方可用的 data-* 钩子 */
function onToastBeforeEnter(element: Element) {
  const node = element as HTMLElement;
  node.dataset.startingStyle = "";
  // 挂到下一帧绘制之后：首帧能吃到初始样式，随后摘掉让过渡真正跑起来
  const drop = () => delete node.dataset.startingStyle;
  if (typeof window.requestAnimationFrame !== "function") {
    drop(); // 没有帧回调的环境（服务端渲染 / 极老内核）就不要留一个摘不掉的钩子
    return;
  }
  window.requestAnimationFrame(() => window.requestAnimationFrame(drop));
}

function onToastBeforeLeave(element: Element) {
  const node = element as HTMLElement;
  node.dataset.endingStyle = "";
  const id = node.dataset.toastId;
  if (id) trackLeaving(id);
}

function onToastAfterLeave(element: Element) {
  const node = element as HTMLElement;
  delete node.dataset.endingStyle;
  const id = node.dataset.toastId;
  if (id) finishLeaving(id);
}

function flushMouseLeave() {
  if (!mouseLeavePending) return;
  // 还在淡出的条、或者手指还按着：先别恢复，等它们结束
  if (leaving.size > 0 || touchActive) return;

  mouseLeavePending = false;
  regionHovered.value = false;
  resumeAll();
}

function onRegionLeave() {
  // 参考会先记下“指针走了”，等退场动画结束再真正收起来
  mouseLeavePending = true;
  flushMouseLeave();
}

function onRegionFocusIn(event: FocusEvent) {
  if (regionFocused.value) return;

  const target = event.target as Element | null;
  // 守卫只是焦点链上的中转站，不要把它当成进入了提示
  if (target?.closest(".ef-toast__focus-guard")) return;
  // 鼠标点进来不进入键盘展开态：参考只认 :focus-visible；F6 的展开态由键盘处理函数直接设置
  if (!isFocusVisible(target)) return;

  regionFocused.value = true;
  // 键盘焦点同样暂停所有计时：参考的 expanded 也把 focused 算在内
  pauseAll();
}

function onRegionFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null;
  if (next && region.value?.contains(next)) return; // 在提示和它的控件之间移动

  regionFocused.value = false;
  resumeAll();
}

function onCloseFocus(id: string) {
  // 和参考 ToastClose 一样：按钮自己拿到焦点就先从 aria-hidden 里放出来，鼠标点也算
  closeFocusedId.value = id;
}

function onCloseBlur(id: string) {
  if (closeFocusedId.value === id) closeFocusedId.value = null;
}

function restorePrevFocus() {
  const previous = prevFocusElement.value;
  // body / html 不能真正接住焦点，留着会让焦点卡在看不见的守卫上
  if (!previous) return;
  if (previous === document.body || previous === document.documentElement) {
    (document.activeElement as HTMLElement | null)?.blur();
    return;
  }
  if (previous.isConnected) previous.focus({ preventScroll: true });
}

/* 区域里最后一条关掉后清交互状态；还留着的条把暂停真正恢复 */
function resetInteractionState() {
  regionHovered.value = false;
  regionFocused.value = false;
  touchExpanded.value = false;
  closeFocusedId.value = null;
  mouseLeavePending = false;
  touchActive = false;
  resumeAll();
}

function removeToast(id: string, replacing = false) {
  /* Vue 的 Ref 展开会把数组方法的泛型推到过深，这里按元素类型取一次 */
  const index = (items.value as ToastItem[]).findIndex(
    (item: ToastItem) => item.id === id,
  );
  if (index === -1) return;

  const node = region.value?.querySelector<HTMLElement>(`[data-toast-id="${id}"]`);
  const active = document.activeElement;
  // 参考只在键盘焦点（focus-visible）被删掉时搬焦点；鼠标点关闭就让焦点自然离开
  const hadFocus = !!node && !!active && node.contains(active) && isFocusVisible(active);

  clearTimer(id);
  swipes.delete(id);
  forgetToast(id);
  messages.delete(id);
  actions.delete(id);
  announcerMessages.delete(id);
  if (closeFocusedId.value === id) closeFocusedId.value = null;
  // 从列表拿掉不等于已经淡出：记下来，指针移出时先别急着恢复计时
  trackLeaving(id);
  items.value = (items.value as ToastItem[]).filter(
    (item: ToastItem) => item.id !== id,
  );

  // 新条马上顶上时保留悬停/焦点态；真的一条都不剩才清交互状态
  if (items.value.length === 0 && !replacing) resetInteractionState();

  if (!hadFocus) return;

  // 关掉的是焦点所在的提示：先给下一条，没有就还回 F6 之前的元素
  nextTick(() => {
    const next = items.value[index] ?? items.value[index - 1];
    const nextNode = next
      ? region.value?.querySelector<HTMLElement>(`[data-toast-id="${next.id}"]`)
      : null;
    if (nextNode) nextNode.focus({ preventScroll: true });
    else restorePrevFocus();
  });
}

function closeAll() {
  if (items.value.length === 0) return;

  const active = document.activeElement;
  const hadFocus =
    !!active && !!region.value?.contains(active) && isFocusVisible(active);
  for (const item of items.value) {
    clearTimer(item.id);
    swipes.delete(item.id);
    forgetToast(item.id);
    messages.delete(item.id);
    actions.delete(item.id);
    announcerMessages.delete(item.id);
  }
  items.value = [];
  resetInteractionState();

  if (hadFocus) nextTick(restorePrevFocus);
}

/* 普通对象且带 message 才是选项；VNode、数组、字符串都当正文 */
function isToastOptions(input: ToastInput): input is ToastOptions {
  return (
    typeof input === "object" &&
    input !== null &&
    !Array.isArray(input) &&
    !isVNode(input) &&
    "message" in input
  );
}

/* max 不是有限数（NaN / Infinity）时按默认 1 处理，避免比较永远为 false 导致不裁剪 */
function visibleLimit() {
  if (!Number.isFinite(props.max)) return 1;
  return Math.min(MAX_TOASTS, Math.max(1, Math.floor(props.max)));
}

function addToast(input: ToastInput): string {
  const options: ToastOptions = isToastOptions(input) ? input : { message: input };
  const id = `ef-toast-${++toastCounter}`;
  const tone = options.tone ?? "neutral";

  // 替换最旧的一条会把区域状态清掉；先记住新条要不要从暂停开始
  const startPaused = regionExpanded.value || !windowActive.value;

  messages.set(id, options.message);
  // 警告与失败要一份独立的节点副本，供隐藏的 role=alert 播报；只在入队时克隆一次
  if (isUrgent(tone)) announcerMessages.set(id, cloneContent(options.message));
  if (options.action) actions.set(id, options.action);

  const item: ToastItem = {
    id,
    tone,
    // 显式 duration 优先；带操作且没写时用 8 秒；否则用 Provider 的默认值
    duration: options.duration ?? (options.action ? ACTION_DURATION : props.duration),
    // 和设计规范一致：只有传入的操作或显式的 duration: 0 才给关闭图标
    dismissible: options.action !== undefined || options.duration === 0,
    swipeX: 0,
    swipeY: 0,
    swiping: false,
    swipeDirection: null,
    height: 0,
  };

  // 同时只留 max 条：新的替换最旧的那条，让两条在原位交替
  const limit = visibleLimit();
  while (items.value.length >= limit) {
    const oldest = items.value[0];
    if (!oldest) break;
    // 替换不是“最后一条都没了”：悬停/焦点状态保留，新条才能继续从暂停开始
    removeToast(oldest.id, true);
  }

  items.value = [...items.value, item];
  if (item.duration > 0) {
    startTimer(item.id, item.duration);
    // 已经在区域里悬停/聚焦，或者窗口在后台：新条也从暂停开始
    if (startPaused) pauseTimer(item.id);
  }
  return id;
}

function dismiss(id?: string) {
  if (id === undefined) {
    // 不传 id 就全部关掉，和参考的 close() 一致
    closeAll();
    return;
  }
  removeToast(id);
}

/* 运行中把 max 调小：立刻裁掉多出来的旧条，别让它们堆在视口外 */
watch(
  () => props.max,
  () => {
    const limit = visibleLimit();
    while (items.value.length > limit) {
      const oldest = items.value[0];
      if (!oldest) break;
      removeToast(oldest.id);
    }
  },
);

function runAction(item: ToastItem) {
  actionFor(item.id)?.onClick?.();
  dismiss(item.id); // 操作执行完，这条随即关掉
}

function isCustomAction(item: ToastItem) {
  return typeof actionFor(item.id)?.label === "function";
}

/* 自定义操作节点拿得到 close；内置按钮沿用 onClick + 自动关闭 */
function actionContent(item: ToastItem): VNodeChild {
  const label = actionFor(item.id)?.label;
  if (typeof label === "function") return label(() => dismiss(item.id));
  return label ?? null;
}

/* 和参考的 hasRenderableChildren 一致：空字符串 / null / 布尔都不算内容 */
function isRenderableNode(node: VNodeChild): boolean {
  if (node === null || node === undefined || typeof node === "boolean" || node === "") {
    return false;
  }
  if (Array.isArray(node)) return node.some(isRenderableNode);
  return true;
}

function hasBuiltInAction(item: ToastItem) {
  return !isCustomAction(item) && isRenderableNode(actionFor(item.id)?.label as VNodeChild);
}

/* 隐藏播报区要独立挂一份节点：同一个 VNode 不能在两处同时挂载 */
function cloneContent(node: VNodeChild): VNodeChild {
  if (Array.isArray(node)) return node.map(cloneContent);
  if (!isVNode(node)) return node;

  const clone = cloneVNode(node);
  // cloneVNode 会带上已经挂载过的 el / component，清掉才能作为独立的一份挂出去
  clone.el = null;
  clone.component = null;

  const children = clone.children;
  if (Array.isArray(children)) {
    clone.children = children.map(cloneContent) as typeof clone.children;
  } else if (isVNode(children)) {
    clone.children = cloneContent(children) as typeof clone.children;
  }
  return clone;
}

function announcerFor(id: string): VNodeChild {
  return announcerMessages.get(id) ?? null;
}

/* 挂载时量一次，之后窗口变窄导致换行也能跟上 */
function measureToast(id: string, element: HTMLElement) {
  const item = (items.value as ToastItem[]).find(
    (entry: ToastItem) => entry.id === id,
  );
  if (!item) return;

  const height = element.offsetHeight;
  if (height > 0 && item.height !== height) item.height = height;
}

function setToastElement(id: string, element: Element | ComponentPublicInstance | null) {
  const next = element instanceof HTMLElement ? element : null;
  const previous = toastElements.get(id);

  if (previous && previous !== next) {
    resizeObserver?.unobserve(previous);
    toastElements.delete(id);
  }
  if (!next) return;

  toastElements.set(id, next);

  if (!resizeObserver && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        const toastId = target.dataset.toastId;
        if (toastId) measureToast(toastId, target);
      }
    });
  }

  resizeObserver?.observe(next);
  measureToast(id, next);
}

/* 同一个 id 永远给同一个函数：Vue 只在函数变了的时候重新调用 ref */
function toastRef(id: string) {
  let callback = toastRefs.get(id);
  if (!callback) {
    callback = (element) => setToastElement(id, element);
    toastRefs.set(id, callback);
  }
  return callback;
}

function forgetToast(id: string) {
  const element = toastElements.get(id);
  if (element) resizeObserver?.unobserve(element);
  toastElements.delete(id);
  toastRefs.delete(id);
}

/* 水平居中交给 auto margin；transform 只在拖动或叠放时出现，静止的单条不建立层叠上下文 */
function toastTransform(item: ToastItem, index: number) {
  const newer = (items.value as ToastItem[]).slice(index + 1);
  let offset = 0;
  for (const entry of newer) offset += entry.height;

  // 量不到高度时（首帧或测试环境）退回按条数乘自身高度估算
  const gap = newer.length * 0.5;
  const shift =
    newer.length === 0
      ? ""
      : offset > 0
        ? ` - ${offset}px - ${gap}rem`
        : ` - ${newer.length * 100}% - ${gap}rem`;

  if (item.swipeX === 0 && item.swipeY === 0 && newer.length === 0) {
    return "none";
  }

  return `translate(calc(${item.swipeX}px), calc(${item.swipeY}px${shift}))`;
}

/* 只允许往右或往下；反方向按 0.5 次方压小，提示只挪一点点 */
function dampOpposite(value: number) {
  return value >= 0 ? value : -(Math.abs(value) ** OPPOSITE_DAMPING);
}

function onPointerDown(event: PointerEvent, item: ToastItem) {
  if (event.button !== 0 || swipes.has(item.id)) return;

  // 从按钮、链接上起手的不算划：那些控件要照常点击
  const target = event.target as Element | null;
  if (target?.closest("button,a,input,textarea,select,[role=button],[data-swipe-ignore]")) return;

  if (event.pointerType === "touch") {
    touchActive = true;
    // 手指按住也算展开：关闭按钮和读屏的展开态跟悬停一致
    touchExpanded.value = true;
    mouseLeavePending = false;
    pauseAll(); // 手指按住时也不倒计时
  }

  swipes.set(item.id, {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    firstMove: true,
    axis: null,
    peak: 0,
    cancelled: false,
  });
  item.swiping = true;
  item.swipeDirection = null;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}

function onPointerMove(event: PointerEvent, item: ToastItem) {
  const state = swipes.get(item.id);
  if (!state || state.pointerId !== event.pointerId) return;

  event.preventDefault(); // 拖的时候不把里面的字选上

  if (state.firstMove) {
    // 基元从第一次移动的位置起算，补掉按下到 move 之间的延迟
    state.startX = event.clientX;
    state.startY = event.clientY;
    state.firstMove = false;
    return;
  }

  const dx = event.clientX - state.startX;
  const dy = event.clientY - state.startY;

  if (state.axis === null) {
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    state.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
  }

  if (state.axis === "x") {
    item.swipeX = dampOpposite(dx);
    item.swipeY = 0;
  } else {
    item.swipeX = 0;
    item.swipeY = dampOpposite(dy);
  }

  // 只在划向右/下时给出方向钩子；参考里左/上的方向不在允许列表内，不进 state
  const offset = state.axis === "x" ? dx : dy;
  if (offset > 0) {
    item.swipeDirection = state.axis === "x" ? "right" : "down";
  }

  // 越过阈值后反向回退 10px：记成反悔，松手回原位
  const distance = Math.max(item.swipeX, item.swipeY);
  if (distance > state.peak) {
    state.peak = distance;
    // 重新往前划得更远：恢复“要关”的判断
    if (distance > SWIPE_THRESHOLD) state.cancelled = false;
  } else if (
    state.peak > SWIPE_THRESHOLD &&
    state.peak - distance >= REVERSE_CANCEL_THRESHOLD
  ) {
    state.cancelled = true;
  }
}

function finishSwipe(event: PointerEvent, item: ToastItem, cancelled: boolean) {
  const state = swipes.get(item.id);
  if (!state) return;

  swipes.delete(item.id);
  const element = event.currentTarget as HTMLElement;
  if (element.hasPointerCapture?.(state.pointerId)) {
    element.releasePointerCapture(state.pointerId);
  }

  item.swiping = false; // 先把过渡装回去，再决定是滑回还是淡出
  if (event.pointerType === "touch") releaseTouch();

  // 反悔视为没划够：方向钩子和位移一起在回位时清掉
  const distance = Math.max(item.swipeX, item.swipeY);
  if (!cancelled && !state.cancelled && distance > SWIPE_THRESHOLD) {
    // 划够了：停在手指松开的位置淡出，等这一帧把过渡装回去再移除
    void nextTick(() => dismiss(item.id));
    return;
  }

  item.swipeX = 0;
  item.swipeY = 0;
  item.swipeDirection = null;
}

function onPointerUp(event: PointerEvent, item: ToastItem) {
  const state = swipes.get(item.id);
  if (!state || state.pointerId !== event.pointerId) return;
  finishSwipe(event, item, false);
}

function onPointerCancel(event: PointerEvent, item: ToastItem) {
  const state = swipes.get(item.id);
  if (!state || state.pointerId !== event.pointerId) return;
  finishSwipe(event, item, true);
}

function onTouchMove(event: TouchEvent, item: ToastItem) {
  if (swipes.has(item.id)) event.preventDefault();
}

function onToastKeydown(event: KeyboardEvent, item: ToastItem) {
  if (event.key !== "Escape") return;

  const root = event.currentTarget as HTMLElement | null;
  if (!root?.contains(document.activeElement)) return;
  dismiss(item.id);
}

/* 设计规范的写法是直接调用 toast(...)；额外挂上 toast / dismiss 方便解构 */
const api = Object.assign(
  (input: ToastInput) => addToast(input),
  {
    toast: (input: ToastInput) => addToast(input),
    dismiss,
  },
) as ToastApi;

provide(TOAST_INJECTION_KEY, api as unknown as BaseToastApi);

/*
 * 原生入口没有 Vue 的 inject：defineExpose 会把这两个方法挂到 <ef-toast-provider> 元素上，
 * 页面里可以直接 element.toast("已保存") / element.dismiss()。
 */
defineExpose({
  toast: (input: ToastInput) => addToast(input),
  dismiss,
});

/* F6 把焦点送到提示区域：Teleport 到 body 末尾后，正常 Tab 很难走到 */
function onWindowKeydown(event: KeyboardEvent) {
  keyboardModality = true;
  if (event.key !== "F6" || items.value.length === 0) return;
  if (event.target === region.value) return; // 已经落在区域上，不用再进一次
  event.preventDefault();

  const active = document.activeElement as HTMLElement | null;
  // 只在焦点本来就在区域外时记录，免得把区域里的节点当成“回来的地方”
  if (!active || !region.value?.contains(active)) prevFocusElement.value = active;

  region.value?.focus({ preventScroll: true });
  // 键盘来源直接进入展开态；鼠标点进来的会在 onRegionFocusIn 里被 :focus-visible 挡掉
  regionFocused.value = true;
  pauseAll();
}

/* Shift+Tab 从区域本身退回原来的位置，不把焦点留在看不见的视口上 */
function onRegionKeydown(event: KeyboardEvent) {
  if (event.key !== "Tab" || !event.shiftKey || event.target !== region.value) return;
  event.preventDefault();
  restorePrevFocus();
}

/*
 * 视口前后的焦点守卫，对齐参考的 FocusGuard：
 * - 从视口 Shift+Tab 落到前守卫 → 送到第一条提示；
 * - 从最后一条提示 Tab 落到后守卫 → 还回 F6 之前的元素。
 */
function onFocusGuard(event: FocusEvent, edge: "start" | "end") {
  // 只有从视口本身 Shift+Tab 落到前守卫，才把焦点送进第一条提示
  if (edge === "start" && event.relatedTarget === region.value) {
    const first = (items.value as ToastItem[])[0];
    const node = first
      ? region.value?.querySelector<HTMLElement>(`[data-toast-id="${first.id}"]`)
      : null;
    if (node) {
      node.focus({ preventScroll: true });
      return;
    }
  }
  restorePrevFocus();
}

function onWindowBlur() {
  windowActive.value = false;
  pauseAll();
}

function onWindowFocus() {
  windowActive.value = true;
  resumeAll();
}

/* 记录输入方式：指针按下之后的焦点不算键盘焦点；jsdom 的 :focus-visible 对隐藏按钮不可靠 */
function onWindowPointerDown() {
  keyboardModality = false;
}

onMounted(() => {
  window.addEventListener("keydown", onWindowKeydown);
  window.addEventListener("pointerdown", onWindowPointerDown, true);
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("focus", onWindowFocus);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onWindowKeydown);
  window.removeEventListener("pointerdown", onWindowPointerDown, true);
  window.removeEventListener("blur", onWindowBlur);
  window.removeEventListener("focus", onWindowFocus);
  for (const id of [...timers.keys()]) clearTimer(id);
  for (const timer of leaveTimers.values()) window.clearTimeout(timer);
  leaveTimers.clear();
  leaving.clear();
  swipes.clear();
  resizeObserver?.disconnect();
  resizeObserver = null;
  toastElements.clear();
  toastRefs.clear();
  messages.clear();
  actions.clear();
  announcerMessages.clear();
});
</script>

<template>
  <slot />

  <Teleport to="body">
    <div
      ref="region"
      :class="['ef-toast__viewport', `ef-toast__viewport--${placement}`]"
      :data-expanded="regionExpanded ? '' : undefined"
      role="region"
      :aria-label="label"
      aria-keyshortcuts="F6"
      aria-live="polite"
      aria-atomic="false"
      aria-relevant="additions text"
      tabindex="-1"
      @mouseenter="onRegionEnter"
      @mousemove="onRegionMove"
      @mouseleave="onRegionLeave"
      @pointerdown="onRegionPointerDown"
      @pointerup="onRegionPointerEnd"
      @pointercancel="onRegionPointerEnd"
      @focusin="onRegionFocusIn"
      @focusout="onRegionFocusOut"
      @keydown="onRegionKeydown"
    >
      <!-- 前后焦点守卫：Tab 进出视口时还原参考的焦点链 -->
      <span
        v-if="showFocusGuards"
        class="ef-toast__focus-guard"
        data-ef-toast-guard="start"
        tabindex="0"
        aria-hidden="true"
        @focus="onFocusGuard($event, 'start')"
      />

      <!-- 新旧两条在同一个位置交替：旧的原地淡出，新的升上来 -->
      <TransitionGroup
        name="ef-toast"
        @before-enter="onToastBeforeEnter"
        @before-leave="onToastBeforeLeave"
        @after-leave="onToastAfterLeave"
      >
        <div
          v-for="(item, index) in items"
          :key="item.id"
          :ref="toastRef(item.id)"
          :data-toast-id="item.id"
          class="ef-toast"
          :class="`ef-toast--${item.tone}`"
          :data-type="item.tone"
          :data-swiping="item.swiping ? '' : undefined"
          :data-swipe-direction="item.swipeDirection ?? undefined"
          :data-expanded="regionExpanded ? '' : undefined"
          data-theme="dark"
          :role="roleFor(item.tone)"
          :aria-labelledby="`${item.id}-message`"
          :aria-hidden="isUrgent(item.tone) && !regionFocused ? 'true' : undefined"
          aria-modal="false"
          tabindex="0"
          :style="{
            transform: toastTransform(item, index),
            transition: item.swiping ? 'none' : undefined,
          }"
          @keydown="onToastKeydown($event, item)"
          @pointerdown="onPointerDown($event, item)"
          @pointermove="onPointerMove($event, item)"
          @pointerup="onPointerUp($event, item)"
          @pointercancel="onPointerCancel($event, item)"
          @touchmove="onTouchMove($event, item)"
        >
          <div
            class="ef-toast__content"
            :class="{ 'ef-toast__content--dismissible': item.dismissible }"
            :data-expanded="regionExpanded ? '' : undefined"
            :data-behind="index < items.length - 1 ? '' : undefined"
          >
            <component
              :is="iconFor(item.tone)"
              v-if="item.tone !== 'neutral'"
              :size="16"
              :class="['ef-toast__icon', `ef-toast__icon--${item.tone}`]"
            />
            <p :id="`${item.id}-message`" class="ef-toast__message">
              <VNodeContent :content="messageFor(item.id)" />
            </p>

            <!-- 一个操作，比如“撤销”；有可渲染内容才出现，空标签不留空按钮 -->
            <template v-if="actionFor(item.id)">
              <button
                v-if="hasBuiltInAction(item)"
                type="button"
                class="ef-toast__action"
                @click="runAction(item)"
              >
                <VNodeContent :content="actionContent(item)" />
              </button>
              <!-- 自定义节点自己拿 close，不再包一层 button -->
              <VNodeContent v-else-if="isCustomAction(item)" :content="actionContent(item)" />
            </template>

            <!-- 有操作或 duration: 0 时才给关闭图标 -->
            <button
              v-if="item.dismissible"
              type="button"
              class="ef-toast__close"
              :aria-label="closeLabel"
              :aria-hidden="regionExpanded || closeFocusedId === item.id ? undefined : 'true'"
              @focus="onCloseFocus(item.id)"
              @blur="onCloseBlur(item.id)"
              @click="dismiss(item.id)"
            >
              <Close :size="16" />
            </button>
          </div>
        </div>
      </TransitionGroup>

      <span
        v-if="showFocusGuards"
        class="ef-toast__focus-guard"
        data-ef-toast-guard="end"
        tabindex="0"
        aria-hidden="true"
        @focus="onFocusGuard($event, 'end')"
      />
    </div>

    <!-- 警告与失败：未聚焦时根节点隐藏，另用这份读屏副本立刻播报 -->
    <div v-if="!regionFocused && urgentItems.length > 0" class="ef-toast__announcer">
      <div v-for="item in urgentItems" :key="item.id" role="alert" aria-atomic="true">
        <VNodeContent :content="announcerFor(item.id)" />
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 视口：固定的一条，本身不挡点击 -------------------------------- */

/* 焦点守卫：只在 Tab 链里占位，视觉上完全隐藏 */
.ef-toast__focus-guard { @include sr-only; }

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

/* 读屏副本：视觉上不占位，只给 role=alert 用 */
.ef-toast__announcer { @include sr-only; }

/* --- 提示条：黑底白字，不随主题变 -------------------------------- */

.ef-toast {
  pointer-events: auto;
  position: absolute;
  right: 0;
  left: 0;
  width: max-content;
  max-width: 100%;
  margin-inline: auto;
  color: var(--ef-white);
  background: color-mix(in srgb, var(--ef-black) 80%, transparent);
  box-shadow: var(--ef-shadow-sm);
  /* 三样各走各的：淡入淡出 200ms；进场位移 300ms；没划够松手滑回 200ms */
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    translate var(--ef-duration-base) var(--ef-ease-exit),
    transform var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;

  /* 拖的时候不选中文字：鼠标拖会把字选上，下一次再拖就变成拖这段字了 */
  &[data-swiping] {
    user-select: none;
    -webkit-user-select: none;
  }

  /* 高对比模式下阴影不画、底色换成页面色：靠一圈系统字色的线才有边界 */
  @media (forced-colors: active) {
    border: 1px solid CanvasText;
  }
}

.ef-toast__viewport--bottom .ef-toast { bottom: 0; }

.ef-toast__viewport--center .ef-toast {
  top: 0;
  /* 正中用自身高度的 -50% 抬起来，纯 CSS 完成，不再依赖 JS 量出的高度 */
  translate: 0 -50%;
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

/* 淡出时不再接指针；透明度和位移的时长都挂在根节点上 */
.ef-toast-leave-active { pointer-events: none; }

.ef-toast-enter-from,
.ef-toast-leave-to { opacity: 0; }

/* 底部的从下面来；正中没有“从哪来”，只淡入，但保持 -50% 的居中位移 */
.ef-toast-enter-from { translate: 0 var(--ef-motion-shift-lg); }
.ef-toast__viewport--center .ef-toast-enter-from { translate: 0 -50%; }

/* 减少动态效果：去掉位移，只留几乎瞬间的透明度变化 */
@media (prefers-reduced-motion: reduce) {
  .ef-toast-enter-from { translate: none; }
  /* 正中靠 translate 居中，不能一起清掉，否则进场会先跳半条高度 */
  .ef-toast__viewport--center .ef-toast-enter-from { translate: 0 -50%; }

  .ef-toast { transition-duration: var(--ef-duration-instant); }
}
</style>
