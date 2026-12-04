/*
 * DashIndicator 行为测试：数量、当前项、名称与属性透传、越界夹回。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import DashIndicator from "./DashIndicator.vue";

describe("DashIndicator", () => {
  it("按数量画短横，只有当前一根带标记", () => {
    const wrapper = mount(DashIndicator, { props: { count: 5, index: 1 } });
    const dashes = wrapper.findAll(".ef-dash-indicator__dash");
    expect(dashes).toHaveLength(5);
    expect(wrapper.findAll("[data-current]")).toHaveLength(1);
    expect(dashes[1]!.attributes("data-current")).toBe("");
    expect(dashes[0]!.attributes("data-current")).toBeUndefined();
    expect(dashes[1]!.classes()).toContain("is-current");
  });

  it("默认名称说出第几项、共几项", () => {
    const wrapper = mount(DashIndicator, { props: { count: 5, index: 1 } });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("第 2 项，共 5 项");
  });

  it("名称可以换掉；role / aria-hidden 仍然透传", () => {
    const wrapper = mount(DashIndicator, {
      props: { count: 3, index: 0 },
      attrs: {
        role: "presentation",
        "aria-label": "1 of 3",
        "aria-hidden": "true",
      },
    });
    expect(wrapper.attributes("role")).toBe("presentation");
    expect(wrapper.attributes("aria-label")).toBe("1 of 3");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
  });

  it("越界的 index 被夹回范围内", async () => {
    const wrapper = mount(DashIndicator, { props: { count: 3, index: 9 } });
    expect(
      wrapper.findAll(".ef-dash-indicator__dash")[2]!.attributes("data-current"),
    ).toBe("");

    await wrapper.setProps({ index: -2 });
    expect(
      wrapper.findAll(".ef-dash-indicator__dash")[0]!.attributes("data-current"),
    ).toBe("");
  });

  it("count 为 0 时一根都不画", () => {
    const wrapper = mount(DashIndicator, { props: { count: 0, index: 0 } });
    expect(wrapper.findAll(".ef-dash-indicator__dash")).toHaveLength(0);
  });
});
