import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Kbd from "./Kbd.vue";

describe("Kbd", () => {
  it("渲染 kbd 并按尺寸取高度", () => {
    const wrapper = mount(Kbd, {
      props: { size: "md" },
      slots: { default: "Enter" },
    });
    expect(wrapper.element.tagName).toBe("KBD");
    expect(wrapper.classes()).toContain("ef-kbd--md");
  });
});
