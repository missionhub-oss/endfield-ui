/*
 * EmptyState 的行为测试：标题层级、说明、行动、默认图形与描边、入场类。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import EmptyState from "./EmptyState.vue";

describe("EmptyState", () => {
  it("渲染标题、说明与行动", () => {
    const wrapper = mount(EmptyState, {
      props: {
        title: "暂无记录",
        description: "完成一次任务后，这里会出现记录。",
      },
      slots: {
        action: '<button type="button">新建任务</button>',
      },
    });
    expect(wrapper.find("h3").text()).toBe("暂无记录");
    expect(wrapper.text()).toContain("完成一次任务后，这里会出现记录。");
    expect(wrapper.find("button").text()).toBe("新建任务");
  });

  it("标题层级可调", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录", level: 2 } });
    expect(wrapper.find("h2").exists()).toBe(true);

    await wrapper.setProps({ level: 5 });
    expect(wrapper.find("h5").exists()).toBe(true);
  });

  it("默认带一个对读屏隐藏的图形，传 null 去掉", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    const graphic = wrapper.find(".ef-empty-state__graphic");
    expect(graphic.attributes("aria-hidden")).toBe("true");
    expect(graphic.find("svg").exists()).toBe(true);

    await wrapper.setProps({ icon: null });
    expect(wrapper.find(".ef-empty-state__graphic").exists()).toBe(false);
  });

  it("没有说明和行动时不渲染空容器", () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    expect(wrapper.find(".ef-empty-state__description").exists()).toBe(false);
    expect(wrapper.find(".ef-empty-state__action").exists()).toBe(false);
  });

  it("bordered 关掉后没有虚线描边", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    expect(wrapper.classes()).toContain("ef-empty-state--bordered");

    await wrapper.setProps({ bordered: false });
    expect(wrapper.classes()).not.toContain("ef-empty-state--bordered");
  });

  it("入场：挂上时淡入，animate=false 关掉", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    expect(wrapper.classes()).toContain("is-animated");

    await wrapper.setProps({ animate: false });
    expect(wrapper.classes()).not.toContain("is-animated");
  });

  it("title 可以用插槽替换", () => {
    const wrapper = mount(EmptyState, {
      props: { title: "被替换掉" },
      slots: { title: "<strong>自定义标题</strong>" },
    });
    expect(wrapper.find("h3 strong").text()).toBe("自定义标题");
    expect(wrapper.text()).not.toContain("被替换掉");
  });
});
