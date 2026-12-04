/*
 * PlayMark 的行为测试：记号语义、三档尺寸、视觉常量与原生属性透传。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import PlayMark from "./PlayMark.vue";

/* 样式在测试里不编译，直接读源码锁住参考里的尺寸、圆角与颜色。 */
const source = readFileSync(resolve(process.cwd(), "src/components/display/PlayMark.vue"), "utf8");

describe("PlayMark", () => {
  it("是一个对读屏隐藏的 span，三角也不聚焦", () => {
    const wrapper = mount(PlayMark);
    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    const icon = wrapper.get("svg");
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(icon.attributes("focusable")).toBe("false");
  });

  it("默认 md，三档尺寸写在 data-size 上", async () => {
    const wrapper = mount(PlayMark);
    expect(wrapper.attributes("data-size")).toBe("md");

    await wrapper.setProps({ size: "sm" });
    expect(wrapper.attributes("data-size")).toBe("sm");

    await wrapper.setProps({ size: "lg" });
    expect(wrapper.attributes("data-size")).toBe("lg");
  });

  it("手写 data-size 不会盖掉 size", () => {
    const wrapper = mount(PlayMark, {
      props: { size: "lg" },
      attrs: { "data-size": "sm" },
    });
    expect(wrapper.attributes("data-size")).toBe("lg");
  });

  it("尺寸、三角、圆角与颜色保持参考值", () => {
    expect(source).toMatch(/--ef-play-mark-size:\s*1\.5rem/); // sm 24px
    expect(source).toMatch(/--ef-play-mark-size:\s*2rem/); // md 32px
    expect(source).toMatch(/--ef-play-mark-size:\s*2\.5rem/); // lg 40px
    expect(source).toMatch(/width:\s*0\.75rem/); // 三角 12px
    expect(source).toMatch(/width:\s*1rem/); // 16px
    expect(source).toMatch(/width:\s*1\.25rem/); // 20px
    expect(source).toContain("border-radius: var(--ef-radius-xs)"); // 2px
    expect(source).toContain("background: var(--ef-action)"); // 行动黄
    expect(source).toContain("color: var(--ef-on-action)"); // 墨色
  });

  it("默认样式零特异性，且没有多出来的高对比边框", () => {
    expect(source).toContain(":where(.ef-play-mark)");
    expect(source).toContain("width: var(--ef-play-mark-size)");
    expect(source).not.toContain("forced-colors");
  });

  it("class、id、title、data-* 和事件都落在根 span 上", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PlayMark, {
      attrs: {
        class: "custom-mark",
        id: "mark-1",
        title: "秋季勘探计划 · 预告",
        "data-testid": "mark",
        onClick,
      },
    });

    expect(wrapper.classes()).toContain("custom-mark");
    expect(wrapper.attributes("id")).toBe("mark-1");
    expect(wrapper.attributes("title")).toBe("秋季勘探计划 · 预告");
    expect(wrapper.attributes("data-testid")).toBe("mark");

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
