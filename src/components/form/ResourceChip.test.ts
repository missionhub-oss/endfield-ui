/*
 * ResourceChip 的行为测试：数量、图标底托、读屏说明与尺寸。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import ResourceChip from "./ResourceChip.vue";

describe("ResourceChip", () => {
  it("渲染数量，有 label 时数字对读屏隐藏", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "燃料 1,280" },
      slots: { default: () => "1,280" },
    });
    expect(wrapper.text()).toContain("1,280");
    expect(wrapper.get(".ef-resource-chip__value").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-resource-chip__sr").text()).toBe("燃料 1,280");
  });

  it("没有 label 时数字正常读出来", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "12,480" },
    });
    expect(wrapper.get(".ef-resource-chip__value").attributes("aria-hidden")).toBeUndefined();
    expect(wrapper.find(".ef-resource-chip__sr").exists()).toBe(false);
  });

  it("图标放进左端圆形底托", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "矿样 64" },
      slots: {
        default: () => "64",
        icon: () => h("svg", { "data-icon": "ore" }),
      },
    });
    expect(wrapper.get(".ef-resource-chip__icon").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("[data-icon='ore']").exists()).toBe(true);
  });

  it("两档尺寸", () => {
    const small = mount(ResourceChip, {
      props: { size: "sm" },
      slots: { default: () => "1,280" },
    });
    expect(small.classes()).toContain("ef-resource-chip--sm");
    expect(small.attributes("data-size")).toBe("sm");
  });
});
