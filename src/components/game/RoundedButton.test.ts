/*
 * RoundedButton 行为测试：渲染、点击、加载拦截、禁用、ARIA 合并与 classNames。
 * 悬停闪动是视觉，交给演示页人工看。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RoundedButton from "./RoundedButton.vue";

describe("RoundedButton", () => {
  it("渲染文字并转发点击", async () => {
    const wrapper = mount(RoundedButton, { slots: { default: "确认" } });
    expect(wrapper.text()).toContain("确认");
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("加载中标记 aria-busy 并拦住点击", async () => {
    const wrapper = mount(RoundedButton, {
      props: { loading: true },
      slots: { default: "提交中" },
    });
    expect(wrapper.attributes("aria-busy")).toBe("true");
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("禁用时使用原生 disabled", () => {
    const wrapper = mount(RoundedButton, { props: { disabled: true } });
    expect(wrapper.attributes("disabled")).toBeDefined();
  });

  it("default 变体与图标位置写到 data 属性", () => {
    const wrapper = mount(RoundedButton, {
      props: { variant: "default", iconPosition: "left" },
    });
    expect(wrapper.attributes("data-variant")).toBe("default");
    expect(wrapper.attributes("data-icon-position")).toBe("left");
  });

  it("loading 时 aria-busy / aria-disabled 压过调用方的 false", () => {
    const wrapper = mount(RoundedButton, {
      props: { loading: true },
      attrs: { "aria-busy": "false", "aria-disabled": "false" },
    });
    expect(wrapper.attributes("aria-busy")).toBe("true");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
  });

  it("classNames 支持字符串和按变体返回类的函数", async () => {
    const wrapper = mount(RoundedButton, {
      props: {
        classNames: {
          button: "custom-button",
          text: (isPrimary: boolean) =>
            isPrimary ? "text-primary" : "text-default",
        },
      },
      slots: { default: "确认" },
    });
    expect(wrapper.classes()).toContain("custom-button");
    expect(wrapper.find(".ef-rounded-button-text").classes()).toContain(
      "text-primary",
    );

    await wrapper.setProps({ variant: "default" });
    expect(wrapper.find(".ef-rounded-button-text").classes()).toContain(
      "text-default",
    );
  });
});
