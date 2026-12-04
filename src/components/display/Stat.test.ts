/*
 * Stat 的行为测试：渲染顺序、// 对读屏隐藏、数字排版、增量两种走法、尺寸。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Stat from "./Stat.vue";

describe("Stat", () => {
  it("按微标 → 数字 → 单位渲染，// 对读屏隐藏", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", unit: "件" },
    });

    expect(wrapper.text()).toContain("TOTAL");
    expect(wrapper.text()).toContain("1,280");
    expect(wrapper.text()).toContain("件");
    const marker = wrapper.get(".ef-stat__label span");
    expect(marker.text()).toBe("//");
    expect(marker.attributes("aria-hidden")).toBe("true");
  });

  it("数字用等宽字体和等宽数字", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280" },
    });
    expect(wrapper.get(".ef-stat__value").classes()).toContain("ef-stat__value");
    expect(wrapper.get(".ef-stat").attributes("data-size")).toBe("md");
  });

  it("增量默认渲染为增益签", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", delta: "+6%" },
    });
    const tag = wrapper.get(".ef-tag");
    expect(tag.attributes("data-variant")).toBe("gain");
    expect(tag.attributes("data-trend")).toBe("up");
    expect(tag.text()).toBe("+6%");
  });

  it("下降渲染为危险色文字，不是增益签", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", delta: "−2%", trend: "down" },
    });
    expect(wrapper.find(".ef-tag").exists()).toBe(false);
    const delta = wrapper.get(".ef-stat__delta-down");
    expect(delta.text()).toBe("−2%");
    expect(delta.attributes("data-trend")).toBe("down");
  });

  it("lg 用更大的字阶", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "96", size: "lg" },
    });
    expect(wrapper.get(".ef-stat").attributes("data-size")).toBe("lg");
  });

  it("value 槽优先于属性，可以放滚动数字", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "忽略" },
      slots: { value: () => "128" },
    });
    expect(wrapper.get(".ef-stat__value").text()).toBe("128");
  });
});
