import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Tag from "./Tag.vue";

describe("Tag", () => {
  it("默认 solid / md，不加数字与标记", () => {
    const wrapper = mount(Tag, { slots: { default: "PV" } });
    expect(wrapper.attributes("data-variant")).toBe("solid");
    expect(wrapper.attributes("data-marked")).toBeUndefined();
    expect(wrapper.classes()).toContain("ef-tag--solid");
    expect(wrapper.classes()).toContain("ef-tag--md");
    expect(wrapper.classes()).not.toContain("ef-tag--numeric");
    expect(wrapper.classes()).not.toContain("ef-tag--marked");
  });

  it("按变体、尺寸、数字与标记输出状态", () => {
    const wrapper = mount(Tag, {
      props: { variant: "accent", size: "sm", numeric: true, marked: true },
      slots: { default: "NEW" },
    });
    expect(wrapper.text()).toBe("NEW");
    expect(wrapper.attributes("data-variant")).toBe("accent");
    expect(wrapper.attributes("data-marked")).toBe("");
    expect(wrapper.classes()).toContain("ef-tag--accent");
    expect(wrapper.classes()).toContain("ef-tag--sm");
    expect(wrapper.classes()).toContain("ef-tag--numeric");
    expect(wrapper.classes()).toContain("ef-tag--marked");
  });

  it("数字带等宽字体类，标记可开可关", async () => {
    const wrapper = mount(Tag, { props: { numeric: true }, slots: { default: "042" } });
    expect(wrapper.classes()).toContain("ef-tag--numeric");
    expect(wrapper.attributes("data-marked")).toBeUndefined();

    await wrapper.setProps({ marked: true });
    expect(wrapper.attributes("data-marked")).toBe("");
    expect(wrapper.classes()).toContain("ef-tag--marked");

    await wrapper.setProps({ marked: false });
    expect(wrapper.attributes("data-marked")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("ef-tag--marked");
  });
});
