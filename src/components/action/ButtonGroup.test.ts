import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ButtonGroup from "./ButtonGroup.vue";

describe("ButtonGroup", () => {
  it("按方向、对齐、间距输出类名", () => {
    const wrapper = mount(ButtonGroup, {
      props: { orientation: "vertical", align: "between", gap: "sm" },
    });
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.classes()).toContain("ef-button-group--vertical");
    expect(wrapper.classes()).toContain("ef-button-group--align-between");
    expect(wrapper.classes()).toContain("ef-button-group--gap-sm");
  });
});
