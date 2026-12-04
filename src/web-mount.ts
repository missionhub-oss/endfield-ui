/*
 * 原生项目的最小挂载器：给一个组件、一个 DOM 节点、一份 props，渲染出来。
 * 这是 web 入口的逃生舱：遇到自定义元素表达不了的组合（插槽很复杂）时用它。
 */
import { createApp, h, type Component, type App } from "vue";

export function mount(
  component: Component,
  target: Element,
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): App {
  const app = createApp({
    render: () => h(component, props, slots),
  });
  app.mount(target);
  return app;
}
