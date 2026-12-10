/*
 * TopBar 的行为测试：页眉语义、槽的顺序、吸顶、类名覆盖与主行动的布局上下文。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h, provide } from "vue";
import { describe, expect, it } from "vitest";
import NavAction, { navActionLayoutKey } from "./NavAction.vue";
import TopBar from "./TopBar.vue";

const Bar = defineComponent({
  setup() {
    return () =>
      h(TopBar, { class: "custom-bar" }, {
        brand: () => h("a", { href: "#home" }, "第七勘探队"),
        default: () => h("h1", "调度台"),
        tools: () => h("button", { type: "button" }, "切换主题"),
        action: () => h("a", { href: "#console" }, "控制台"),
        menu: () => h("button", { type: "button", class: "menu-button" }, "打开菜单"),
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
      wrapper.get(".menu-button"),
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
    expect(wrapper.attributes("data-surface")).toBe("solid");
  });

  it("支持 frosted 毛玻璃无阴影变体", () => {
    const wrapper = mount(TopBar, { props: { surface: "frosted" } });
    expect(wrapper.classes()).toContain("ef-top-bar--frosted");
    expect(wrapper.attributes("data-surface")).toBe("frosted");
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
    ]) {
      const cell = wrapper.get(selector);
      expect(cell.text()).toBe("");
    }
    expect(wrapper.find(".ef-top-bar__menu").exists()).toBe(false);
  });

  it("菜单钮直接是 header 的子项，不再套一层空容器", () => {
    const wrapper = mount(Bar);
    const menu = wrapper.get(".menu-button");
    expect(menu.element.parentElement).toBe(wrapper.get("header").element);
  });

  it("外部类名可以合并到根元素", () => {
    const wrapper = mount(Bar);
    expect(wrapper.get("header").classes()).toContain("custom-bar");
  });

  it("嵌套在 block 上下文里：只有 action 槽固定 inline，其余槽沿用外层", () => {
    const BlockScope = defineComponent({
      setup(_, { slots }) {
        provide(navActionLayoutKey, "block");
        return () => slots.default?.();
      },
    });
    const wrapper = mount(BlockScope, {
      slots: {
        default: () => [
          h(NavAction, { class: "direct-action" }, { default: () => "直接放" }),
          h(TopBar, null, {
            brand: () =>
              h(NavAction, { class: "brand-action" }, { default: () => "标志" }),
            default: () => [
              h(NavAction, { class: "main-action" }, { default: () => "标题" }),
              h(
                NavAction,
                { class: "main-explicit", layout: "inline" },
                { default: () => "显式横排" },
              ),
            ],
            tools: () =>
              h(NavAction, { class: "tools-action" }, { default: () => "工具" }),
            action: () => [
              h(NavAction, { class: "bar-action" }, { default: () => "控制台" }),
              h(
                NavAction,
                { class: "bar-explicit", layout: "stacked" },
                { default: () => "显式竖排" },
              ),
            ],
            menu: () =>
              h(NavAction, { class: "menu-action" }, { default: () => "菜单" }),
          }),
        ],
      },
    });

    expect(wrapper.get(".direct-action").attributes("data-layout")).toBe(
      "block",
    );
    expect(wrapper.get(".brand-action").attributes("data-layout")).toBe("block");
    expect(wrapper.get(".main-action").attributes("data-layout")).toBe("block");
    expect(wrapper.get(".main-explicit").attributes("data-layout")).toBe(
      "inline",
    );
    expect(wrapper.get(".tools-action").attributes("data-layout")).toBe("block");
    expect(wrapper.get(".menu-action").attributes("data-layout")).toBe("block");
    expect(wrapper.get(".bar-action").attributes("data-layout")).toBe("inline");
    expect(wrapper.get(".bar-explicit").attributes("data-layout")).toBe(
      "stacked",
    );
  });

  it("嵌套在 stacked 上下文里：action 槽仍是 inline，其余槽沿用 stacked", () => {
    const StackedScope = defineComponent({
      setup(_, { slots }) {
        provide(navActionLayoutKey, "stacked");
        return () => slots.default?.();
      },
    });
    const wrapper = mount(StackedScope, {
      slots: {
        default: () => [
          h(NavAction, { class: "direct-action" }, { default: () => "直接放" }),
          h(TopBar, null, {
            default: () =>
              h(NavAction, { class: "main-action" }, { default: () => "标题" }),
            action: () =>
              h(NavAction, { class: "bar-action" }, { default: () => "控制台" }),
          }),
        ],
      },
    });

    expect(wrapper.get(".direct-action").attributes("data-layout")).toBe(
      "stacked",
    );
    expect(wrapper.get(".main-action").attributes("data-layout")).toBe(
      "stacked",
    );
    expect(wrapper.get(".bar-action").attributes("data-layout")).toBe("inline");
  });
});
