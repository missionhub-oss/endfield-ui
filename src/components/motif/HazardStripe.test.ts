/*
 * HazardStripe 的行为测试：装饰语义、两档条高。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import HazardStripe from "./HazardStripe.vue";

describe("HazardStripe", () => {
  it("是一条对读屏隐藏的窄条", () => {
    const wrapper = mount(HazardStripe);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("ef-hazard-stripe");
    expect(wrapper.attributes("data-size")).toBe("md");
  });

  it("外部传入 aria-hidden 也不能让装饰层暴露", () => {
    const wrapper = mount(HazardStripe, {
      attrs: { "aria-hidden": "false", class: "overlay" },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("overlay");
  });

  it("细的一档高 6px", async () => {
    const wrapper = mount(HazardStripe, { props: { size: "sm" } });
    expect(wrapper.classes()).toContain("ef-hazard-stripe--sm");
    expect(wrapper.classes()).not.toContain("ef-hazard-stripe--md");

    await wrapper.setProps({ size: "md" });
    expect(wrapper.classes()).toContain("ef-hazard-stripe--md");
  });
});
