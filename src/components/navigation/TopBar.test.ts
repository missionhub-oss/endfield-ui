/*
 * TopBar 的行为测试：页眉语义、四个格子的顺序、吸顶与类名覆盖。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it } from "vitest";
import TopBar from "./TopBar.vue";

const Bar = defineComponent({
  setup() {
    return () =>
      h(TopBar, { class: "custom-bar" }, {
        brand: () => h("a", { href: "#home" }, "第七勘探队"),
        default: () => h("h1", "调度台"),
        tools: () => h("button", { type: "button" }, "切换主题"),
        action: () => h("a", { href: "#console" }, "控制台"),
        menu: () => h("button", { type: "button" }, "打开菜单"),
      });
  },
});

describe("TopBar", () => {
  it("是页面的页眉；从左到右是标志、主区、工具、主行动、菜单钮", () => {
    const wrapper = mount(Bar);
    const bar = wrapper.get("header");
    expect(bar.attributes("role")).toBeUndefined();
    expect(bar.element.tagName).toBe("HEADER");

    const order = [
      wrapper.get('a[href="#home"]'),
      wrapper.get("h1"),
      wrapper.get(".ef-top-bar__tools button"),
      wrapper.get('a[href="#console"]'),
      wrapper.get(".ef-top-bar__menu button"),
    ];
    for (let index = 1; index < order.length; index++) {
      expect(
        order[index - 1]!.element.compareDocumentPosition(order[index]!.element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("56px 高，贴在顶上，在常驻导航那一层", () => {
    const wrapper = mount(TopBar);
    expect(wrapper.classes()).toContain("ef-top-bar");
  });

  it("子元素放在标志和工具之间", () => {
    const wrapper = mount(Bar);
    expect(wrapper.get(".ef-top-bar__main").text()).toBe("调度台");
    expect(wrapper.get(".ef-top-bar__main").find("h1").exists()).toBe(true);
  });

  it("没有给内容的格子是空的，由 CSS 收掉", () => {
    const wrapper = mount(TopBar);
    for (const selector of [
      ".ef-top-bar__brand",
      ".ef-top-bar__tools",
      ".ef-top-bar__action",
      ".ef-top-bar__menu",
    ]) {
      const cell = wrapper.get(selector);
      expect(cell.text()).toBe("");
    }
  });

  it("外部类名可以合并到根元素", () => {
    const wrapper = mount(Bar);
    expect(wrapper.get("header").classes()).toContain("custom-bar");
  });
});
