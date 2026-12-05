/*
 * BackToTop 行为测试：滚动出现、阈值/尺寸变化重算、平滑回顶、减少动态效果、
 * 容器目标、焦点归还、原生属性透传、自定义元素只派发一次 click。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackToTop from "./BackToTop.vue";
import type { BackToTopProps } from "./BackToTop.vue";
import source from "./BackToTop.vue?raw";

/* 只取 <style> 段做源码契约检查；vitest 配了 css:false，样式不会进 jsdom */
const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

const button = (wrapper: ReturnType<typeof mount>) => wrapper.get("button");

async function settle() {
  for (let index = 0; index < 8; index++) {
    await nextTick();
    await Promise.resolve();
  }
}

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

  it("threshold 改阈值立即重算，不用等下一次滚动", async () => {
    const wrapper = mount(BackToTop, { props: { threshold: 400 } });
    setScroll(150);
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();

    await wrapper.setProps({ threshold: 100 });
    expect(button(wrapper).attributes("data-visible")).toBe("");

    await wrapper.setProps({ threshold: 200 });
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();
  });

  it("窗口尺寸变化时重新测量（浏览器可能钳制 scrollTop 而不派发 scroll）", async () => {
    const wrapper = mount(BackToTop);
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 900,
    });
    window.dispatchEvent(new Event("resize"));
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBe("");

    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
    window.dispatchEvent(new Event("resize"));
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();
  });

  it("容器尺寸变化时用 ResizeObserver 重新测量", async () => {
    let notify: (() => void) | undefined;
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();

    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          notify = () => callback([], {} as ResizeObserver);
        }
        observe = observeSpy;
        disconnect = disconnectSpy;
      },
    );

    let top = 0;
    const target = document.createElement("div");
    Object.defineProperty(target, "scrollTop", {
      configurable: true,
      get: () => top,
    });
    target.scrollTo = vi.fn();
    document.body.appendChild(target);

    const wrapper = mount(BackToTop, {
      props: { target, threshold: 100 },
    });
    expect(notify).toBeTypeOf("function");
    expect(observeSpy).toHaveBeenCalledWith(target);

    top = 500;
    notify?.();
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBe("");

    wrapper.unmount();
    expect(disconnectSpy).toHaveBeenCalled();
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

  it("target 存在时，页面自己滚动不算", async () => {
    const target = document.createElement("div");
    Object.defineProperty(target, "scrollTop", {
      configurable: true,
      value: 0,
    });
    target.scrollTo = vi.fn();
    document.body.appendChild(target);

    const wrapper = mount(BackToTop, {
      props: { target, threshold: 100 },
    });
    setScroll(900);
    await wrapper.vm.$nextTick();
    expect(button(wrapper).attributes("data-visible")).toBeUndefined();
  });

  it("点了之后焦点交给 body；焦点一走就收回临时 tabindex", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const wrapper = mount(BackToTop);
    setScroll(900);
    await wrapper.vm.$nextTick();
    await button(wrapper).trigger("click");

    expect(document.activeElement).toBe(document.body);
    expect(document.body.getAttribute("tabindex")).toBe("-1");
    expect(document.body.style.outline).toBe("none");

    /* 焦点移到别处，临时属性要清干净，不能给 body 留一个永久 Tab 停靠点 */
    document.body.dispatchEvent(new FocusEvent("blur"));
    expect(document.body.hasAttribute("tabindex")).toBe(false);
    expect(document.body.style.outline).toBe("");
  });

  it("容器本来就能聚焦时不动它的 tabindex", async () => {
    const target = document.createElement("div");
    target.setAttribute("tabindex", "0");
    Object.defineProperty(target, "scrollTop", { configurable: true, value: 500 });
    target.scrollTo = vi.fn();
    document.body.appendChild(target);

    const wrapper = mount(BackToTop, { props: { target, threshold: 100 } });
    target.dispatchEvent(new Event("scroll"));
    await wrapper.vm.$nextTick();
    await button(wrapper).trigger("click");

    expect(document.activeElement).toBe(target);
    expect(target.getAttribute("tabindex")).toBe("0");
    expect(target.style.outline).toBe("");
  });

  it("onClick 拦下来就不滚", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const wrapper = mount(BackToTop, {
      attrs: {
        onClick: (event: MouseEvent) => event.preventDefault(),
      },
    });
    setScroll(900);
    await wrapper.vm.$nextTick();
    await button(wrapper).trigger("click");
    expect(scrollTo).not.toHaveBeenCalled();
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

  it("尺寸映射：sm / md 的类名、data-size 和同一个箭头", () => {
    const small = mount(BackToTop, { props: { size: "sm" } });
    expect(small.classes()).toContain("ef-back-to-top--sm");
    expect(button(small).attributes("data-size")).toBe("sm");
    expect(small.get("svg").classes()).toContain("ef-back-to-top__arrow");

    const medium = mount(BackToTop);
    expect(medium.classes()).toContain("ef-back-to-top--md");
    expect(button(medium).attributes("data-size")).toBe("md");
    expect(medium.get("svg").classes()).toContain("ef-back-to-top__arrow");
  });

  it("原生 button 属性照常透传", () => {
    const wrapper = mount(BackToTop, {
      attrs: {
        disabled: true,
        form: "page",
        name: "top",
        value: "1",
        tabindex: "2",
      },
    });
    const element = button(wrapper);
    expect(element.attributes("disabled")).toBeDefined();
    expect(element.attributes("form")).toBe("page");
    expect(element.attributes("name")).toBe("top");
    expect(element.attributes("value")).toBe("1");
    expect(element.attributes("tabindex")).toBe("2");
  });

  it("公开 Props 类型包含原生 button 属性", () => {
    // BackToTopProps 漏掉 disabled / form / name / value 时，这一句无法通过类型检查。
    const props = {
      disabled: true,
      form: "page",
      name: "top",
      value: "1",
      type: "submit",
    } satisfies BackToTopProps;
    expect(props.form).toBe("page");
  });

  it("高对比模式不再额外加一圈 1px 边框", () => {
    /* 参考没有 forced-colors 规则；这条线是项目自己的增强，1:1 复核要求去掉 */
    expect(style).not.toContain("forced-colors");
    expect(style).not.toContain("1px solid ButtonText");
  });

  it("使用方的 class 能改掉默认位置", () => {
    /* 默认 fixed 写在 :where 里（零特异性），class 覆盖才不用提高权重 */
    expect(style).toMatch(/:where\(\.ef-back-to-top\)\s*\{[^}]*position:\s*fixed/);
    expect(style).not.toMatch(/(^|\})\s*\.ef-back-to-top\s*\{[^}]*position:\s*fixed/);

    const wrapper = mount(BackToTop, {
      attrs: { class: "absolute right-3 bottom-3" },
    });
    expect(wrapper.classes()).toContain("absolute");
    expect(wrapper.classes()).toContain("right-3");
  });

  it("真实自定义元素：一次点击宿主只收到一个 click", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const tag = "test-back-to-top-click";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(BackToTop as never, { shadowRoot: false }),
      );
    }
    const host = document.createElement(tag);
    host.setAttribute("threshold", "100");
    document.body.append(host);

    /* 自定义元素的 prop 变更会引起异步重渲染，先等两拍再滚 */
    (host as HTMLElement & { threshold?: number }).threshold = 100;
    await settle();
    setScroll(900);
    await settle();

    const inner = host.querySelector("button") as HTMLButtonElement;
    expect(inner).not.toBeNull();

    const events: Event[] = [];
    host.addEventListener("click", (event) => events.push(event));
    inner.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
    await settle();

    expect(events).toHaveLength(1);
    expect(events[0]).toBeInstanceOf(MouseEvent);
    host.remove();
  });
});
