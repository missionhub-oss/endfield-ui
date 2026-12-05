/*
 * CompletionBanner 的行为测试：状态区、反转主题、标题层级、描边词、行动与入场。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import CompletionBanner from "./CompletionBanner.vue";

/*
 * 代替 jsdom 缺失的 IntersectionObserver：元素先不在视口里，
 * 调用返回的函数才算进来；每个用例结束由 afterEach 还原。
 */
function stubInView() {
  const callbacks = new Set<IntersectionObserverCallback>();

  class MockIntersectionObserver {
    root = null;
    rootMargin = "0px";
    thresholds: readonly number[] = [];
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }

    observe() {
      callbacks.add(this.callback);
    }

    disconnect() {
      callbacks.delete(this.callback);
    }

    unobserve() {}

    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

  return () => {
    for (const callback of callbacks) {
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    }
    callbacks.clear();
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CompletionBanner", () => {
  it("是一个状态区，标题默认是三级", () => {
    const wrapper = mount(CompletionBanner, { props: { title: "第三阶段已完成" } });
    expect(wrapper.attributes("role")).toBe("status");
    expect(wrapper.find("h3").text()).toBe("第三阶段已完成");
  });

  it("整块是一个反转主题：行动按钮按这块底色取值", () => {
    const wrapper = mount(CompletionBanner, {
      props: { title: "全部完成", description: "共 6 项，用时 3 天" },
      slots: { action: '<button type="button">领取</button>' },
    });
    expect(wrapper.attributes("data-theme")).toBe("inverse");
    expect(wrapper.find(".ef-completion-banner__title").exists()).toBe(true);
    expect(wrapper.find(".ef-completion-banner__description").text()).toBe("共 6 项，用时 3 天");
    expect(wrapper.find("button").text()).toBe("领取");
    expect(wrapper.find(".ef-completion-banner__action").exists()).toBe(true);
    expect(wrapper.find("button").element.closest("[data-theme]")).toBe(wrapper.element);
  });

  it("标题层级可以换", async () => {
    const wrapper = mount(CompletionBanner, { props: { title: "全部完成", level: 2 } });
    expect(wrapper.find("h2").exists()).toBe(true);

    await wrapper.setProps({ level: 6 });
    expect(wrapper.find("h6").exists()).toBe(true);
  });

  it("背后的描边词是装饰，可以换、可以去掉", async () => {
    const wrapper = mount(CompletionBanner, { props: { title: "全部完成" } });
    const word = wrapper.find(".ef-completion-banner__word");
    expect(word.text()).toBe("COMPLETED");
    expect(word.attributes("aria-hidden")).toBe("true");
    /* 参考 GhostText 的公开钩子：data-variant 与 ghost-outline 类都要带上 */
    expect(word.attributes("data-variant")).toBe("outline");
    expect(word.classes()).toContain("ghost-outline");

    await wrapper.setProps({ word: "CLEAR" });
    expect(wrapper.find(".ef-completion-banner__word").text()).toBe("CLEAR");
    expect(wrapper.find(".ef-completion-banner__word").attributes("data-variant")).toBe("outline");

    await wrapper.setProps({ word: null });
    expect(wrapper.find(".ef-completion-banner__word").exists()).toBe(false);
    expect(wrapper.find("[aria-hidden]").exists()).toBe(false);
  });

  it("说明与行动按需出现", () => {
    const wrapper = mount(CompletionBanner, { props: { title: "全部完成" } });
    expect(wrapper.find(".ef-completion-banner__description").exists()).toBe(false);
    expect(wrapper.find(".ef-completion-banner__action").exists()).toBe(false);

    const filled = mount(CompletionBanner, {
      props: { title: "全部完成", description: "共 6 项，用时 3 天" },
      slots: { action: '<button type="button">领取</button>' },
    });
    expect(filled.find(".ef-completion-banner__description").exists()).toBe(true);
    expect(filled.find(".ef-completion-banner__action").exists()).toBe(true);
  });

  it("入场：进视口前整块是裁掉的；进了之后色带擦入，字和按钮晚 200ms 出", async () => {
    const enter = stubInView();
    const wrapper = mount(CompletionBanner, {
      props: { title: "全部完成" },
      slots: { action: '<button type="button">领取</button>' },
    });
    const text = wrapper.find(".ef-completion-banner__text");
    const action = wrapper.find(".ef-completion-banner__action");

    expect(wrapper.classes()).toContain("is-pending");
    expect(wrapper.classes()).not.toContain("is-playing");
    expect(text.classes()).not.toContain("is-entering");
    expect(action.classes()).not.toContain("is-entering");

    enter();
    await nextTick();

    expect(wrapper.classes()).toContain("is-playing");
    expect(wrapper.classes()).not.toContain("is-pending");
    expect(text.classes()).toContain("is-entering");
    expect(text.attributes("style")).toContain("animation-delay: 200ms");
    expect(action.classes()).toContain("is-entering");
    expect(action.attributes("style")).toContain("animation-delay: 200ms");
  });

  it("animate 从 false 切到 true 后重新观察视口", async () => {
    const enter = stubInView();
    const wrapper = mount(CompletionBanner, {
      props: { title: "全部完成", animate: false },
    });
    expect(wrapper.classes()).not.toContain("is-pending");
    expect(wrapper.classes()).not.toContain("is-playing");

    await wrapper.setProps({ animate: true });
    expect(wrapper.classes()).toContain("is-pending");
    expect(wrapper.classes()).not.toContain("is-playing");

    enter();
    await nextTick();
    expect(wrapper.classes()).toContain("is-playing");
    expect(wrapper.classes()).not.toContain("is-pending");
  });

  it("默认入场：没法判断视口时直接播", async () => {
    /* 公共 setup 补了视口观察器桩；这里显式退回“浏览器不支持”场景 */
    vi.stubGlobal("IntersectionObserver", undefined);
    const wrapper = mount(CompletionBanner, { props: { title: "全部完成" } });
    await nextTick();
    expect(wrapper.classes()).toContain("is-playing");
    expect(wrapper.classes()).not.toContain("is-pending");
  });

  it("animate=false 时不裁、不播", () => {
    const wrapper = mount(CompletionBanner, {
      props: { title: "全部完成", animate: false },
    });
    expect(wrapper.classes()).not.toContain("is-playing");
    expect(wrapper.classes()).not.toContain("is-pending");
  });
});
