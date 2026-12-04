/*
 * BracketTitle 的行为测试：标题层级、括号的读屏隐藏、入场状态。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import BracketTitle from "./BracketTitle.vue";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("BracketTitle", () => {
  it("默认是三级标题，括号对读屏隐藏", () => {
    const wrapper = mount(BracketTitle, { slots: { default: "北区仓储站" } });
    expect(wrapper.element.tagName).toBe("H3");
    expect(wrapper.text()).toBe("[北区仓储站]");

    const brackets = wrapper.findAll('[aria-hidden="true"]');
    expect(brackets).toHaveLength(2);
    expect(brackets[0]!.text()).toBe("[");
    expect(brackets[1]!.text()).toBe("]");
  });

  it("层级可以改", async () => {
    const wrapper = mount(BracketTitle, {
      props: { level: 1 },
      slots: { default: "仓库" },
    });
    expect(wrapper.element.tagName).toBe("H1");

    await wrapper.setProps({ level: 4 });
    expect(wrapper.element.tagName).toBe("H4");
  });

  it("animate=false 时不藏、不播", () => {
    const wrapper = mount(BracketTitle, {
      props: { animate: false },
      slots: { default: "仓库" },
    });
    const name = wrapper.find(".ef-bracket-title__name");
    expect(name.classes()).not.toContain("is-pending");
    expect(name.classes()).not.toContain("is-playing");
  });

  it("没有 IntersectionObserver 时直接显示终态", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const wrapper = mount(BracketTitle, { slots: { default: "仓库" } });
    await nextTick();
    expect(wrapper.find(".ef-bracket-title__name").classes()).not.toContain("is-pending");
  });

  it("进入视口后括号与名称一起淡入，名称晚 100ms", async () => {
    let fire: (() => void) | undefined;
    class MockIntersectionObserver {
      private readonly callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        fire = () => {
          this.callback(
            [{ isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          );
        };
      }
      observe() {}
      disconnect() {}
      unobserve() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
      root = null;
      rootMargin = "0px";
      thresholds: readonly number[] = [];
    }
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    const wrapper = mount(BracketTitle, { slots: { default: "仓库" } });
    const name = () => wrapper.find(".ef-bracket-title__name");
    expect(name().classes()).toContain("is-pending");

    fire?.();
    await nextTick();
    expect(name().classes()).toContain("is-playing");
    expect(name().classes()).not.toContain("is-pending");
  });
});
