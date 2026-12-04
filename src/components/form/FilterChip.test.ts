/*
 * FilterChip 的行为测试：开关、受控、禁用、使用方拦截点击。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import FilterChip from "./FilterChip.vue";

describe("FilterChip", () => {
  it("是一个可以独立开关的按钮", async () => {
    const wrapper = mount(FilterChip, { slots: { default: () => "新闻" } });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("false");
    expect(button.attributes("data-selected")).toBeUndefined();

    await button.trigger("click");
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("data-selected")).toBe("");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([true]);
    expect(wrapper.emitted("selectedChange")?.at(-1)).toEqual([true]);
  });

  it("defaultSelected 决定初始状态，再点关掉", async () => {
    const wrapper = mount(FilterChip, {
      props: { defaultSelected: true },
      slots: { default: () => "公告" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("true");
    await button.trigger("click");
    expect(button.attributes("aria-pressed")).toBe("false");
  });

  it("受控：外部不更新时保持原状态", async () => {
    const wrapper = mount(FilterChip, {
      props: { selected: true },
      slots: { default: () => "维护" },
    });
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([false]);
    expect(wrapper.get("button").attributes("aria-pressed")).toBe("true");
  });

  it("禁用后点击不改变状态", async () => {
    const wrapper = mount(FilterChip, {
      props: { disabled: true },
      slots: { default: () => "活动" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(wrapper.emitted("update:selected")).toBeUndefined();
  });

  it("使用方在 click 里 preventDefault 时不翻转", async () => {
    const onClick = vi.fn((event: Event) => event.preventDefault());
    const wrapper = mount(FilterChip, {
      attrs: { onClick },
      slots: { default: () => "影像" },
    });
    await wrapper.get("button").trigger("click");
    expect(onClick).toHaveBeenCalled();
    expect(wrapper.emitted("update:selected")).toBeUndefined();
    expect(wrapper.get("button").attributes("aria-pressed")).toBe("false");
  });

  it("尺寸写在外壳上", () => {
    const wrapper = mount(FilterChip, {
      props: { size: "sm" },
      slots: { default: () => "小" },
    });
    expect(wrapper.classes()).toContain("ef-chip--sm");
  });
});
