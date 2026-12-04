/*
 * RegistrationStrip 的行为测试：三段色条、横竖朝向、rule 灰线。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RegistrationStrip from "./RegistrationStrip.vue";

describe("RegistrationStrip", () => {
  it("三段色条，整体对读屏隐藏", () => {
    const wrapper = mount(RegistrationStrip);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    const segments = wrapper.findAll(".ef-registration-strip__segment");
    expect(segments).toHaveLength(3);
    expect(segments[0]!.classes()).toContain("ef-registration-strip__segment--magenta");
    expect(segments[1]!.classes()).toContain("ef-registration-strip__segment--cyan");
    expect(segments[2]!.classes()).toContain("ef-registration-strip__segment--yellow");
  });

  it("rule 在横条后面接一段灰线并撑满容器", () => {
    const wrapper = mount(RegistrationStrip, { props: { rule: true } });
    expect(wrapper.findAll(".ef-registration-strip__segment")).toHaveLength(3);
    expect(wrapper.find(".ef-registration-strip__rule").exists()).toBe(true);
    expect(wrapper.classes()).toContain("ef-registration-strip--rule");
  });

  it("竖条是三段叠放，没有灰线", () => {
    const wrapper = mount(RegistrationStrip, {
      props: { orientation: "vertical", rule: true },
    });
    expect(wrapper.attributes("data-orientation")).toBe("vertical");
    expect(wrapper.classes()).toContain("ef-registration-strip--vertical");
    expect(wrapper.findAll(".ef-registration-strip__segment")).toHaveLength(3);
    expect(wrapper.find(".ef-registration-strip__rule").exists()).toBe(false);
  });
});
