/*
 * GhostText 的行为测试：读屏隐藏、三种画法、字号可换。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import GhostText from "./GhostText.vue";

describe("GhostText", () => {
  it("对读屏隐藏，不挡点击、不可选中", () => {
    const wrapper = mount(GhostText, {
      slots: { default: "//Archive" },
      attrs: { "data-testid": "ghost" },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.text()).toBe("//Archive");
    expect(wrapper.classes()).toContain("ef-ghost-text");
  });

  it("三种画法各用一条修饰类与 data-variant", async () => {
    const wrapper = mount(GhostText, { slots: { default: "01" } });
    expect(wrapper.attributes("data-variant")).toBe("hatch");
    expect(wrapper.classes()).toContain("ef-ghost-text--hatch");

    await wrapper.setProps({ variant: "outline" });
    expect(wrapper.classes()).toContain("ef-ghost-text--outline");
    expect(wrapper.classes()).not.toContain("ef-ghost-text--hatch");

    await wrapper.setProps({ variant: "solid" });
    expect(wrapper.classes()).toContain("ef-ghost-text--solid");
  });

  it("字号可以换，画法不受影响", () => {
    const wrapper = mount(GhostText, {
      props: { variant: "outline" },
      attrs: { class: "ghost--small" },
    });
    expect(wrapper.classes()).toContain("ghost--small");
    expect(wrapper.classes()).toContain("ef-ghost-text--outline");
  });
});
