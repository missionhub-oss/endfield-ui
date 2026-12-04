/*
 * Texture 的行为测试：装饰语义、三种底纹、位置可被覆盖。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Texture from "./Texture.vue";

describe("Texture", () => {
  it("是一层对读屏隐藏、不挡点击的装饰", () => {
    const wrapper = mount(Texture);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("ef-texture");
    expect(wrapper.classes()).toContain("ef-texture--dots");
    expect(wrapper.attributes("data-variant")).toBe("dots");
  });

  it("三种底纹各用一条修饰类", async () => {
    const wrapper = mount(Texture);
    await wrapper.setProps({ variant: "grid" });
    expect(wrapper.classes()).toContain("ef-texture--grid");
    expect(wrapper.classes()).not.toContain("ef-texture--dots");

    await wrapper.setProps({ variant: "contour" });
    expect(wrapper.classes()).toContain("ef-texture--contour");
  });

  it("位置与尺寸可以被 class / style 改掉", () => {
    const wrapper = mount(Texture, {
      attrs: { class: "relative h-40", style: "--dot-gap: 24px" },
    });
    expect(wrapper.classes()).toContain("relative");
    expect(wrapper.classes()).toContain("h-40");
    expect(wrapper.attributes("style")).toContain("--dot-gap: 24px");
  });
});
