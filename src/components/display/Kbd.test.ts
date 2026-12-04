import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Kbd from "./Kbd.vue";

describe("Kbd", () => {
  it("渲染成 <kbd>，默认 sm", () => {
    const wrapper = mount(Kbd, { slots: { default: "F" } });
    expect(wrapper.element.tagName).toBe("KBD");
    expect(wrapper.classes()).toContain("ef-kbd--sm");
  });

  it("两档尺寸", () => {
    const wrapper = mount(Kbd, {
      props: { size: "md" },
      slots: { default: "F" },
    });
    expect(wrapper.classes()).toContain("ef-kbd--md");
  });

  it("其余属性落在 <kbd> 上", () => {
    const wrapper = mount(Kbd, {
      slots: { default: "Enter" },
      attrs: { class: "ml-2", title: "确认", "aria-label": "确认键" },
    });
    expect(wrapper.classes()).toContain("ml-2");
    expect(wrapper.attributes("title")).toBe("确认");
    expect(wrapper.attributes("aria-label")).toBe("确认键");
  });
});
