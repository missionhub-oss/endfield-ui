/*
 * CornerBrackets 的行为测试：渲染、可见性、档位。
 * 视觉由演示页与像素审查负责；这里只保证状态不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import CornerBrackets from "./CornerBrackets.vue";

describe("CornerBrackets", () => {
  it("默认画括号，内容照常渲染", () => {
    const wrapper = mount(CornerBrackets, {
      slots: { default: "内容" },
      attrs: { "data-testid": "box" },
    });
    expect(wrapper.text()).toContain("内容");
    expect(wrapper.classes()).toContain("ef-corner-brackets");
    expect(wrapper.attributes("data-visible")).toBe("");
    expect(wrapper.attributes("data-size")).toBe("sm");
  });

  it("visible 关掉后不标记可见，盒子还在", async () => {
    const wrapper = mount(CornerBrackets, {
      props: { visible: false },
      slots: { default: "内容" },
    });
    expect(wrapper.attributes("data-visible")).toBeUndefined();
    expect(wrapper.text()).toContain("内容");

    await wrapper.setProps({ visible: true });
    expect(wrapper.attributes("data-visible")).toBe("");
  });

  it("两档臂长", async () => {
    const wrapper = mount(CornerBrackets);
    expect(wrapper.classes()).toContain("ef-corner-brackets--sm");

    await wrapper.setProps({ size: "md" });
    expect(wrapper.classes()).toContain("ef-corner-brackets--md");
    expect(wrapper.attributes("data-size")).toBe("md");
  });
});
