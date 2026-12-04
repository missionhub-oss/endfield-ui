/*
 * RoundedButton 行为测试：渲染、点击、加载拦截、禁用。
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
});
