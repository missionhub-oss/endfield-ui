/*
 * BackToTop 行为测试：滚动出现、平滑回顶、减少动态效果、容器目标、焦点归还。
 */
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackToTop from "./BackToTop.vue";

const button = (wrapper: ReturnType<typeof mount>) => wrapper.get("button");

function setScroll(scrolled: number) {
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    value: scrolled,
  });
  window.dispatchEvent(new Event("scroll"));
}

beforeEach(() => {
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    value: 0,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("BackToTop", () => {
  it("是一个按钮，默认的名称是「回到顶部」；aria-label 可换", async () => {
    const wrapper = mount(BackToTop);
    expect(button(wrapper).attributes("aria-label")).toBe("回到顶部");
    expect(button(wrapper).attributes("type")).toBe("button");
    await wrapper.setProps({ ariaLabel: "回到列表开头" });
    expect(button(wrapper).attributes("aria-label")).toBe("回到列表开头");
  });

  it("没滚的时候不出现：没有 data-visible", () => {
    const wrapper = mount(BackToTop);
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();
  });

  it("滚过阈值才出现，滚回来又消失", async () => {
    const wrapper = mount(BackToTop);
    setScroll(300);
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();

    setScroll(401);
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBe("");

    setScroll(0);
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();
  });

  it("threshold 改阈值", async () => {
    const wrapper = mount(BackToTop, { props: { threshold: 80 } });
    setScroll(120);
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBe("");
  });

  it("点了滚回顶部，平滑地滚", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const wrapper = mount(BackToTop);
    setScroll(900);
    await wrapper.vm.$nextTick();
    await button(wrapper).trigger("click");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("系统开了「减少动态效果」时直接跳过去", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const wrapper = mount(BackToTop);
    setScroll(900);
    await wrapper.vm.$nextTick();
    await button(wrapper).trigger("click");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("target：看指定的滚动容器，滚的也是它", async () => {
    const scrollTo = vi.fn();
    const target = document.createElement("div");
    Object.defineProperty(target, "scrollTop", {
      configurable: true,
      value: 160,
    });
    target.scrollTo = scrollTo;
    document.body.appendChild(target);

    const wrapper = mount(BackToTop, {
      props: { target, threshold: 100 },
    });
    target.dispatchEvent(new Event("scroll"));
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBe("");

    await button(wrapper).trigger("click");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("点了之后焦点交给滚动容器；焦点一走就收回临时 tabindex", async () => {
    const target = document.createElement("div");
    Object.defineProperty(target, "scrollTop", { configurable: true, value: 500 });
    target.scrollTo = vi.fn();
    document.body.appendChild(target);

    const wrapper = mount(BackToTop, { props: { target, threshold: 100 } });
    target.dispatchEvent(new Event("scroll"));
    await wrapper.vm.$nextTick();
    await button(wrapper).trigger("click");

    expect(target.hasAttribute("tabindex")).toBe(true);
    expect(target.style.outline).toBe("none");
    target.dispatchEvent(new FocusEvent("blur"));
    expect(target.hasAttribute("tabindex")).toBe(false);
  });
});
