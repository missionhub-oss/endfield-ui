/*
 * RecIndicator 的行为测试：文字、装饰隐藏、明灭开关。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RecIndicator from "./RecIndicator.vue";

describe("RecIndicator", () => {
  it("默认写 REC，文字可读", () => {
    const wrapper = mount(RecIndicator);
    expect(wrapper.find(".ef-rec-indicator__label").text()).toBe("REC");
    expect(wrapper.find(".ef-rec-indicator__label").attributes("aria-hidden")).toBeUndefined();
  });

  it("红点与方括号对读屏隐藏", () => {
    const wrapper = mount(RecIndicator);
    expect(wrapper.findAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it("红点默认明灭，可以关掉", async () => {
    const wrapper = mount(RecIndicator);
    expect(wrapper.find(".ef-rec-indicator__dot").classes()).toContain("is-blinking");

    await wrapper.setProps({ blink: false });
    expect(wrapper.find(".ef-rec-indicator__dot").classes()).not.toContain("is-blinking");
  });

  it("文字可以换成别的进行中状态", () => {
    const wrapper = mount(RecIndicator, { props: { label: "LIVE" } });
    expect(wrapper.text()).toContain("LIVE");
  });

  it("标签可以用插槽", () => {
    const wrapper = mount(RecIndicator, { slots: { default: "<b>ON AIR</b>" } });
    expect(wrapper.find("b").text()).toBe("ON AIR");
  });
});
