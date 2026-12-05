import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Badge from "./Badge.vue";
import Spinner from "./Spinner.vue";

describe("Badge", () => {
  it("count 为 0 时默认不显示，showZero 时显示", async () => {
    const hidden = mount(Badge, { props: { count: 0 } });
    expect(hidden.find(".ef-badge__count").exists()).toBe(false);

    const shown = mount(Badge, { props: { count: 0, showZero: true } });
    expect(shown.find(".ef-badge__count").text()).toBe("0");
  });

  it("默认显示数量原文", () => {
    const wrapper = mount(Badge, { props: { count: 12 } });
    expect(wrapper.find(".ef-badge__count").text()).toBe("12");
  });

  it("超过 max 显示 max+", () => {
    const wrapper = mount(Badge, { props: { count: 120, max: 99 } });
    expect(wrapper.find(".ef-badge__count").text()).toBe("99+");
  });

  it("max 可以自定义", () => {
    const wrapper = mount(Badge, { props: { count: 12, max: 9 } });
    expect(wrapper.find(".ef-badge__count").text()).toBe("9+");
  });

  it("原生属性传进来的字符串数字按数值比较，不按字典序", () => {
    /* 生产构建会剥掉 Number 运行时类型，这里锁住“字符串也要正确比较” */
    const wrapper = mount(Badge, {
      props: { count: "12" as unknown as number, max: "9" as unknown as number },
    });
    expect(wrapper.find(".ef-badge__count").text()).toBe("9+");
  });

  it("非法 count 当没传，不渲染数字也不抛错", () => {
    const wrapper = mount(Badge, {
      props: { count: "abc" as unknown as number },
    });
    expect(wrapper.find(".ef-badge__count").exists()).toBe(false);
  });

  it("dot 模式显示一个对读屏隐藏的菱形", () => {
    const wrapper = mount(Badge, { props: { dot: true } });
    const dot = wrapper.find(".ef-badge__dot");
    expect(dot.exists()).toBe(true);
    expect(dot.attributes("aria-hidden")).toBe("true");
  });

  it("label 给读屏完整说明", () => {
    const wrapper = mount(Badge, { props: { count: 3, label: "3 条未读" } });
    expect(wrapper.find(".ef-badge__label").text()).toBe("3 条未读");
    expect(wrapper.find(".ef-badge__count").attributes("aria-hidden")).toBe("true");
  });

  it("原生属性直接落到根节点", () => {
    const wrapper = mount(Badge, { attrs: { "aria-label": "通知" } });
    expect(wrapper.attributes("aria-label")).toBe("通知");
  });

  it("有 children 时把角标压在右上角，children 照常渲染", () => {
    const wrapper = mount(Badge, {
      props: { count: 5, label: "5 条未读" },
      slots: { default: () => h("button", { class: "target" }, "消息") },
    });
    expect(wrapper.classes()).toContain("ef-badge--wrapped");
    expect(wrapper.find(".target").text()).toBe("消息");
    expect(wrapper.find(".ef-badge__corner .ef-badge__count").text()).toBe("5");
  });

  it("有 children 且 count 为 0 时不渲染角标", () => {
    const wrapper = mount(Badge, {
      props: { count: 0 },
      slots: { default: () => h("button", { class: "target" }, "待办") },
    });
    expect(wrapper.find(".target").exists()).toBe(true);
    expect(wrapper.find(".ef-badge__corner").exists()).toBe(false);
  });
});

describe("Spinner", () => {
  it("默认带 role=status 与读屏文字", () => {
    const wrapper = mount(Spinner);
    expect(wrapper.attributes("role")).toBe("status");
    expect(wrapper.text()).toContain("加载中");
  });

  it("label 为空时纯装饰", () => {
    const wrapper = mount(Spinner, { props: { label: "" } });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.text()).toBe("");
  });
});
