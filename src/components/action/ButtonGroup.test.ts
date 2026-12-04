import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ButtonGroup from "./ButtonGroup.vue";

describe("ButtonGroup", () => {
  it("是带名称的分组，attrs 透传到根节点", () => {
    const wrapper = mount(ButtonGroup, {
      attrs: { "aria-label": "表单操作" },
      slots: { default: "<button>取消</button><button>确认</button>" },
    });
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("表单操作");
    expect(wrapper.findAll("button")).toHaveLength(2);
  });

  it("默认横排、靠右、间距 12px", () => {
    const wrapper = mount(ButtonGroup);
    expect(wrapper.attributes("data-orientation")).toBe("horizontal");
    expect(wrapper.classes()).toContain("ef-button-group--horizontal");
    expect(wrapper.classes()).toContain("ef-button-group--align-end");
    expect(wrapper.classes()).toContain("ef-button-group--gap-md");
  });

  it("对齐与间距可以换", () => {
    const wrapper = mount(ButtonGroup, {
      props: { align: "between", gap: "sm" },
    });
    expect(wrapper.classes()).toContain("ef-button-group--align-between");
    expect(wrapper.classes()).toContain("ef-button-group--gap-sm");
    expect(wrapper.classes()).not.toContain("ef-button-group--gap-md");
  });

  it("竖排时按钮等宽，且不套用横排对齐", () => {
    const wrapper = mount(ButtonGroup, {
      props: { orientation: "vertical", align: "between" },
    });
    expect(wrapper.attributes("data-orientation")).toBe("vertical");
    expect(wrapper.classes()).toContain("ef-button-group--vertical");
    expect(wrapper.classes()).not.toContain("ef-button-group--align-between");
  });
});
