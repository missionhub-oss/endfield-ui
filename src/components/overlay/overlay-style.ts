/*
 * 浮层组共用的类型、注入键与小工具。
 *
 * 这里只放“多个浮层都要知道的约定”，不画样式：
 *   - 菜单的 plain / strong 变体，子项靠注入知道当前项怎么画；
 *   - 展开条把“关闭”动作交给里面的每一项；
 *   - 弹窗 / 抽屉打开时，焦点落在正文里第一个可聚焦元素；
 *   - Teleport 到 body 后，把触发处所在的主题一起带过去。
 *
 * 用法（组件内部）：
 *   provide(MENU_VARIANT_KEY, computed(() => "strong"));
 *   const { theme, choice, sync } = useOverlayScope(anchor, true);
 */
import { ref, watch, type ComponentPublicInstance, type ComputedRef, type InjectionKey, type Ref } from "vue";

/* 主题只有亮、暗两种终值；inverse 会先解析成其中一种 */
export type OverlayTheme = "light" | "dark";

/* 菜单的两种面板：跟随主题的 plain，固定深色的 strong */
export type MenuVariant = "plain" | "strong";

/* TooltipProvider 把统一延迟交给组里的每个提示 */
export const TOOLTIP_DELAY_KEY: InjectionKey<Ref<number>> = Symbol("ef-tooltip-delay");

/* 下拉菜单把面板变体交给子项：当前项在两种面板里画法不同 */
export const MENU_VARIANT_KEY: InjectionKey<ComputedRef<MenuVariant>> = Symbol("ef-menu-variant");

/* 单选组整体禁用时，逐个选项也要跟着禁用 */
export const MENU_RADIO_DISABLED_KEY: InjectionKey<ComputedRef<boolean>> = Symbol("ef-menu-radio-disabled");

/* 展开条里的项要知道点了之后怎么关 */
export const FLYOUT_CONTEXT_KEY: InjectionKey<{ close: () => void }> = Symbol("ef-flyout");

/*
 * 弹窗和抽屉打开时的默认焦点：正文里第一个可聚焦元素。
 * 不传时交还给 Reka 的默认行为（标题带里的关闭按钮）。
 */
const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function firstFocusableIn(root: HTMLElement | null | undefined): HTMLElement | null {
  return root?.querySelector<HTMLElement>(FOCUSABLE) ?? null;
}

/*
 * Reka 的 Trigger 把 ref 转给真正的子元素；从组件实例上取那个元素。
 * 直接绑在原生元素上的 ref 本身就是元素，也要认。
 */
export function elementOf(
  target: Element | ComponentPublicInstance | null | undefined,
): HTMLElement | null {
  if (typeof HTMLElement === "undefined") return null;
  if (target instanceof HTMLElement) return target;
  const el = (target as ComponentPublicInstance | null | undefined)?.$el;
  return el instanceof HTMLElement ? el : null;
}

/* 从元素向上找最近的 data-theme；inverse 按宿主当前配色取反 */
function resolveTheme(anchor: HTMLElement | null): OverlayTheme {
  if (typeof window === "undefined") return "light";
  let node: Element | null = anchor ?? document.documentElement;
  while (node) {
    const declared = node.getAttribute("data-theme");
    if (declared === "dark" || declared === "light") return declared;
    if (declared === "inverse") {
      const host = node.parentElement ?? document.documentElement;
      const scheme = getComputedStyle(host).colorScheme;
      return scheme.includes("dark") ? "light" : "dark";
    }
    node = node.parentElement;
  }
  const page = getComputedStyle(document.documentElement).colorScheme;
  return page.includes("dark") ? "dark" : "light";
}

/**
 * 把触发处的主题（以及可选的 data-choice）带到 body 下的浮层里。
 * `invert` 给 Tooltip 用：提示是一块和页面相反的颜色。
 * 浮层每次打开前再 `sync()` 一次，页面主题切换后不会残留旧值。
 */
export function useOverlayScope(
  anchor: Ref<HTMLElement | null | undefined>,
  invert = false,
): { theme: Ref<OverlayTheme>; choice: Ref<string | undefined>; sync: () => void } {
  const theme = ref<OverlayTheme>("light");
  const choice = ref<string | undefined>();

  function sync() {
    const current = resolveTheme(anchor.value ?? null);
    theme.value = invert ? (current === "dark" ? "light" : "dark") : current;
    choice.value = anchor.value?.closest("[data-choice]")?.getAttribute("data-choice") ?? undefined;
  }

  /* 触发元素在挂载后才出现，watch 里补一次 */
  watch(anchor, sync, { immediate: true, flush: "post" });

  return { theme, choice, sync };
}
