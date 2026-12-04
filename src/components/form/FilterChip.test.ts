/*
 * FilterChip 的行为测试：开关、受控、禁用、使用方拦截点击、原生属性透传、
 * 高对比模式的样式规则。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import FilterChip from "./FilterChip.vue";
import type { FilterChipProps } from "./FilterChip.vue";
import chipSource from "./FilterChip.vue?raw";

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

  it("原生 button 属性照常透传", () => {
    const wrapper = mount(FilterChip, {
      attrs: {
        form: "filters",
        name: "category",
        value: "news",
        "aria-label": "新闻筛选",
      },
      slots: { default: () => "新闻" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("form")).toBe("filters");
    expect(button.attributes("name")).toBe("category");
    expect(button.attributes("value")).toBe("news");
    expect(button.attributes("aria-label")).toBe("新闻筛选");
  });

  it("公开 Props 类型包含原生 button 属性", () => {
    // FilterChipProps 漏掉 form / name / value 时，这一句无法通过类型检查。
    const props = {
      form: "filters",
      name: "category",
      value: "news",
      type: "submit",
    } satisfies FilterChipProps;
    expect(props.form).toBe("filters");
  });

  it("高对比模式：选中用 Highlight，选中禁用用 GrayText", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的 forced-colors 规则。
    expect(chipSource).toContain("@media (forced-colors: active)");
    expect(chipSource).toContain("forced-color-adjust: none");
    expect(chipSource).toContain("border-color: Highlight");
    expect(chipSource).toContain("background: Highlight");
    expect(chipSource).toContain("color: HighlightText");
    expect(chipSource).toContain("outline-color: Highlight");
    expect(chipSource).toContain("border-color: GrayText");
    expect(chipSource).toContain("background: GrayText");
    expect(chipSource).toContain("color: Canvas");
  });
});
