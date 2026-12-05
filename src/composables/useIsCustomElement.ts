/*
 * 原生自定义元素判断。
 *
 * defineCustomElement 会把组件的 emit 改成在宿主上派发同名 CustomEvent；
 * 内层元素的原生事件又会照常冒泡到宿主。两者同名时，宿主的监听器会跑两次
 * （后退两页、埋点双计、切页两次）。
 *
 * 组件在 handleClick 里用这个值：自定义元素下不再手动 emit，交给原生冒泡。
 * Vue 入口里 isCE 不存在，行为不变。
 */
import { getCurrentInstance } from "vue";

export function useIsCustomElement(): boolean {
  const instance = getCurrentInstance() as unknown as
    | { isCE?: boolean }
    | null;
  return Boolean(instance?.isCE);
}
