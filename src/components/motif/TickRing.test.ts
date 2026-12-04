/*
 * TickRing 的行为测试：装饰圆环、直径、刻度根数、旋转、主体。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import TickRing from "./TickRing.vue";

describe("TickRing", () => {
  it("圆环是装饰，主体照常渲染", () => {
    const wrapper = mount(TickRing, { slots: { default: "<span>主体</span>" } });
    const svg = wrapper.find("svg");
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(wrapper.find(".ef-tick-ring__body").text()).toBe("主体");
  });

  it("直径默认 240，可以传数字或长度", async () => {
    const wrapper = mount(TickRing);
    expect(wrapper.element.style.width).toBe("240px");

    await wrapper.setProps({ size: "100%" });
    expect(wrapper.element.style.width).toBe("100%");
  });

  it("刻度根数决定 pathLength", async () => {
    const wrapper = mount(TickRing);
    const tick = () => wrapper.find("[data-ticks]");
    expect(tick().attributes("data-ticks")).toBe("40");
    expect(tick().element.getAttribute("pathLength")).toBe("400");

    await wrapper.setProps({ ticks: 60 });
    expect(tick().attributes("data-ticks")).toBe("60");
    expect(tick().element.getAttribute("pathLength")).toBe("600");
  });

  it("spin 打开后圆环慢速旋转", async () => {
    const wrapper = mount(TickRing);
    expect(wrapper.find("svg").classes()).not.toContain("is-spinning");

    await wrapper.setProps({ spin: true });
    expect(wrapper.find("svg").classes()).toContain("is-spinning");
  });
});
