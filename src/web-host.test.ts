/*
 * 原生入口的宿主策略测试。
 *
 * 覆盖四件事：
 *   1. 注册顺序：父先子后，静态 HTML 里子元素不再先于父元素升级
 *   2. 宿主盒：块级组件 block、结构件 contents、装饰件 pointer-events:none
 *   3. 上下文桥：父自定义元素整棵树里的 provide 能被子元素拿到
 *   4. 宿主属性：id 只落一次，不被内层复制
 *
 * 只跑这个文件：npx vitest run src/web-host.test.ts
 */
import { defineCustomElement, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import Accordion from "./components/display/Accordion.vue";
import AccordionItem from "./components/display/AccordionItem.vue";
import Tabs from "./components/display/Tabs.vue";
import TabList from "./components/display/TabList.vue";
import Tab from "./components/display/Tab.vue";
import TabPanel from "./components/display/TabPanel.vue";
import Panel from "./components/display/Panel.vue";
import TableRow from "./components/display/TableRow.vue";
import Input from "./components/form/Input.vue";
import Field from "./components/form/Field.vue";
import Hatch from "./components/motif/Hatch.vue";
import Button from "./components/action/Button.vue";
import { installFieldBridge } from "./web-field";
import {
  hostStyleText,
  installHostStyles,
  registrationOrder,
  withHostBridge,
} from "./web-host";

installFieldBridge();
/* 宿主样式由 web.ts 在注册时注入；测试里同样先装一份 */
installHostStyles("ef");

let prefix = 0;

/* 和 src/web.ts 一样注册，只是不触发整包自动注册 */
function define(tag: string, component: unknown) {
  if (customElements.get(tag)) return;
  customElements.define(
    tag,
    withHostBridge(
      defineCustomElement(component as never, {
        shadowRoot: false,
        configureApp(app) {
          app.config.idPrefix = `h${++prefix}`;
        },
      }),
    ),
  );
}

/** 按 web.ts 的同一套顺序注册一组组件。 */
function defineAll(entries: Array<[string, unknown]>) {
  for (const { name, component } of registrationOrder(
    entries.map(([name, component]) => ({ name, component })),
  )) {
    define(
      `ef-${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`,
      component,
    );
  }
}

async function settle() {
  for (let i = 0; i < 10; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

afterEach(async () => {
  for (const host of Array.from(document.body.children)) {
    host.remove();
  }
  await settle();
  document.body.innerHTML = "";
  await settle();
});

describe("registration order", () => {
  it("父组件排在子组件前面", () => {
    const order = registrationOrder([
      { name: "AccordionItem" },
      { name: "Tooltip" },
      { name: "Accordion" },
      { name: "TabPanel" },
      { name: "Tabs" },
      { name: "Field" },
      { name: "Input" },
    ]).map((entry) => entry.name);

    expect(order.indexOf("Field")).toBeLessThan(order.indexOf("Input"));
    expect(order.indexOf("Accordion")).toBeLessThan(order.indexOf("AccordionItem"));
    expect(order.indexOf("Tabs")).toBeLessThan(order.indexOf("TabPanel"));
    expect(order.indexOf("Tooltip")).toBeLessThan(order.indexOf("Accordion"));
  });

  it("同深度的组件保持原来的字母序", () => {
    const order = registrationOrder([
      { name: "Avatar" },
      { name: "Badge" },
      { name: "Button" },
    ]).map((entry) => entry.name);
    expect(order).toEqual(["Avatar", "Badge", "Button"]);
  });
});

describe("host style rules", () => {
  it("块级组件 block、结构件 contents、装饰件不接鼠标", () => {
    const css = hostStyleText("ef");
    expect(css).toContain("ef-panel { display: block; }");
    expect(css).toContain("ef-table-row { display: contents; }");
    expect(css).toContain("ef-hatch { pointer-events: none; }");
    /* 行内组件不改：Button 保持浏览器默认 */
    expect(css).not.toContain("ef-button { display:");
  });

  it("只插一份样式；重复调用不会堆叠", () => {
    installHostStyles("zz");
    installHostStyles("zz");
    const styles = document.head.querySelectorAll('style[data-ef-host-style="zz"]');
    expect(styles).toHaveLength(1);
    styles.forEach((style) => style.remove());
  });
});

describe("native host", () => {
  it("宿主不用内联样式，使用方 class 能覆盖", async () => {
    define("ef-panel", Panel);
    document.body.innerHTML = `<ef-panel><p>正文</p></ef-panel>`;
    await settle();
    const host = document.querySelector("ef-panel") as HTMLElement;
    expect(host.style.display).toBe("");
  });

  it("上下文桥：ef-accordion 的 Reka provider 传进 ef-accordion-item", async () => {
    /* 按 web.ts 的顺序注册：父先子后 */
    defineAll([
      ["Accordion", Accordion],
      ["AccordionItem", AccordionItem],
    ]);
    document.body.innerHTML = `
      <ef-accordion>
        <ef-accordion-item value="route" title="怎么改派路线">正文甲</ef-accordion-item>
      </ef-accordion>
    `;
    await settle();

    const item = document.querySelector("ef-accordion-item")!;
    /* 上下文没接上时 item 的 setup 会抛错，连标题按钮都没有 */
    expect(item.querySelector("button")).not.toBeNull();
    expect(item.textContent).toContain("怎么改派路线");
  });

  it("上下文桥：ef-tabs 的上下文传进 ef-tab 与 ef-tab-panel", async () => {
    defineAll([
      ["Tabs", Tabs],
      ["TabList", TabList],
      ["Tab", Tab],
      ["TabPanel", TabPanel],
    ]);
    document.body.innerHTML = `
      <ef-tabs default-value="one">
        <ef-tab-list><ef-tab value="one">一</ef-tab></ef-tab-list>
        <ef-tab-panel value="one">面板一</ef-tab-panel>
      </ef-tabs>
    `;
    await settle();

    const tab = document.querySelector("ef-tab")!;
    expect(tab.querySelector("[role='tab'], button")).not.toBeNull();
    expect(tab.textContent).toContain("一");
  });

  it("晚到的顶级 Field 也能接上，输入框拿到 label 的 for", async () => {
    define("ef-input", Input);
    document.body.innerHTML = `
      <ef-field label="站点" help="选最近的一站。"><ef-input></ef-input></ef-field>
    `;
    await settle();
    define("ef-field", Field);
    await settle();

    const field = document.querySelector("ef-field")!;
    const input = field.querySelector<HTMLInputElement>("input")!;
    const label = field.querySelector<HTMLLabelElement>(".ef-field__label")!;
    expect(input.id).toBe(label.htmlFor);
    expect(input.getAttribute("aria-describedby")).toBe(
      field.querySelector<HTMLElement>(".ef-field__help")!.id,
    );
  });

  it("宿主 id 只写一次，不复制到内层", async () => {
    define("ef-button", Button);
    document.body.innerHTML = `<ef-button id="save" variant="action">保存</ef-button>`;
    await settle();

    const host = document.querySelector("ef-button") as HTMLElement;
    expect(host.id).toBe("save");
    /* 宿主自己算一个；内层不该再抄一份，全文档只能命中一次 */
    expect(document.querySelectorAll("[id='save']")).toHaveLength(1);
  });

  it("data-* / 多词 aria-* 进内层时保持原名", async () => {
    define("ef-panel", Panel);
    document.body.innerHTML = `
      <ef-panel data-testid="probe" aria-labelledby="label-1"><span>x</span></ef-panel>
    `;
    await settle();

    const inner = document.querySelector("ef-panel .ef-panel") as HTMLElement;
    expect(inner.getAttribute("data-testid")).toBe("probe");
    expect(inner.getAttribute("aria-labelledby")).toBe("label-1");
    /* Vue 的 _setAttr 会 camelize，未修正时这里是 datatestid / arialabelledby */
    expect(inner.hasAttribute("datatestid")).toBe(false);
    expect(inner.hasAttribute("arialabelledby")).toBe(false);
  });

  it("title 留在宿主，内层不再多一个原生 tooltip", async () => {
    define("ef-panel", Panel);
    document.body.innerHTML = `<ef-panel title="宿主提示"><span>x</span></ef-panel>`;
    await settle();

    const host = document.querySelector("ef-panel") as HTMLElement;
    const inner = host.querySelector(".ef-panel") as HTMLElement;
    expect(host.getAttribute("title")).toBe("宿主提示");
    expect(inner.hasAttribute("title")).toBe(false);
  });

  it("装饰件宿主不挡点击", async () => {
    define("ef-hatch", Hatch);
    document.body.innerHTML = `<div id="under"><ef-hatch></ef-hatch></div>`;
    await settle();
    const host = document.querySelector("ef-hatch") as HTMLElement;
    expect(getComputedStyle(host).pointerEvents).toBe("none");
  });
});
