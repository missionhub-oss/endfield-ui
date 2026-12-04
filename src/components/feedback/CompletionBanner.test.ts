/*
 * CompletionBanner 的行为测试：状态区、反转主题、标题层级、描边词、行动与入场。
 */
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it } from "vitest";
import CompletionBanner from "./CompletionBanner.vue";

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

    await wrapper.setProps({ word: "CLEAR" });
    expect(wrapper.find(".ef-completion-banner__word").text()).toBe("CLEAR");

    await wrapper.setProps({ word: null });
    // 占位留在模板里（插槽可能晚到），但里面已经没有词了
    expect(wrapper.find(".ef-completion-banner__word").text()).toBe("");
    expect(wrapper.find(".ef-completion-banner__word").element.children).toHaveLength(0);
  });

  it("说明与行动按需出现", () => {
    const wrapper = mount(CompletionBanner, { props: { title: "全部完成" } });
    expect(wrapper.find(".ef-completion-banner__description").text()).toBe("");
    expect(wrapper.find(".ef-completion-banner__action").text()).toBe("");
  });

  it("默认入场：没法判断视口时直接播", async () => {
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
