/*
 * PlayButton / PlayMark 的行为测试：可访问名称、尺寸、禁用、记号隐藏。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PlayButton from "./PlayButton.vue";
import PlayMark from "./PlayMark.vue";

describe("PlayButton", () => {
  it("默认的可访问名称是“播放”，尺寸写在 data-size 上", () => {
    const wrapper = mount(PlayButton);
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("播放");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("data-size")).toBe("md");
    expect(button.find("svg").exists()).toBe(true);
  });

  it("可以换成更具体的名称；点击照常发出", async () => {
    const wrapper = mount(PlayButton, {
      props: { "aria-label": "播放：秋季勘探计划 · 预告", size: "lg" },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe(
      "播放：秋季勘探计划 · 预告",
    );
    expect(wrapper.get("button").attributes("data-size")).toBe("lg");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("禁用时不可点击", async () => {
    const wrapper = mount(PlayButton, { props: { disabled: true } });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });
});

describe("PlayMark", () => {
  it("只是一个读屏隐藏的记号，三档尺寸", () => {
    const wrapper = mount(PlayMark, { props: { size: "sm" } });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.find("svg").exists()).toBe(true);
  });
});
