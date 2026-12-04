/*
 * NavAction 行为测试：按钮 / 链接 / 禁用、三种摆法、自定义图标。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import NavAction from "./NavAction.vue";

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

describe("NavAction", () => {
  it("默认是一个按钮，三角和分隔线不进名称", async () => {
    const onClick = vi.fn();
    const wrapper = mount(NavAction, {
      props: { onClick },
      slots: { default: "前往控制台" },
    });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("data-layout")).toBe("inline");
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("传 href 是链接；禁用时去掉地址并保留 link 角色", async () => {
    const wrapper = mount(NavAction, {
      props: { href: "#console" },
      slots: { default: "前往控制台" },
    });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("#console");

    await wrapper.setProps({ disabled: true });
    expect(wrapper.attributes("href")).toBeUndefined();
    expect(wrapper.attributes("role")).toBe("link");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
  });

  it("三种摆法：block 通宽，stacked 竖排文字", async () => {
    const wrapper = mount(NavAction, {
      props: { layout: "block" },
      slots: { default: "前往控制台" },
    });
    expect(wrapper.attributes("data-layout")).toBe("block");
    expect(wrapper.classes()).toContain("ef-nav-action--block");

    await wrapper.setProps({ layout: "stacked" });
    expect(wrapper.classes()).toContain("ef-nav-action--stacked");
    expect(wrapper.get(".ef-nav-action__label").classes()).toContain(
      "ef-nav-action__label--stacked",
    );
  });

  it("icon 槽换掉默认的三角", () => {
    const wrapper = mount(NavAction, {
      slots: {
        default: "前往控制台",
        icon: () => h("svg", { "data-custom": "" }),
      },
    });
    expect(wrapper.find("[data-custom]").exists()).toBe(true);
    expect(wrapper.findAll("svg")).toHaveLength(1);
  });

  it("as：交给路由库的链接组件，to 透传到链接上", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(NavAction, { as: RouterLink, to: "/console" }, () => "前往控制台"),
    });
    const wrapper = mount(Host);
    expect(wrapper.get("a").attributes("href")).toBe("/console");
    expect(wrapper.get("a").classes()).toContain("ef-nav-action");
  });
});
