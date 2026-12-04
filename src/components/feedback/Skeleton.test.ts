/*
 * Skeleton 的行为测试：对读屏隐藏、形状、行数与明度往返。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Skeleton from "./Skeleton.vue";

describe("Skeleton", () => {
  it("对辅助技术隐藏，默认是大色块", () => {
    const wrapper = mount(Skeleton);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-variant")).toBe("block");
    expect(wrapper.classes()).toContain("ef-skeleton--block");
  });

  it("默认不动，pulse 时才有明度往返", async () => {
    const wrapper = mount(Skeleton);
    expect(wrapper.classes()).not.toContain("is-pulse");

    await wrapper.setProps({ pulse: true });
    expect(wrapper.classes()).toContain("is-pulse");
  });

  it("text 按行数渲染，末行短一截", () => {
    const wrapper = mount(Skeleton, { props: { variant: "text", lines: 4 } });
    const lines = wrapper.findAll(".ef-skeleton__line");
    expect(lines).toHaveLength(4);
    expect(lines[0]!.classes()).not.toContain("is-short");
    expect(lines[3]!.classes()).toContain("is-short");
  });

  it("只有一行时不缩短", () => {
    const wrapper = mount(Skeleton, { props: { variant: "text", lines: 1 } });
    expect(wrapper.findAll(".ef-skeleton__line")).toHaveLength(1);
    expect(wrapper.find(".ef-skeleton__line").classes()).not.toContain("is-short");
  });

  it("circle 是圆形的一档", () => {
    const wrapper = mount(Skeleton, { props: { variant: "circle" } });
    expect(wrapper.classes()).toContain("ef-skeleton--circle");
    expect(wrapper.findAll(".ef-skeleton__line")).toHaveLength(0);
  });
});
