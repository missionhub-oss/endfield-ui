/*
 * Panel 的行为测试：标题层级、标题带主题、描边开关、属性行的 dl / dt / dd 语义，
 * 以及默认描边在 SFC 里的优先级契约。
 * 视觉由演示页与像素审查负责；这里只保证结构、状态和会被构建顺序影响的样式声明不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineCustomElement, h, nextTick } from "vue";
import type { PanelProps } from "../../types/props";
import Panel from "./Panel.vue";
import PanelBody from "./PanelBody.vue";
import PanelHeader from "./PanelHeader.vue";
import PanelRow from "./PanelRow.vue";
import PanelRows from "./PanelRows.vue";
/* css: false 时样式不进 DOM，默认描边契约直接锁在 SFC 上 */
import source from "./Panel.vue?raw";
import demoSource from "./Panel.demo.vue?raw";

describe("Panel", () => {
  it("标题默认是 h3，level 可改", () => {
    const wrapper = mount(Panel, {
      slots: {
        default: () => h(PanelHeader, null, { default: () => "基础属性" }),
      },
    });
    expect(wrapper.find("h3").text()).toBe("基础属性");

    const large = mount(Panel, {
      slots: {
        default: () =>
          h(PanelHeader, { level: 2 }, { default: () => "基础属性" }),
      },
    });
    expect(large.find("h2").exists()).toBe(true);
  });

  it("extra 渲染在标题旁，且不进入标题文字", () => {
    const wrapper = mount(Panel, {
      slots: {
        default: () =>
          h(PanelHeader, { extra: "4 项" }, { default: () => "基础属性" }),
      },
    });
    expect(wrapper.find("h3").text()).toBe("基础属性");
    expect(wrapper.text()).toContain("4 项");
  });

  it("band 标题带是一个反转主题；line 不是，也没有左端竖条", () => {
    const band = mount(PanelHeader, {
      slots: { default: () => "基础属性" },
    });
    expect(band.attributes("data-theme")).toBe("inverse");
    expect(band.find("[aria-hidden='true']").exists()).toBe(true);

    const line = mount(PanelHeader, {
      props: { variant: "line" },
      slots: { default: () => "基础属性" },
    });
    expect(line.attributes("data-theme")).toBeUndefined();
    expect(line.find("[aria-hidden='true']").exists()).toBe(false);
  });

  it("bordered=false 去掉描边", () => {
    const wrapper = mount(Panel, {
      props: { bordered: false },
      slots: { default: () => h(PanelBody, null, { default: () => "内容" }) },
    });
    expect(wrapper.classes()).not.toContain("ef-panel--bordered");
    expect(wrapper.attributes("data-bordered")).toBeUndefined();
  });

  it('原生属性形态 bordered="false" 同样去掉描边，裸属性仍是描边', () => {
    // 自定义元素的 HTML 属性永远是字符串：Boolean 只能表达“有/无”，
    // 所以 Panel 额外接受 "false"；空字符串与裸属性按 HTML 语义视为开启。
    const off = mount(Panel, { props: { bordered: "false" } });
    expect(off.classes()).not.toContain("ef-panel--bordered");
    expect(off.attributes("data-bordered")).toBeUndefined();

    const on = mount(Panel, { props: { bordered: "" } });
    expect(on.classes()).toContain("ef-panel--bordered");
    expect(on.attributes("data-bordered")).toBe("");
  });

  it('原生 <ef-panel bordered="false"> 走自定义元素属性桥也关闭描边', async () => {
    const tag = "ef-panel-r3-probe";
    if (!customElements.get(tag)) {
      customElements.define(tag, defineCustomElement(Panel, { shadowRoot: false }));
    }
    const host = document.createElement(tag);
    host.setAttribute("bordered", "false");
    document.body.append(host);
    await nextTick();
    await nextTick();

    const root = host.querySelector(".ef-panel");
    expect(root).not.toBeNull();
    expect(root!.classList.contains("ef-panel--bordered")).toBe(false);
    expect(root!.hasAttribute("data-bordered")).toBe(false);
    host.remove();
  });

  it("底色走 --ef-panel-bg，且默认规则不会被元素选择器压过", () => {
    // 参考的 bg-surface-raised / text-ink 是普通 utility class（0,1,0）；
    // 变量给分层 CSS / 样式表顺序留稳定的覆盖入口。
    expect(source).toMatch(
      /:global\(\.ef-panel\)\s*\{[^}]*background:\s*var\(--ef-panel-bg,\s*var\(--ef-surface-raised\)\)/,
    );
    expect(source).toMatch(/:global\(:where\(ef-panel\)\)\s*\{[^}]*display:\s*block/);
  });

  it("默认描边保留，且规则不会被后置的全局 reset 抹掉", () => {
    const wrapper = mount(Panel, {
      slots: { default: () => h(PanelBody, null, { default: () => "内容" }) },
    });
    expect(wrapper.classes()).toContain("ef-panel--bordered");
    expect(wrapper.attributes("data-bordered")).toBe("");

    // 构建产物里组件 CSS 排在 reset 之前；描边若落进 :where（0 特异性），
    // 会被 `* { border: 0 solid }` 清掉。锁住非零特异性的规则与线条令牌。
    expect(source).not.toMatch(/:where\(\.ef-panel--bordered\)/);
    expect(source).toMatch(
      /:global\(\.ef-panel--bordered\)\s*\{[^}]*border:\s*var\(--ef-panel-border,\s*1px solid var\(--ef-line\)\)/,
    );
  });

  it("公开 Props 类型包含原生 div 属性", () => {
    // PanelProps / $props 漏掉原生属性时，这两句无法通过类型检查。
    const props = {
      bordered: false,
      id: "panel",
      role: "region",
      "aria-label": "测绘",
      "data-testid": "panel",
    } satisfies PanelProps;
    const instanceProps = {
      id: "panel",
      role: "region",
      "aria-label": "测绘",
      "data-testid": "panel",
    } satisfies InstanceType<typeof Panel>["$props"];
    expect(props.id).toBe(instanceProps.id);
  });

  it("原生属性落到根节点", () => {
    const wrapper = mount(Panel, {
      attrs: { id: "panel", role: "region", "aria-label": "测绘" },
    });
    expect(wrapper.attributes("id")).toBe("panel");
    expect(wrapper.attributes("role")).toBe("region");
    expect(wrapper.attributes("aria-label")).toBe("测绘");
  });

  it("属性行输出 dl / dt / dd 语义", () => {
    const wrapper = mount(Panel, {
      slots: {
        default: () =>
          h(PanelRows, null, {
            default: () => [
              h(PanelRow, { label: "生命值" }, { default: () => "5,495" }),
              h(PanelRow, { label: "攻击力" }, { default: () => "312" }),
            ],
          }),
      },
    });
    expect(wrapper.find("dt").text()).toBe("生命值");
    expect(wrapper.findAll("dd")[0]!.text()).toBe("5,495");
    expect(wrapper.find("dt").element.closest("dl")).not.toBeNull();
  });

  it("演示的更多操作使用三块小方块，不再用 Menu 三横线", () => {
    expect(demoSource).toContain('createIcon("MoreIcon"');
    expect(demoSource).toContain(
      "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z",
    );
    expect(demoSource).not.toContain('from "../../icons/Menu"');
  });
});
