/*
 * RollingNumber 的行为测试：从 0 滚到终值、终值与读屏、减动态、静态值、
 * 自定义格式。用可控的 requestAnimationFrame 推进帧，避免真实时间。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import RollingNumber from "./RollingNumber.vue";

type Frame = FrameRequestCallback;

function stubFrames() {
  let current: Frame | undefined;
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: Frame) => {
    current = callback;
    return ++id;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  return () => current;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("RollingNumber", () => {
  it("从 0 滚到终值，滚完只剩终值", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();

    expect(wrapper.attributes("data-rolling")).toBeDefined();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toBe("0");

    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(300);
    await nextTick();

    const halfway = Number(
      wrapper.get(".ef-rolling-number__moving").text().replace(/,/g, ""),
    );
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1280);
    // 减速：时间过半，数已经过了大半
    expect(halfway).toBeGreaterThan(640);

    nextFrame()?.(700);
    await nextTick();
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.attributes("data-rolling")).toBeUndefined();
    expect(wrapper.get(".ef-rolling-number > span").text()).toBe("1,280");
  });

  it("滚的时候终值一直在（读屏读它、宽度由它占着），滚动的那一份对读屏隐藏", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();

    const final = wrapper.get(".ef-rolling-number > span");
    expect(final.text()).toBe("1,280");
    expect(final.attributes("aria-hidden")).toBeUndefined();
    expect(final.classes()).toContain("is-hidden");

    const moving = wrapper.get(".ef-rolling-number__moving");
    expect(moving.attributes("aria-hidden")).toBe("true");
  });

  it("减少动态效果：直接是终值，没有滚动的那一份", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.attributes("data-rolling")).toBeUndefined();
    expect(wrapper.text()).toBe("1,280");
  });

  it("animate=false：直接是终值", () => {
    const wrapper = mount(RollingNumber, {
      props: { value: 1280, animate: false },
    });
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.text()).toBe("1,280");
  });

  it("小数位数跟着终值；format 换写法", () => {
    const decimal = mount(RollingNumber, {
      props: { value: 42.5, animate: false },
    });
    expect(decimal.text()).toBe("42.5");

    const percent = mount(RollingNumber, {
      props: {
        value: 0.86,
        animate: false,
        format: (value: number) => `${Math.round(value * 100)}%`,
      },
    });
    expect(percent.text()).toBe("86%");
  });

  it("负数直接显示，带千分位", () => {
    const wrapper = mount(RollingNumber, {
      props: { value: -3200, animate: false },
    });
    expect(wrapper.text()).toBe("-3,200");
  });

  it("滚完之后值变了直接换，不再滚", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();
    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(700);
    await nextTick();

    await wrapper.setProps({ value: 96 });
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.text()).toBe("96");
  });
});
