/*
 * Sparkline 的行为测试：路径几何、三种形状、名称与装饰、入场状态。
 * 视觉由演示页与像素审查负责；这里保证数据不会被画错。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import Sparkline, { sparklinePath } from "./Sparkline.vue";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sparklinePath", () => {
  it("少于两个点时不画", () => {
    expect(sparklinePath([])).toBeNull();
    expect(sparklinePath([3])).toBeNull();
  });

  it("横向均分，最大值在顶上，最小值下面留四分之一", () => {
    const path = sparklinePath([0, 100, 50]);
    expect(path?.line).toBe("M0 80L50 0L100 40");
    expect(path?.area).toBe("M0 80L50 0L100 40L100 100L0 100Z");
  });

  it("可以钉死纵向范围，超出范围的值被压在边上", () => {
    expect(sparklinePath([0, 50, 200], { min: 0, max: 100 })?.line).toBe(
      "M0 100L50 50L100 0",
    );
  });

  it("所有的值都一样时画在正中", () => {
    expect(sparklinePath([7, 7, 7])?.line).toBe("M0 50L50 50L100 50");
  });

  it("柱形：每个点一段从底边长上来的路径", () => {
    const bars = sparklinePath([0, 100, 50])?.bars ?? "";
    expect(bars.match(/M/g)).toHaveLength(3);
    expect(bars.match(/Z/g)).toHaveLength(3);
    expect(bars.startsWith("M5 100L5 80L28.33 80L28.33 100Z")).toBe(true);
  });
});

describe("Sparkline", () => {
  it("默认是纯装饰，对读屏隐藏", async () => {
    const wrapper = mount(Sparkline, { props: { data: [1, 3, 2] } });
    await nextTick();
    const svg = wrapper.get("svg");
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(svg.attributes("role")).toBeUndefined();
  });

  it("传 label 时是一张有名称的图", () => {
    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], label: "近七天的产出" },
    });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("近七天的产出");
    expect(wrapper.attributes("aria-hidden")).toBeUndefined();
  });

  it("area 是一块填充面积，line 是不随拉伸变粗的折线，bar 是一排柱子", async () => {
    const area = mount(Sparkline, { props: { data: [1, 3, 2] } });
    expect(area.get("path").attributes("d")).toMatch(/Z$/);
    expect(area.get("path").classes()).toContain("ef-sparkline__area");
    expect(area.attributes("data-variant")).toBe("area");

    const line = mount(Sparkline, {
      props: { data: [1, 3, 2], variant: "line", tone: "danger" },
    });
    const linePath = line.get("path");
    expect(linePath.attributes("d")).not.toMatch(/Z$/);
    expect(linePath.attributes("fill")).toBe("none");
    expect(linePath.attributes("vector-effect")).toBe("non-scaling-stroke");
    expect(linePath.classes()).toContain("ef-sparkline__line");
    expect(line.attributes("data-tone")).toBe("danger");

    const bar = mount(Sparkline, {
      props: { data: [1, 3, 2], variant: "bar", tone: "accent" },
    });
    const barPath = bar.get("path");
    expect(barPath.classes()).toContain("ef-sparkline__bars");
    expect(barPath.attributes("d")?.match(/M/g)).toHaveLength(3);
  });

  it("数据不够时只留一个空的图，不报错", () => {
    const wrapper = mount(Sparkline, { props: { data: [5] } });
    expect(wrapper.find("path").exists()).toBe(false);
  });

  it("撑满给它的盒子，className 可以改尺寸", () => {
    const wrapper = mount(Sparkline, {
      props: { data: [1, 2] },
      attrs: { class: "h-full", "data-testid": "chart" },
    });
    expect(wrapper.attributes("preserveAspectRatio")).toBe("none");
    expect(wrapper.classes()).toContain("h-full");
    expect(wrapper.attributes("data-testid")).toBe("chart");
  });

  it("进视口前整张裁掉；进来之后从左擦出来", async () => {
    let trigger: IntersectionObserverCallback | undefined;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          trigger = callback;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );

    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], variant: "line" },
    });
    await nextTick();
    expect(wrapper.classes()).toContain("ef-sparkline--pending");
    expect(wrapper.classes()).not.toContain("ef-sparkline--playing");

    trigger?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await nextTick();
    expect(wrapper.classes()).toContain("ef-sparkline--playing");
    expect(wrapper.classes()).not.toContain("ef-sparkline--pending");
  });

  it("animate=false 时不裁、不播", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], animate: false },
    });
    await nextTick();
    expect(wrapper.classes()).not.toContain("ef-sparkline--pending");
    expect(wrapper.classes()).not.toContain("ef-sparkline--playing");
  });
});
