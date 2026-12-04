/*
 * PlayButton / PlayMark 的行为测试：可访问名称、尺寸、禁用、焦点与键盘、
 * scoped 样式里的关键规则；记号隐藏。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PlayButton from "./PlayButton.vue";
import PlayMark from "./PlayMark.vue";
import buttonSource from "./PlayButton.vue?raw";

describe("PlayButton", () => {
  it("默认的可访问名称是“播放”，尺寸写在 data-size 上", () => {
    const wrapper = mount(PlayButton);
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("播放");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("data-size")).toBe("md");
    const svg = button.find("svg");
    expect(svg.exists()).toBe(true);
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(svg.attributes("focusable")).toBe("false");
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

  it("显式传 null 时不出可访问名称，和参考一致", () => {
    const wrapper = mount(PlayButton, {
      props: { "aria-label": null as unknown as string },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBeUndefined();
  });

  it("是原生按钮：默认可聚焦，不拦截 Enter", () => {
    const wrapper = mount(PlayButton, { attachTo: document.body });
    const button = wrapper.get("button");
    expect(button.attributes("tabindex")).toBeUndefined();
    (button.element as HTMLElement).focus();
    expect(document.activeElement).toBe(button.element);
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    button.element.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    wrapper.unmount();
  });

  it("禁用时不可点击", async () => {
    const wrapper = mount(PlayButton, { props: { disabled: true } });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("三档尺寸、2px 圆角、行动色、焦点环和 sm 扩展点击区", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的规则。
    const css = buttonSource.replace(/\s+/g, " ");
    expect(css).toContain("width: 1.5rem");
    expect(css).toContain("width: 2rem");
    expect(css).toContain("width: 2.5rem");
    expect(css).toContain("width: 0.75rem");
    expect(css).toContain("width: 1rem");
    expect(css).toContain("width: 1.25rem");
    expect(css).toContain("border-radius: var(--ef-radius-xs)");
    expect(css).toContain("background: var(--ef-action)");
    expect(css).toContain("color: var(--ef-on-action)");
    expect(css).toContain("background: var(--ef-disabled)");
    expect(css).toContain("color: var(--ef-on-disabled)");
    expect(css).toContain("@include focus-ring");
    expect(css).toContain("inset: -0.5rem");
    expect(css).toContain("translate: 2px 0");
    expect(css).toContain(
      "transition-property: color, background-color, border-color, fill, stroke, text-decoration-color",
    );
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
