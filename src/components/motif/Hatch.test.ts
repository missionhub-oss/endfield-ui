/*
 * Hatch 的行为测试：装饰语义、三档密度。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Hatch from "./Hatch.vue";

describe("Hatch", () => {
  it("是一块对读屏隐藏的装饰", () => {
    const wrapper = mount(Hatch, { attrs: { class: "h-12 bg-surface-muted" } });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("ef-hatch");
    expect(wrapper.classes()).toContain("h-12");
    expect(wrapper.classes()).toContain("bg-surface-muted");
  });

  it("三档粗细", async () => {
    const wrapper = mount(Hatch);
    expect(wrapper.attributes("data-density")).toBe("bold");
    expect(wrapper.classes()).toContain("ef-hatch--bold");

    await wrapper.setProps({ density: "mid" });
    expect(wrapper.classes()).toContain("ef-hatch--mid");
    expect(wrapper.classes()).not.toContain("ef-hatch--bold");

    await wrapper.setProps({ density: "fine" });
    expect(wrapper.classes()).toContain("ef-hatch--fine");
  });
});
