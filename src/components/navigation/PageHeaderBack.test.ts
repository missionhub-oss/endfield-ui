/*
 * PageHeaderBack 行为测试：按钮 / 链接 / 禁用 / 路由链接。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import PageHeaderBack from "./PageHeaderBack.vue";

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

describe("PageHeaderBack", () => {
  it("默认是一个名为「返回」的按钮，点了触发点击", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PageHeaderBack, { props: { onClick } });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-label")).toBe("返回");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("按钮形态固定为 button，传 submit 也不会提交表单", () => {
    const wrapper = mount(PageHeaderBack, {
      props: { type: "submit" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
  });

  it("aria-label 换名称", () => {
    const wrapper = mount(PageHeaderBack, {
      props: { ariaLabel: "返回档案" },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe("返回档案");
  });

  it("传了 href 就是链接", () => {
    const wrapper = mount(PageHeaderBack, {
      props: { href: "#archive", ariaLabel: "返回档案" },
    });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("#archive");
    expect(wrapper.attributes("aria-label")).toBe("返回档案");
  });

  it("as 换成路由库链接，to 透传过去", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(PageHeaderBack, { as: RouterLink, to: "/archive", ariaLabel: "返回档案" }),
    });
    const wrapper = mount(Host);
    expect(wrapper.get("a").attributes("href")).toBe("/archive");
    expect(wrapper.get("a").classes()).toContain("ef-page-header-back");
  });

  it("禁用的按钮点不动", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PageHeaderBack, {
      props: { disabled: true, onClick },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("禁用的链接去掉地址，仍然读得出是一个不可用的链接", async () => {
    const wrapper = mount(PageHeaderBack, {
      props: { href: "#archive", disabled: true },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    await link.trigger("click");
  });

  it("箭头只是画的，对读屏隐藏", () => {
    const wrapper = mount(PageHeaderBack);
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");
  });
});
