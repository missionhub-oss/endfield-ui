/*
 * HeroBackdrop 的行为测试：纯装饰语义、图层开关与多实例渐变 ID 隔离。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import HeroBackdrop from "./HeroBackdrop.vue";

describe("HeroBackdrop", () => {
  it("默认渲染全部装饰层并固定 aria-hidden", () => {
    const wrapper = mount(HeroBackdrop);
    const root = wrapper.get(".ef-hero-backdrop");
    expect(root.attributes("aria-hidden")).toBe("true");
    expect(wrapper.find(".ef-hero-backdrop__contour").exists()).toBe(true);
    expect(wrapper.find(".ef-hero-backdrop__blueprint").exists()).toBe(true);
    expect(wrapper.find(".ef-hero-backdrop__ambient").exists()).toBe(true);
    expect(wrapper.find(".ef-hero-backdrop__strip").exists()).toBe(true);
  });

  it("可通过布尔属性按需关闭子图层", () => {
    const wrapper = mount(HeroBackdrop, {
      props: {
        contour: false,
        hatch: false,
        blueprint: false,
        ambient: false,
      },
    });
    expect(wrapper.find(".ef-hero-backdrop__contour").exists()).toBe(false);
    expect(wrapper.find(".ef-hero-backdrop__blueprint").exists()).toBe(false);
    expect(wrapper.find(".ef-hero-backdrop__ambient").exists()).toBe(false);
    expect(wrapper.find(".ef-hero-backdrop__strip").exists()).toBe(false);
  });

  it("多实例渲染时 SVG 渐变 ID 互不冲突", () => {
    const wrapper = mount({
      components: { HeroBackdrop },
      template: "<div><HeroBackdrop /><HeroBackdrop /></div>",
    });
    const gradients = wrapper.findAll("svg").map((svg) => svg.get("linearGradient").attributes("id"));
    expect(gradients).toHaveLength(2);
    expect(gradients[0]).toBeTruthy();
    expect(gradients[1]).toBeTruthy();
    expect(gradients[0]).not.toBe(gradients[1]);
  });
});
