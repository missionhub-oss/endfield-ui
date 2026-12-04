/*
 * ProgressRing 的行为测试：语义、比例、夹值、中心内容、不确定进度、
 * 公开类型与高对比模式。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ProgressRing from "./ProgressRing.vue";
import type { ProgressRingProps } from "./ProgressRing.vue";
import source from "./ProgressRing.vue?raw";

/* 公开类型要带上原生 div 属性：aria-label / id / 事件都应能直接写 */
const publicProps: ProgressRingProps = {
  value: 64,
  "aria-label": "同步进度",
  id: "sync-ring",
  onClick: () => {},
};
void publicProps;

describe("ProgressRing", () => {
  it("输出 progressbar 语义与当前值", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 40 },
      attrs: { "aria-label": "同步进度" },
    });
    expect(wrapper.attributes("role")).toBe("progressbar");
    expect(wrapper.attributes("aria-valuemin")).toBe("0");
    expect(wrapper.attributes("aria-valuemax")).toBe("100");
    expect(wrapper.attributes("aria-valuenow")).toBe("40");
  });

  it("值被夹在 0 与 max 之间", async () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 150, max: 120 },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.attributes("aria-valuenow")).toBe("120");

    await wrapper.setProps({ value: -5 });
    expect(wrapper.attributes("aria-valuenow")).toBe("0");
  });

  it("0 时只有轨道，没有弧", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 0 },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.findAll("circle")).toHaveLength(1);
  });

  it("弧长按比例：偏移量是周长的未完成部分", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 25, size: 48, thickness: 4 },
      attrs: { "aria-label": "进度" },
    });
    const arc = wrapper.findAll("circle")[1]!;
    const circumference = 2 * Math.PI * 22;
    expect(Number(arc.attributes("stroke-dasharray"))).toBeCloseTo(circumference);
    expect(Number(arc.attributes("stroke-dashoffset"))).toBeCloseTo(circumference * 0.75);
  });

  it("showValue 在中心显示不带 % 的百分比", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 1, max: 3, showValue: true },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.find(".ef-progress-ring__value").text()).toBe("33");
    expect(wrapper.text()).not.toContain("%");
  });

  it("传了默认插槽就显示它，不显示数值", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 64, showValue: true },
      attrs: { "aria-label": "进度" },
      slots: { default: "<span>甲</span>" },
    });
    expect(wrapper.text()).toContain("甲");
    expect(wrapper.find(".ef-progress-ring__value").exists()).toBe(false);
  });

  it("不传 value 是不确定进度：没有 aria-valuenow，一段弧在转", () => {
    const wrapper = mount(ProgressRing, {
      props: { showValue: true },
      attrs: { "aria-label": "加载中" },
    });
    expect(wrapper.attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find(".ef-progress-ring__arc--spin").exists()).toBe(true);
    expect(wrapper.find(".ef-progress-ring__arc--dashed").exists()).toBe(true);
    expect(wrapper.text()).toBe("");
  });

  it("尺寸写成宽高，线宽默认取直径的 9%", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 50, size: 72 },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.attributes("style")).toContain("width: 72px");
    expect(wrapper.attributes("style")).toContain("height: 72px");
    expect(wrapper.find("circle").attributes("stroke-width")).toBe("6");
  });

  it("高对比模式：轨道 CanvasText 1px，弧 Highlight 保持原线宽", () => {
    const wrapper = mount(ProgressRing, {
      props: { value: 25 },
      attrs: { "aria-label": "进度" },
    });
    expect(wrapper.find("circle.ef-progress-ring__track").exists()).toBe(true);
    expect(wrapper.find("circle.ef-progress-ring__arc").exists()).toBe(true);

    /* jsdom 不解析 scoped SCSS，直接核对样式块里的声明 */
    expect(source).toContain("@media (forced-colors: active)");
    const forced = source.slice(
      source.indexOf("@media (forced-colors: active)"),
    );
    const track = forced.match(
      /\.ef-progress-ring__track\s*\{([^}]*)\}/,
    )?.[1];
    const arc = forced.match(/\.ef-progress-ring__arc\s*\{([^}]*)\}/)?.[1];

    expect(track).toContain("stroke: CanvasText");
    expect(track).toContain("stroke-width: 1px");
    expect(arc).toContain("stroke: Highlight");
    expect(arc).not.toContain("stroke-width");
  });
});
