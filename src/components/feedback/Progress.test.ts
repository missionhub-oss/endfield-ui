/*
 * Progress 的行为测试：语义、比例、夹值、分段、不确定进度、数值写法与插槽、节点复用。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Progress from "./Progress.vue";

const bar = (wrapper: VueWrapper) => wrapper.find('[role="progressbar"]');

describe("Progress", () => {
  it("输出 progressbar 语义与当前值", () => {
    const wrapper = mount(Progress, {
      props: { value: 40 },
      attrs: { "aria-label": "同步进度" },
    });
    expect(bar(wrapper).attributes("aria-label")).toBe("同步进度");
    expect(bar(wrapper).attributes("aria-valuemin")).toBe("0");
    expect(bar(wrapper).attributes("aria-valuemax")).toBe("100");
    expect(bar(wrapper).attributes("aria-valuenow")).toBe("40");
  });

  it("填充的宽度按比例", () => {
    const wrapper = mount(Progress, {
      props: { value: 3, max: 12 },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.find(".ef-progress__fill").attributes("style")).toContain("width: 25%");
  });

  it("值被夹在 0 与 max 之间", async () => {
    const wrapper = mount(Progress, {
      props: { value: 150 },
      attrs: { "aria-label": "进度" },
    });
    expect(bar(wrapper).attributes("aria-valuenow")).toBe("100");

    await wrapper.setProps({ value: -5 });
    expect(bar(wrapper).attributes("aria-valuenow")).toBe("0");
    // 0 时不渲染填充
    expect(wrapper.find(".ef-progress__fill").exists()).toBe(false);
  });

  it("不传 value 是不确定进度：没有 aria-valuenow，也不显示数值", () => {
    const wrapper = mount(Progress, {
      props: { showValue: true },
      attrs: { "aria-label": "加载中" },
    });
    expect(bar(wrapper).attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find(".ef-progress__fill--indeterminate").exists()).toBe(true);
    expect(wrapper.find(".ef-progress__value").exists()).toBe(false);
  });

  it("从不确定切到确定时复用同一个填充节点，宽度才能过渡", async () => {
    const wrapper = mount(Progress, {
      attrs: { "aria-label": "加载中" },
    });
    const before = wrapper.find(".ef-progress__fill").element;
    expect(before.classList.contains("ef-progress__fill--indeterminate")).toBe(true);

    await wrapper.setProps({ value: 50 });
    const after = wrapper.find(".ef-progress__fill");
    expect(after.element).toBe(before);
    expect(after.classes()).not.toContain("ef-progress__fill--indeterminate");
    expect(after.attributes("style")).toContain("width: 50%");
  });

  it("showValue 显示取整的百分比", () => {
    const wrapper = mount(Progress, {
      props: { value: 1, max: 3, showValue: true },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.find(".ef-progress__value").text()).toBe("33%");
  });

  it("formatValue 自定义数值的写法", () => {
    const wrapper = mount(Progress, {
      props: {
        value: 96,
        max: 128,
        showValue: true,
        formatValue: (value: number, max: number) => `${value} / ${max}`,
      },
      attrs: { "aria-label": "采样点" },
    });
    expect(wrapper.find(".ef-progress__value").text()).toBe("96 / 128");
  });

  it("value 插槽可以渲染富内容", () => {
    const wrapper = mount(Progress, {
      props: { value: 96, max: 128, showValue: true },
      slots: {
        value: ({ value, max }: { value: number; max: number }) =>
          h("span", [h("b", `${value}`), ` / ${max}`]),
      },
      attrs: { "aria-label": "采样点" },
    });
    expect(wrapper.find(".ef-progress__value b").text()).toBe("96");
    expect(wrapper.find(".ef-progress__value").text()).toBe("96 / 128");
  });

  it("分段进度：段数即最大值，已完成的段带标记", () => {
    const wrapper = mount(Progress, {
      props: { segments: 6, value: 3, showValue: true },
      attrs: { "aria-label": "步骤" },
    });
    expect(bar(wrapper).attributes("aria-valuemax")).toBe("6");
    expect(bar(wrapper).attributes("aria-valuenow")).toBe("3");
    expect(bar(wrapper).attributes("aria-valuetext")).toBe("3 / 6");
    expect(wrapper.findAll(".ef-progress__segment")).toHaveLength(6);
    expect(wrapper.findAll("[data-done]")).toHaveLength(3);
    expect(wrapper.find(".ef-progress__value").text()).toBe("3 / 6");
  });

  it("animate 时填充带入场类", () => {
    const wrapper = mount(Progress, {
      props: { value: 72, animate: true },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.find(".ef-progress__fill").classes()).toContain("is-animated");
  });

  it("animate 不作用在不确定进度上", () => {
    const wrapper = mount(Progress, {
      props: { animate: true },
      attrs: { "aria-label": "加载中" },
    });
    expect(wrapper.find(".ef-progress__fill").classes()).not.toContain("is-animated");
  });

  it("class 给外层，不给轨道", () => {
    const wrapper = mount(Progress, {
      props: { value: 40 },
      attrs: { "aria-label": "进度", class: "w-40" },
    });
    expect(wrapper.classes()).toContain("w-40");
    expect(bar(wrapper).classes()).not.toContain("w-40");
  });
});
