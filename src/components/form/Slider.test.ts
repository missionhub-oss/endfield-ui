/*
 * Slider 的行为测试：单值、区间、键盘、刻度、格式、Field、表单值。
 * 拖动由 reka-ui 负责，这里只验证接出来的 API 与可访问属性。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import Field from "./Field.vue";
import Slider from "./Slider.vue";

const thumbs = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[role="slider"]');

describe("Slider", () => {
  it("单值：一个有名称的滑块，带上下限和当前值", async () => {
    const wrapper = mount(Slider, {
      props: {
        modelValue: 40,
        min: 0,
        max: 100,
        step: 5,
        "aria-label": "音量",
      },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0];
    expect(thumb?.attributes("aria-valuenow")).toBe("40");
    expect(thumb?.attributes("aria-valuemin")).toBe("0");
    expect(thumb?.attributes("aria-valuemax")).toBe("100");
    expect(thumb?.attributes("aria-label")).toBe("音量");
    expect(wrapper.find(".ef-slider__range").exists()).toBe(true);
  });

  it("键盘：方向键走一步，PageUp / PageDown 走一大步", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: 40,
        step: 5,
        largeStep: 20,
        "aria-label": "音量",
      },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0];
    await thumb?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([45]);
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([45]);

    await thumb?.trigger("keydown", { key: "PageUp" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([65]);
    await thumb?.trigger("keydown", { key: "PageDown" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([45]);
    await thumb?.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
    await thumb?.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
  });

  it("受控：值由外面给，外部不更新时保持原值", async () => {
    const wrapper = mount(Slider, {
      props: { modelValue: 10, "aria-label": "缩放" },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0];
    await thumb?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([11]);
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("10");
  });

  it("showValue：右侧显示当前值，format 决定怎么写", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: 0.4,
        min: 0,
        max: 1,
        step: 0.05,
        showValue: true,
        format: { style: "percent" },
        "aria-label": "透明度",
      },
    });
    expect(wrapper.get("output").text()).toBe("40%");
  });

  it("区间：两个滑块，值是两个数", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [20, 60] as [number, number],
        showValue: true,
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    const rangeThumbs = thumbs(wrapper);
    expect(rangeThumbs).toHaveLength(2);
    expect(rangeThumbs[0]?.attributes("aria-label")).toBe("最小值");
    expect(rangeThumbs[1]?.attributes("aria-label")).toBe("最大值");
    expect(rangeThumbs[0]?.attributes("aria-valuenow")).toBe("20");
    expect(rangeThumbs[1]?.attributes("aria-valuenow")).toBe("60");
    expect(wrapper.get("output").text()).toBe("20 – 60");

    await rangeThumbs[1]?.trigger("focus");
    await rangeThumbs[1]?.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([[20, 59]]);
  });

  it("区间：两个滑块互相推不过去", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [58, 60] as [number, number],
        minStepsBetweenValues: 1,
        thumbLabels: ["下限", "上限"] as [string, string],
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    const rangeThumbs = thumbs(wrapper);
    await rangeThumbs[0]?.trigger("keydown", { key: "ArrowRight" });
    await rangeThumbs[0]?.trigger("keydown", { key: "ArrowRight" });
    await rangeThumbs[0]?.trigger("keydown", { key: "ArrowRight" });
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("59");
    expect(thumbs(wrapper)[1]?.attributes("aria-valuenow")).toBe("60");
  });

  it("刻度：按值落位，是装饰", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: 50,
        min: 0,
        max: 100,
        marks: [
          { value: 0, label: "静音" },
          { value: 50, label: "50" },
          { value: 100, label: "最大" },
        ],
        "aria-label": "音量",
      },
    });
    const marks = wrapper.findAll(".ef-slider__mark");
    expect(marks).toHaveLength(3);
    expect(marks[1]?.text()).toBe("50");
    expect(marks[1]?.classes()).toContain("is-middle");
    expect(wrapper.get(".ef-slider__marks").attributes("aria-hidden")).toBe("true");
  });

  it("两档尺寸与禁用", async () => {
    const wrapper = mount(Slider, {
      props: { size: "sm", defaultValue: 30, showValue: true, disabled: true },
      attrs: { "aria-label": "紧凑" },
    });
    await nextTick();
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.classes()).toContain("is-disabled");
    expect(thumbs(wrapper)[0]?.attributes("aria-disabled")).toBe("true");
    expect(wrapper.get("output").text()).toBe("30");
  });

  it("带 name 时值随表单提交；区间提交两个同名值", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [20, 60] as [number, number],
        name: "range",
        "aria-label": "范围",
      },
    });
    const hidden = wrapper.findAll('input[type="hidden"]');
    expect(hidden).toHaveLength(2);
    expect(hidden.map((item) => (item.element as HTMLInputElement).value)).toEqual([
      "20",
      "60",
    ]);
    expect(hidden[0]?.attributes("name")).toBe("range");
  });

  it("放进 Field：名称来自标签，帮助文字与禁用跟着字段", async () => {
    const wrapper = mount(Field, {
      props: { label: "界面缩放", help: "只影响这台终端。" },
      slots: {
        default: () => h(Slider, { defaultValue: 100, min: 80, max: 140 }),
      },
    });
    await nextTick();
    const thumb = wrapper.get('[role="slider"]');
    const label = wrapper.get("label.ef-field__label");
    expect(thumb.attributes("aria-labelledby")).toBe(label.attributes("id"));
    expect(thumb.attributes("aria-describedby")).toBeTruthy();
  });

  it("放进禁用的 Field：滑块也禁用", async () => {
    const wrapper = mount(Field, {
      props: { label: "界面缩放", disabled: true },
      slots: {
        default: () => h(Slider, { defaultValue: 100 }),
      },
    });
    await nextTick();
    expect(wrapper.get('[role="slider"]').attributes("aria-disabled")).toBe("true");
  });
});
