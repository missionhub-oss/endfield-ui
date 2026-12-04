/*
 * Segment 的行为测试：选中态、图标、单独禁用、脱离组报错。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import Segment from "./Segment.vue";
import SegmentedControl from "./SegmentedControl.vue";

function wrapped(segmentProps: { disabled?: boolean } = {}) {
  return mount(SegmentedControl, {
    props: { defaultValue: "a" },
    attrs: { "aria-label": "视图" },
    slots: {
      default: () => [
        h(Segment, { value: "a", ...segmentProps }, () => "网格"),
        h(Segment, { value: "b" }, () => "列表"),
      ],
    },
  });
}

describe("Segment", () => {
  it("选中的段带 data-selected，input 是共名的单选", () => {
    const wrapper = wrapped();
    const segments = wrapper.findAll(".ef-segment");
    expect(segments[0]?.attributes("data-selected")).toBe("");
    expect(segments[1]?.attributes("data-selected")).toBeUndefined();
    expect(segments[0]?.find(".ef-segment__label").text()).toBe("网格");
    const input = segments[0]?.get("input");
    expect(input?.attributes("type")).toBe("radio");
    expect((input?.element as HTMLInputElement).checked).toBe(true);
  });

  it("只有图标时用 aria-label 给名称", () => {
    const wrapper = mount(SegmentedControl, {
      props: { defaultValue: "grid" },
      attrs: { "aria-label": "视图" },
      slots: {
        default: () => [
          h(Segment, { value: "grid", "aria-label": "网格" }, {
            icon: () => h("svg", { "data-icon": "grid" }),
          }),
          h(Segment, { value: "list", "aria-label": "列表" }, {
            icon: () => h("svg", { "data-icon": "list" }),
          }),
        ],
      },
    });
    const first = wrapper.findAll(".ef-segment")[0];
    expect(first?.get("input").attributes("aria-label")).toBe("网格");
    expect(first?.find("[data-icon]").exists()).toBe(true);
    // 图标直接做段里的 flex 子项，不再套一层图标壳
    expect(first?.find(".ef-segment__icon").exists()).toBe(false);
    expect(first?.find("[data-icon]").element.parentElement).toBe(first?.element);
  });

  it("使用方 class 落在段外壳上，不落到 input", () => {
    const wrapper = mount(SegmentedControl, {
      props: { defaultValue: "a" },
      attrs: { "aria-label": "视图" },
      slots: {
        default: () => [
          h(Segment, { value: "a", class: "custom-segment" }, () => "网格"),
          h(Segment, { value: "b" }, () => "列表"),
        ],
      },
    });
    const first = wrapper.findAll(".ef-segment")[0];
    expect(first?.classes()).toContain("custom-segment");
    expect(first?.get("input").classes()).not.toContain("custom-segment");
  });

  it("单独禁用一段", () => {
    const wrapper = wrapped({ disabled: true });
    const segment = wrapper.findAll(".ef-segment")[0];
    expect(segment?.attributes("data-disabled")).toBe("");
    expect(segment?.get("input").attributes("disabled")).toBeDefined();
  });

  it("脱离 SegmentedControl 时报错", () => {
    expect(() =>
      mount(Segment, {
        props: { value: "a" },
        slots: { default: () => "网格" },
      }),
    ).toThrow(/SegmentedControl/);
  });
});
