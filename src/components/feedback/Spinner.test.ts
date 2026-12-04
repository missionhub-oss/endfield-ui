import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Spinner from "./Spinner.vue";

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
