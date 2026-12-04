/*
 * Radio 的行为测试：单独使用、属性落点、禁用与错误态。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Radio from "./Radio.vue";

describe("Radio", () => {
  it("渲染文字与圆点，属性落到里面的 input", () => {
    const wrapper = mount(Radio, {
      props: { value: "a", id: "solo", name: "answer", checked: true },
      attrs: { "aria-label": "选项甲" },
      slots: { default: () => "甲" },
    });
    const input = wrapper.get('input[type="radio"]');
    expect(wrapper.text()).toContain("甲");
    expect(input.attributes("id")).toBe("solo");
    expect(input.attributes("name")).toBe("answer");
    expect(input.attributes("aria-label")).toBe("选项甲");
    expect((input.element as HTMLInputElement).checked).toBe(true);
    expect(wrapper.find(".ef-radio__mark").exists()).toBe(true);
  });

  it("禁用与错误态", () => {
    const wrapper = mount(Radio, {
      props: { value: "a", disabled: true, invalid: true },
      slots: { default: () => "不可用" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("disabled")).toBeDefined();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(wrapper.classes()).toContain("is-disabled");
  });

  it("点击文字也能选中：label 包住 input", () => {
    const wrapper = mount(Radio, {
      props: { value: "a" },
      slots: { default: () => "甲" },
    });
    const input = wrapper.get("input");
    expect(wrapper.element.tagName).toBe("LABEL");
    expect(wrapper.get(".ef-radio__label").text()).toBe("甲");
    expect(input.element.closest("label")).toBe(wrapper.element);
  });
});
