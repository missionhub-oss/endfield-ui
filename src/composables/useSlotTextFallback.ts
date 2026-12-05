/*
 * 原生自定义元素下的“属性回退插槽”。
 *
 * Vue CE 的插槽是运行时重投的：组件首帧 $slots 永远是空的，宿主真正的
 * 子节点在 instance.ce._slots 里。像 PanelHeader 的标题这种“内容默认在
 * 默认插槽、也可以写成属性”的组件，原生页面上最自然的写法是
 * `<ef-panel-header title="标题"></ef-panel-header>`——但 title 又被
 * web-host 的 HOST_ONLY_ATTRS 挡在宿主上（防双层原生 tooltip）。
 *
 * 这里给一条明确的回退链：默认插槽有内容用插槽；没有内容、宿主义 title
 * 属性时把 title 当文字用。Vue 入口完全不走到这条路径。
 */
import { computed, getCurrentInstance, type ComputedRef } from "vue";

/** 宿主元素（原生自定义元素的宿主；Vue 入口为 undefined）。 */
export function useCustomElementHost(): Element | null {
  const instance = getCurrentInstance() as
    | { isCE?: boolean; ce?: Element | null }
    | null;
  if (!instance?.isCE) return null;
  return instance.ce ?? null;
}

/**
 * 默认插槽的文字回退：插槽为空时读宿主的 title 属性。
 * 只认原生入口；Vue 入口返回 undefined，插槽语义不变。
 */
export function useSlotTextFallback(): ComputedRef<string | undefined> {
  const host = useCustomElementHost();
  return computed(() => {
    if (!host) return undefined;
    /* 宿主的 title 属性还在（web-host 不把它抄进 _props） */
    const text = host.getAttribute("title");
    return text !== null && text !== "" ? text : undefined;
  });
}
