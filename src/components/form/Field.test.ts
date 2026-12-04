import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Field from "./Field.vue";

describe("Field", () => {
  it("把标签、帮助、错误和控件关联起来", () => {
    const wrapper = mount(Field, {
      props: { label: "代号", help: "两到十二个字母。", error: "太短了。" },
      slots: { default: () => null },
      attachTo: document.body,
    });
    const label = wrapper.find("label");
    const help = wrapper.find(".ef-field__help");
    const error = wrapper.find(".ef-field__error");
    expect(label.exists()).toBe(true);
    expect(help.text()).toContain("两到十二个字母。");
    expect(error.text()).toContain("太短了。");
    expect(wrapper.attributes("data-invalid")).toBeDefined();
  });

  it("成组时渲染 fieldset 与 legend", () => {
    const wrapper = mount(Field, {
      props: { label: "通知方式", group: true },
      slots: { default: () => null },
    });
    expect(wrapper.element.tagName).toBe("FIELDSET");
    expect(wrapper.find("legend").text()).toContain("通知方式");
  });
});
