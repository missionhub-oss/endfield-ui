/*
 * ScrollHint 的行为测试：还能滚时显示、滚过之后隐藏、容器目标、两种画法。
 * 另外锁住几项 CSS 契约（css:false 下样式不进 jsdom，直接读 SFC 源）。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { createSSRApp, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import ScrollHint from "./ScrollHint.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/feedback/ScrollHint.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));
const forcedColors = style.slice(style.indexOf("@media (forced-colors: active)"));

function mockPage(content: number, scrolled = 0) {
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(content);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(window, "scrollY", "get").mockReturnValue(scrolled);
}

function mockTarget(scrolled = 0) {
  const target = document.createElement("div");
  Object.defineProperty(target, "scrollHeight", { value: 900, configurable: true });
  Object.defineProperty(target, "clientHeight", { value: 300, configurable: true });
  Object.defineProperty(target, "scrollTop", {
    value: scrolled,
    writable: true,
    configurable: true,
  });
  return target;
}

describe("ScrollHint", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("纯装饰：对读屏隐藏，不挡点击", () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("ef-scroll-hint");
    expect(wrapper.text()).toContain("SCROLL");
    // 点击穿透靠样式表而不是内联样式，使用方 class 才能覆盖
    expect(wrapper.attributes("style")).toBeUndefined();
    expect(style).toMatch(/:where\(\.ef-scroll-hint\)\s*\{[^}]*pointer-events:\s*none/);
  });

  it("页面还能往下滚时显示", async () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint);
    // 测量在 mounted 里，等这一帧渲染完再断言
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBe("");
    expect(wrapper.classes()).toContain("is-visible");
  });

  it("页面不够长、滚不动时不显示", async () => {
    mockPage(600);
    const wrapper = mount(ScrollHint);
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("is-visible");
  });

  it("滚动开始后隐藏，回到顶部又出现", async () => {
    mockPage(2000);
    const scrollY = vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const wrapper = mount(ScrollHint);
    await nextTick();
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
    const target = mockTarget();

    const wrapper = mount(ScrollHint, { props: { target } });
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBe("");

    target.scrollTop = 80;
    target.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.attributes("data-visible")).toBeUndefined();
  });

  it("target 晚到时先隐藏，挂上后按容器尺寸出现", async () => {
    mockPage(600);
    const wrapper = mount(ScrollHint, { props: { target: null } });
    expect(wrapper.attributes("data-visible")).toBeUndefined();

    await wrapper.setProps({ target: mockTarget() });
    expect(wrapper.attributes("data-visible")).toBe("");
  });

  it("threshold 运行时变了立刻重算", async () => {
    mockPage(800);
    const wrapper = mount(ScrollHint, { props: { threshold: 600 } });
    expect(wrapper.attributes("data-visible")).toBeUndefined();

    // 内容只多出 200px：阈值降到 100 就该出现，不用等下一次滚动
    await wrapper.setProps({ threshold: 100 });
    expect(wrapper.attributes("data-visible")).toBe("");
  });

  it("两种画法：细竖线加光点，或折线箭头，都带下坠动画", async () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint);
    expect(wrapper.find("svg").exists()).toBe(false);
    expect(wrapper.find(".ef-scroll-hint__dot").exists()).toBe(true);

    await wrapper.setProps({ variant: "chevron", label: "下滑" });
    expect(wrapper.find("svg").exists()).toBe(true);
    expect(wrapper.find(".ef-scroll-hint__dot").exists()).toBe(false);
    expect(wrapper.text()).toContain("下滑");

    const animation = /animation:\s*ef-scroll-hint\s+1\.4s\s+ease-in-out\s+infinite/;
    expect(style).toMatch(
      new RegExp(`\\.ef-scroll-hint__dot\\s*\\{[^}]*${animation.source}`),
    );
    expect(style).toMatch(
      new RegExp(`\\.ef-scroll-hint__chevron\\s*\\{[^}]*${animation.source}`),
    );
  });

  it("label 可以用插槽", () => {
    mockPage(2000);
    const wrapper = mount(ScrollHint, { slots: { label: "<b>往下</b>" } });
    expect(wrapper.find("b").text()).toBe("往下");
  });

  it("SSR 首帧不碰 document，输出隐藏状态", async () => {
    // 模拟服务端：没有 document，setup 若同步测量会直接抛错
    vi.stubGlobal("document", undefined);
    const html = await renderToString(createSSRApp(ScrollHint));
    expect(html).toContain("ef-scroll-hint");
    expect(html).not.toContain("data-visible");
  });

  it("强制色：标签与图形统一 CanvasText，箭头不被背景块吞掉", () => {
    expect(forcedColors).toMatch(/\.ef-scroll-hint__label\s*\{[^}]*color:\s*CanvasText/);
    expect(forcedColors).toMatch(/\.ef-scroll-hint__line\s*\{[^}]*background:\s*CanvasText/);
    expect(forcedColors).toMatch(/\.ef-scroll-hint__dot\s*\{[^}]*background:\s*CanvasText/);
    expect(forcedColors).toMatch(/\.ef-scroll-hint__chevron\s*\{[^}]*color:\s*CanvasText/);
    // svg 盒不能有背景，否则高对比下只剩一个实心方块
    expect(forcedColors).not.toMatch(/\.ef-scroll-hint__chevron\s*\{[^}]*background/);
    expect(forcedColors).not.toContain("GrayText");
  });
});
