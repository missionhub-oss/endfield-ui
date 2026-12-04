/*
 * ScrollHint 的行为测试：还能滚时显示、滚过之后隐藏、容器目标、两种画法。
 */
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import ScrollHint from "./ScrollHint.vue";

function mockPage(content: number, scrolled = 0) {
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(content);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(window, "scrollY", "get").mockReturnValue(scrolled);
}

describe("ScrollHint", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("纯装饰：对读屏隐藏，不挡点击", () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.element.style.pointerEvents).toBe("none");
    expect(wrapper.classes()).toContain("ef-scroll-hint");
    expect(wrapper.text()).toContain("SCROLL");
  });

  it("页面还能往下滚时显示", () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint);
    expect(wrapper.attributes("data-visible")).toBe("");
    expect(wrapper.classes()).toContain("is-visible");
  });

  it("页面不够长、滚不动时不显示", () => {
    mockPage(600);
    const wrapper = mount(ScrollHint);
    expect(wrapper.attributes("data-visible")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("is-visible");
  });

  it("滚动开始后隐藏，回到顶部又出现", async () => {
    mockPage(2000);
    const scrollY = vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const wrapper = mount(ScrollHint);
    expect(wrapper.attributes("data-visible")).toBe("");

    scrollY.mockReturnValue(120);
    window.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBeUndefined();

    scrollY.mockReturnValue(0);
    window.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBe("");
  });

  it("target：看指定的滚动容器，而不是页面", async () => {
    mockPage(600);
    const target = document.createElement("div");
    Object.defineProperty(target, "scrollHeight", { value: 900, configurable: true });
    Object.defineProperty(target, "clientHeight", { value: 300, configurable: true });
    Object.defineProperty(target, "scrollTop", { value: 0, writable: true, configurable: true });

    const wrapper = mount(ScrollHint, { props: { target } });
    expect(wrapper.attributes("data-visible")).toBe("");

    target.scrollTop = 80;
    target.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBeUndefined();
  });

  it("两种画法：细竖线加光点，或折线箭头", async () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint);
    expect(wrapper.find("svg").exists()).toBe(false);
    expect(wrapper.find(".ef-scroll-hint__dot").exists()).toBe(true);

    await wrapper.setProps({ variant: "chevron", label: "下滑" });
    expect(wrapper.find("svg").exists()).toBe(true);
    expect(wrapper.find(".ef-scroll-hint__dot").exists()).toBe(false);
    expect(wrapper.text()).toContain("下滑");
  });

  it("label 可以用插槽", () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint, { slots: { label: "<b>往下</b>" } });
    expect(wrapper.find("b").text()).toBe("往下");
  });
});
