import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import IconButton from "./IconButton.vue";

describe("IconButton", () => {
  it("输出 aria-label 与 aria-pressed", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "加粗", pressed: true },
    });
    expect(wrapper.attributes("aria-label")).toBe("加粗");
    expect(wrapper.attributes("aria-pressed")).toBe("true");
    expect(wrapper.classes()).toContain("is-pressed");
  });

  it("不是开关时不输出 aria-pressed", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
    });
    expect(wrapper.attributes("aria-pressed")).toBeUndefined();
  });

  it("禁用时不可点击", async () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭", disabled: true },
    });
    expect(wrapper.attributes("disabled")).toBeDefined();
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });
});
