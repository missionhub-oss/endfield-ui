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
});
