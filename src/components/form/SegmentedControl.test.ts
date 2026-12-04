/*
 * SegmentedControl 的行为测试：单选组语义、切换、受控、禁用、Field。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import Field from "./Field.vue";
import Segment from "./Segment.vue";
import SegmentedControl from "./SegmentedControl.vue";

function example() {
  return mount(SegmentedControl, {
    props: { defaultValue: "24" },
    attrs: { "aria-label": "时间显示" },
    slots: {
      default: () => [
        h(Segment, { value: "24" }, () => "24 小时"),
        h(Segment, { value: "12" }, () => "12 小时"),
        h(Segment, { value: "auto" }, () => "跟随系统"),
      ],
    },
  });
}

describe("SegmentedControl", () => {
  it("语义是单选组，每一段共用一个 name", () => {
    const wrapper = example();
    expect(wrapper.attributes("role")).toBe("radiogroup");
    expect(wrapper.attributes("aria-label")).toBe("时间显示");
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((radio) => radio.attributes("name"))).size).toBe(1);
  });

  it("defaultValue 决定初始选中", () => {
    const wrapper = example();
    const radios = wrapper.findAll('input[type="radio"]');
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(true);
    expect((radios[1]?.element as HTMLInputElement).checked).toBe(false);
    expect(wrapper.findAll(".ef-segment")[0]?.attributes("data-selected")).toBe("");
  });

  it("点击换值；再点当前段不重复通知", async () => {
    const wrapper = example();
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[1]?.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["12"]);
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual(["12"]);

    await radios[1]?.setValue(true);
    expect(wrapper.emitted("valueChange")).toHaveLength(1);
  });

  it("受控：外部不更新时保持原值", async () => {
    const wrapper = example();
    await wrapper.setProps({ modelValue: "24" });
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[2]?.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["auto"]);
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(true);
  });

  it("尺寸、变体与禁用写在轨道上", () => {
    const wrapper = mount(SegmentedControl, {
      props: { defaultValue: "a", size: "lg", variant: "outline", disabled: true },
      attrs: { "aria-label": "视图" },
      slots: {
        default: () => [
          h(Segment, { value: "a" }, () => "网格"),
          h(Segment, { value: "b" }, () => "列表"),
        ],
      },
    });
    expect(wrapper.attributes("data-size")).toBe("lg");
    expect(wrapper.attributes("data-variant")).toBe("outline");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.classes()).toContain("ef-segmented--outline");
    for (const radio of wrapper.findAll('input[type="radio"]')) {
      expect(radio.attributes("disabled")).toBeDefined();
    }
  });

  it("放进 Field：错误、必填与帮助都关联到组", () => {
    const wrapper = mount(Field, {
      props: {
        label: "视图",
        help: "只影响这台终端。",
        error: "请选一种。",
        group: true,
        required: true,
      },
      slots: {
        default: () =>
          h(SegmentedControl, { defaultValue: "a" }, () => [
            h(Segment, { value: "a" }, () => "网格"),
            h(Segment, { value: "b" }, () => "列表"),
          ]),
      },
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-invalid")).toBe("true");
    expect(group.attributes("aria-required")).toBe("true");
    expect(group.attributes("aria-describedby")).toBeTruthy();
    expect(wrapper.get('input[type="radio"]').attributes("required")).toBeDefined();
  });
});
