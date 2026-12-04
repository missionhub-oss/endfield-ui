import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Tag from "./Tag.vue";

describe("Tag", () => {
  it("按变体、尺寸、数字与标记输出状态", () => {
    const wrapper = mount(Tag, {
      props: { variant: "accent", size: "sm", numeric: true, marked: true },
      slots: { default: "NEW" },
    });
    expect(wrapper.text()).toBe("NEW");
    expect(wrapper.attributes("data-variant")).toBe("accent");
    expect(wrapper.classes()).toContain("ef-tag--accent");
    expect(wrapper.classes()).toContain("ef-tag--sm");
    expect(wrapper.classes()).toContain("ef-tag--numeric");
    expect(wrapper.classes()).toContain("ef-tag--marked");
  });
});
