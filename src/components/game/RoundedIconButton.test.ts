/*
 * RoundedIconButton 行为测试：可访问名称、点击、禁用。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RoundedIconButton from "./RoundedIconButton.vue";

describe("RoundedIconButton", () => {
  it("保留 aria-label 并转发点击", async () => {
    const wrapper = mount(RoundedIconButton, {
      props: { "aria-label": "上一页" },
      slots: { default: "<span>←</span>" },
    });
    expect(wrapper.attributes("aria-label")).toBe("上一页");
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("禁用时不再响应", async () => {
    const wrapper = mount(RoundedIconButton, {
      props: { "aria-label": "上一页", disabled: true },
    });
    expect(wrapper.attributes("disabled")).toBeDefined();
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });
});

