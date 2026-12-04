import { mount } from "@vue/test-utils";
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

  it("超过 max 显示 max+", () => {
    const wrapper = mount(Badge, { props: { count: 120, max: 99 } });
    expect(wrapper.find(".ef-badge__count").text()).toBe("99+");
  });

  it("dot 模式显示一个菱形", () => {
    const wrapper = mount(Badge, { props: { dot: true } });
    expect(wrapper.find(".ef-badge__dot").exists()).toBe(true);
  });

  it("label 给读屏完整说明", () => {
    const wrapper = mount(Badge, { props: { count: 3, label: "3 条未读" } });
    expect(wrapper.find(".ef-badge__label").text()).toBe("3 条未读");
    expect(wrapper.find(".ef-badge__count").attributes("aria-hidden")).toBe("true");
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
