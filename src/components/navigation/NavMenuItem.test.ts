/*
 * NavMenuItem 行为测试：链接 / 按钮 / 禁用、当前项、图标槽、路由链接。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import { Lock } from "../../icons/Lock";
import NavMenuItem from "./NavMenuItem.vue";

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

describe("NavMenuItem", () => {
  it("当前栏目：整条链接、aria-current、加粗与左缘竖条", () => {
    const wrapper = mount(NavMenuItem, {
      props: { href: "#archive", current: true },
      slots: {
        default: "档案",
        icon: () => h(Lock),
      },
    });

    expect(wrapper.element.tagName).toBe("LI");
    expect(wrapper.classes()).toContain("ef-nav-menu-item");
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("#archive");
    expect(link.attributes("aria-current")).toBe("page");
    expect(link.classes()).toContain("is-current");
    expect(wrapper.find(".ef-nav-menu-item__icon svg").exists()).toBe(true);
    expect(wrapper.find(".ef-nav-menu-item__divider").exists()).toBe(true);
  });

  it("按钮形态：点击发出 click", async () => {
    const wrapper = mount(NavMenuItem, {
      slots: { default: "切换语言" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("禁用的链接：去掉地址、标 aria-disabled，点了不发事件", async () => {
    const wrapper = mount(NavMenuItem, {
      props: { href: "#settings", disabled: true },
      slots: { default: "设置" },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    await link.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("class 留在 <li> 上，其余属性交给可点的元素", () => {
    const wrapper = mount(NavMenuItem, {
      attrs: { class: "order-first", "data-testid": "item" },
      props: { href: "#overview" },
      slots: { default: "总览" },
    });
    expect(wrapper.classes()).toContain("order-first");
    expect(wrapper.attributes("data-testid")).toBeUndefined();
    expect(wrapper.get("a").attributes("data-testid")).toBe("item");
  });

  it("as：交给路由库的链接组件，to 透传到链接上", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(NavMenuItem, { as: RouterLink, to: "/archive" }, () => "档案"),
    });
    const wrapper = mount(Host);
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/archive");
    expect(link.attributes("aria-current")).toBeUndefined();
  });
});
