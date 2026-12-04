/*
 * 浮层被 Teleport 到 body 后，把触发元素所在容器的局部主题/符号方案带过去。
 *
 * 用法：
 *   const { anchorRef, portalRef } = usePortalScope({ invertTheme: true })
 *   <button :ref="anchorRef">…</button>
 *   <Teleport to="body"><div :ref="portalRef">…</div></Teleport>
 *
 * 反色带里的浮层默认会掉到页面主题；这里让浮层继承“触发它的那条带”的主题，
 * 也可以选择取相反主题（用于深色页面上的浅色浮层）。
 */
import { ref } from "vue";

const opposite = (theme: "light" | "dark") =>
  theme === "dark" ? "light" : "dark";

export type UsePortalScopeOptions = {
  /** 让浮层显示与所在区域相反的主题。 */
  invertTheme?: boolean;
};

export function usePortalScope(options: UsePortalScopeOptions = {}) {
  const { invertTheme = false } = options;
  const anchor = ref<Element | null>(null);

  function anchorRef(node: Element | null) {
    anchor.value = node;
  }

  function portalRef(portal: HTMLElement | null) {
    if (!portal) return;
    const root = document.documentElement;

    const themed = anchor.value?.closest<HTMLElement>("[data-theme]") ?? null;
    const inverted = themed?.dataset.theme === "inverse";

    /* 反色带反的是“谁包着它”：向上找到第一个不是 inverse 的主题容器 */
    let base = themed;
    while (base?.dataset.theme === "inverse") {
      base = base.parentElement?.closest<HTMLElement>("[data-theme]") ?? null;
    }
    const baseTheme =
      (base ?? root).dataset.theme === "dark" ? "dark" : "light";
    const theme = inverted ? opposite(baseTheme) : baseTheme;

    if (invertTheme) {
      portal.dataset.theme = opposite(theme);
    } else if (inverted || (themed && themed !== root)) {
      portal.dataset.theme = theme;
    }

    const choice = anchor.value?.closest<HTMLElement>("[data-choice]");
    if (choice && choice !== root) {
      portal.dataset.choice = choice.dataset.choice;
    }
  }

  return { anchorRef, portalRef };
}
