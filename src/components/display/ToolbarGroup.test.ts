/*
 * ToolbarGroup 的行为测试：根语义、方向继承、属性落点、禁用钩子、
 * 运行时 props 注册，以及 css:false 下看不到样式时的一条契约：
 * 默认布局在 @layer components 内。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineCustomElement, h, nextTick } from "vue";

enableAutoUnmount(afterEach);
import { withHostBridge } from "../../web-host";
import Toolbar from "./Toolbar.vue";
import ToolbarButton from "./ToolbarButton.vue";
import ToolbarGroup from "./ToolbarGroup.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查 */
const sfc = readFileSync(
  resolve(process.cwd(), "src/components/display/ToolbarGroup.vue"),
  "utf8",
);
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

describe("ToolbarGroup", () => {
  it("运行时 props 注册完整：名称必填、禁用默认关", () => {
    /* 编译器丢声明时这两个字段都会消失，props 永远是 undefined */
    const runtime = (
      ToolbarGroup as unknown as {
        props: Record<string, { required?: boolean; default?: unknown }>;
      }
    ).props;
    expect(runtime["aria-label"]?.required).toBe(true);
    expect(runtime.disabled?.default).toBe(false);
  });

  it("默认：读屏里的一组，横排，不带禁用钩子", () => {
    const wrapper = mount(ToolbarGroup, {
      props: { "aria-label": "单据" },
      slots: { default: () => "打印" },
    });

    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("单据");
    expect(wrapper.attributes("data-orientation")).toBe("horizontal");
    expect(wrapper.attributes("data-disabled")).toBeUndefined();
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        "ef-toolbar-group",
        "ef-toolbar-group--horizontal",
      ]),
    );
  });

  it("竖排：方向和稳定类跟着工具栏走", () => {
    const wrapper = mount(Toolbar, {
      attachTo: document.body,
      props: { ariaLabel: "地图工具", orientation: "vertical" },
      slots: {
        default: () =>
          h(ToolbarGroup, { "aria-label": "缩放" }, { default: () => "放大" }),
      },
    });

    const group = wrapper.find('[role="group"]');
    expect(group.attributes("data-orientation")).toBe("vertical");
    expect(group.classes()).toContain("ef-toolbar-group--vertical");
  });

  it("组禁用：组根标 data-disabled，组里的链接仍可点、可聚焦", async () => {
    const wrapper = mount(Toolbar, {
      attachTo: document.body,
      props: { ariaLabel: "工具" },
      slots: {
        default: () =>
          h(
            ToolbarGroup,
            { "aria-label": "单据", disabled: true },
            {
              default: () =>
                h(
                  ToolbarButton,
                  { href: "#archive" },
                  { default: () => "旧版入口" },
                ),
            },
          ),
      },
    });

    expect(wrapper.find('[role="group"]').attributes("data-disabled")).toBe("");

    /*
     * 参考的组禁用只作用于按钮与开关；链接这一侧由 ToolbarButton 判定。
     * 整条 Toolbar 禁用要不要连链接一起禁用是那个文件的语义，这里不锁定，
     * 免得把待修的相反行为写成基线。
     */
    const link = wrapper.find("a");
    expect(link.attributes("href")).toBe("#archive");
    expect(link.attributes("aria-disabled")).toBeUndefined();
    expect(link.attributes("data-disabled")).toBeUndefined();
    link.element.focus();
    expect(document.activeElement).toBe(link.element);
  });

  it("原生 div 属性落在组根上，组的名称和状态不受影响", () => {
    const wrapper = mount(ToolbarGroup, {
      attrs: {
        "aria-label": "单据",
        id: "doc-group",
        class: "gap-4",
        style: "gap: 1rem",
        "data-testid": "doc-group",
      },
    });

    expect(wrapper.attributes("id")).toBe("doc-group");
    expect(wrapper.attributes("data-testid")).toBe("doc-group");
    expect(wrapper.attributes("aria-label")).toBe("单据");
    expect(wrapper.classes()).toContain("gap-4");
    expect(wrapper.attributes("style")).toContain("gap: 1rem");
  });

  it("默认布局在 @layer components 内：Tailwind 4 的 utilities 层能盖过", () => {
    const layer = style.indexOf("@layer components");
    expect(layer).toBeGreaterThan(-1);
    /*
     * 三条默认规则都必须留在层里；留在层外会按 Cascade Layers 优先于所有分层规则，
     * 使用方写的 gap-4 / flex-col 就永远改不动组布局。
     */
    for (const rule of [
      ":where(.ef-toolbar-group)",
      ":where(.ef-toolbar-group--horizontal)",
      ":where(.ef-toolbar-group--vertical)",
    ]) {
      expect(style.indexOf(rule)).toBeGreaterThan(layer);
    }
  });
});

/* 原生入口：父先子后注册，和 src/web.ts 同一条路径 */
let prefix = 0;

function define(tag: string, component: unknown) {
  if (customElements.get(tag)) return;
  customElements.define(
    tag,
    withHostBridge(
      defineCustomElement(component as never, {
        shadowRoot: false,
        configureApp(app) {
          app.config.idPrefix = `g${++prefix}`;
        },
      }),
    ),
  );
}

async function settle() {
  for (let i = 0; i < 12; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

afterEach(async () => {
  document.body.innerHTML = "";
  await settle();
});

describe("ToolbarGroup 原生入口", () => {
  it("组里的 ef-toolbar-button 能挂载，data-* / aria-* 保持原名", async () => {
    define("tbg-toolbar", Toolbar);
    define("tbg-toolbar-group", ToolbarGroup);
    define("tbg-toolbar-button", ToolbarButton);

    document.body.innerHTML = `
      <tbg-toolbar aria-label="原生工具">
        <tbg-toolbar-group aria-label="原生单据" data-testid="g" aria-describedby="help">
          <tbg-toolbar-button>打印</tbg-toolbar-button>
        </tbg-toolbar-group>
      </tbg-toolbar>
    `;
    await settle();

    const host = document.querySelector("tbg-toolbar-group")!;
    const group = host.querySelector<HTMLElement>('[role="group"]')!;
    expect(group.getAttribute("aria-label")).toBe("原生单据");
    expect(group.getAttribute("data-testid")).toBe("g");
    expect(group.getAttribute("aria-describedby")).toBe("help");
    /* 未修正时这里会是 datatestid / ariadescribedby */
    expect(group.hasAttribute("datatestid")).toBe(false);
    expect(group.hasAttribute("ariadescribedby")).toBe(false);

    /* 按钮不再是空壳：web-host 的整树 provides 桥接让 Reka 上下文到位 */
    const button = host.querySelector("button");
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain("打印");
  });
});
