/*
 * Button 的行为测试：渲染、点击、禁用、加载、链接形态。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Button from "./Button.vue";

describe("Button", () => {
  it("渲染文字并响应点击", async () => {
    const wrapper = mount(Button, { slots: { default: "保存" } });
    expect(wrapper.text()).toContain("保存");
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("禁用时不再触发点击", async () => {
    const wrapper = mount(Button, { props: { disabled: true } });
    expect(wrapper.attributes("disabled")).toBeDefined();
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("加载中标记 aria-busy 并显示加载文字", () => {
    const wrapper = mount(Button, {
      props: { loading: true, loadingText: "保存中" },
      slots: { default: "保存" },
    });
    expect(wrapper.attributes("aria-busy")).toBe("true");
    expect(wrapper.text()).toContain("保存中");
  });

  it("有 href 时渲染成链接", () => {
    const wrapper = mount(Button, { props: { href: "/archive" } });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("/archive");
  });

  it("禁用的链接去掉地址，仍保留 link 角色", () => {
    const wrapper = mount(Button, { props: { href: "/archive", disabled: true } });
    expect(wrapper.attributes("href")).toBeUndefined();
    expect(wrapper.attributes("role")).toBe("link");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
  });
});
