/*
 * SectionTitle 的行为测试：标题层级、英文隐藏、四种变体、入场状态。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import SectionTitle from "./SectionTitle.vue";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SectionTitle", () => {
  it("中文是真正的标题，默认 h2，英文对读屏隐藏", () => {
    const wrapper = mount(SectionTitle, {
      props: { latin: "Gameplay" },
      slots: { default: "玩法介绍" },
    });
    expect(wrapper.element.tagName).toBe("HEADER");
    expect(wrapper.find("h2").text()).toBe("玩法介绍");
    expect(wrapper.find(".ef-section-title__latin").attributes("aria-hidden")).toBe("true");
  });

  it("level 改变标题层级", () => {
    const wrapper = mount(SectionTitle, {
      props: { level: 3 },
      slots: { default: "玩法介绍" },
    });
    expect(wrapper.find("h3").exists()).toBe(true);
  });

  it("latinHidden=false 时英文保留给读屏", async () => {
    const wrapper = mount(SectionTitle, {
      props: { latin: "Gameplay" },
      slots: { default: "玩法介绍" },
    });
    await wrapper.setProps({ latinHidden: false });
    expect(wrapper.find(".ef-section-title__latin").attributes("aria-hidden")).toBeUndefined();
  });

  it("plain 只留竖条与标题", () => {
    const wrapper = mount(SectionTitle, {
      props: { variant: "plain", latin: "Settings" },
      slots: { default: "显示设置" },
    });
    expect(wrapper.classes()).toContain("ef-section-title--plain");
    expect(wrapper.find(".ef-section-title__plain-bar").exists()).toBe(true);
    expect(wrapper.find(".ef-section-title__latin").exists()).toBe(false);
  });

  it("band 渲染副题与主题", () => {
    const wrapper = mount(SectionTitle, {
      props: { variant: "band", subtitle: "Field Manual" },
      slots: { default: "Lore" },
    });
    expect(wrapper.find(".ef-section-title__subtitle").text()).toBe("Field Manual");
    expect(wrapper.find(".ef-section-title__band-title").text()).toBe("Lore");
  });

  it("side 的 tone 决定底色，latin 是大字", () => {
    const wrapper = mount(SectionTitle, {
      props: { variant: "side", tone: "muted", latin: "Gallery" },
      slots: { default: "影像资料" },
    });
    expect(wrapper.attributes("data-tone")).toBe("muted");
    expect(wrapper.find(".ef-section-title__side-latin").text()).toBe("Gallery");
  });

  it("animate=false 时不带入场状态", () => {
    const wrapper = mount(SectionTitle, {
      props: { animate: false, latin: "Gameplay" },
      slots: { default: "玩法介绍" },
    });
    expect(wrapper.find(".ef-section-title__title").classes()).not.toContain("is-pending");
    expect(wrapper.find(".ef-section-title__title").classes()).not.toContain("is-playing");
  });

  it("没有 IntersectionObserver 时直接显示终态", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const wrapper = mount(SectionTitle, {
      props: { latin: "Gameplay" },
      slots: { default: "玩法介绍" },
    });
    await nextTick();
    expect(wrapper.find(".ef-section-title__title").classes()).not.toContain("is-pending");
  });

  it("expose 根 header 元素", () => {
    const wrapper = mount(SectionTitle, { slots: { default: "勘探日志" } });
    expect((wrapper.vm as unknown as { root: HTMLElement }).root).toBe(wrapper.element);
  });

  it("原生 header 属性仍透传到根节点", () => {
    const wrapper = mount(SectionTitle, {
      attrs: { id: "field-log", "aria-label": "勘探日志", "data-test": "title" },
      slots: { default: "勘探日志" },
    });
    expect(wrapper.attributes("id")).toBe("field-log");
    expect(wrapper.attributes("aria-label")).toBe("勘探日志");
    expect(wrapper.attributes("data-test")).toBe("title");
  });

  it("空字符串和空白插槽不生成占位元素", () => {
    const wrapper = mount(SectionTitle, {
      props: { latin: "", meta: "" },
      slots: { default: "玩法介绍", latin: "   " },
    });
    expect(wrapper.find(".ef-section-title__meta").exists()).toBe(false);
    expect(wrapper.find(".ef-section-title__latin").exists()).toBe(false);
  });

  it("空插图插槽不生成插图容器", () => {
    const wrapper = mount(SectionTitle, {
      props: { variant: "band" },
      slots: { default: "Archive", illustration: "   " },
    });
    expect(wrapper.find(".ef-section-title__band-illustration").exists()).toBe(false);
  });

  it("从 plain 动态切到 standard 后重新观察并播放入场", async () => {
    const observers: FakeObserver[] = [];
    class FakeObserver {
      callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        observers.push(this);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
      trigger() {
        this.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
    }
    vi.stubGlobal("IntersectionObserver", FakeObserver);

    const wrapper = mount(SectionTitle, {
      props: { variant: "plain" },
      slots: { default: "玩法介绍" },
    });
    expect(observers).toHaveLength(0);

    await wrapper.setProps({ variant: "standard" });
    expect(observers).toHaveLength(1);
    expect(wrapper.find(".ef-section-title__title").classes()).toContain("is-pending");

    observers[0]?.trigger();
    await nextTick();
    expect(wrapper.find(".ef-section-title__title").classes()).toContain("is-playing");
  });
});
