/*
 * 原生 Web 项目入口：把组件注册成 <ef-*> 自定义元素。
 *
 * 页面里：
 *   <link rel="stylesheet" href="endfield-ui/styles.css">
 *   <script type="module" src="endfield-ui/web.js"></script>
 *   <ef-button variant="action">前往游戏</ef-button>
 *   <ef-field label="代号" help="两到十二个字母。">
 *     <ef-input placeholder="例如 SEVENTH"></ef-input>
 *   </ef-field>
 *
 * 三条约定：
 *   1. 属性名用 kebab-case；对象/数组属性通过 JS 的 element.prop = ... 设置。
 *   2. 自定义元素使用 light DOM（不建 shadow root），所以全局 styles.css 能直接生效，
 *      浮层也能正常 Teleport 到 body。
 *   3. 事件是原生 CustomEvent，detail 里是组件 emit 的参数。
 *
 * 嵌套的组合组件（Tabs、Table 等）在 Vue 项目里最稳；原生项目里可以用，
 * 但跨元素的状态（例如 Tab 与 TabPanel 的配对）建议改用 Vue 入口或 mount()。
 */
import { defineCustomElement } from "vue";
import * as components from "./components";
import * as game from "./game/index";
import { isVueComponent } from "./lib/component";

/** 组件名 -> 自定义元素名：Button -> ef-button，TableRow -> ef-table-row。 */
export function toElementName(name: string, prefix = "ef"): string {
  return `${prefix}-${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;
}

/**
 * 一次性注册全部自定义元素。
 * 返回已注册的名字，方便在控制台核对。
 */
export function defineEndfieldElements(prefix = "ef"): string[] {
  if (typeof customElements === "undefined") return [];

  const registered: string[] = [];
  /* 索引里还有 helper / 常量；只把真正的组件注册成自定义元素 */
  const all: Record<string, unknown> = { ...components, ...game };

  /*
   * 每个自定义元素是独立的 Vue app，useId 会从 v-0 重新计数。
   * 给每个 app 一个唯一前缀，原生页面里多组 Field/Input 才不会撞 id。
   */
  let instance = 0;

  for (const [name, component] of Object.entries(all)) {
    if (!isVueComponent(component)) continue;
    const elementName = toElementName(name, prefix);
    if (customElements.get(elementName)) continue;
    customElements.define(
      elementName,
      defineCustomElement(component as never, {
        shadowRoot: false,
        configureApp(app) {
          /* 每个元素实例一个前缀，而不是每个组件类一个 */
          app.config.idPrefix = `ef-${++instance}`;
        },
      }),
    );
    registered.push(elementName);
  }
  return registered;
}

/**
 * 给不使用构建工具的项目用：把任意组件挂到一个 DOM 节点上。
 *
 *   import { mount } from "endfield-ui/web";
 *   const stop = mount(Button, document.querySelector("#save"), { variant: "action" });
 *
 * 需要更完整的插槽/响应式时，直接用 Vue 入口。
 */
export { mount } from "./web-mount";

defineEndfieldElements();

export { components, game };
