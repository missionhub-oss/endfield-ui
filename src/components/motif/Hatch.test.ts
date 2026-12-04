/*
 * Hatch 的行为测试：装饰语义、三档密度、参考工具类，
 * 以及 css:false 下看不到样式的装饰契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Hatch, { type HatchDensity } from "./Hatch.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/motif/Hatch.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

describe("Hatch", () => {
  it("是一块对读屏隐藏的装饰", () => {
    const wrapper = mount(Hatch, {
      attrs: {
        class: "h-12 bg-surface-muted",
        "data-test": "hatch",
        style: "background-color: red",
      },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        "ef-hatch",
        "ef-hatch--bold",
        "hatch",
        "h-12",
        "bg-surface-muted",
      ]),
    );
    expect(wrapper.attributes("data-test")).toBe("hatch");
    expect(wrapper.attributes("style")).toContain("background-color: red");
  });

  it("三档沿用参考的工具类", async () => {
    const wrapper = mount(Hatch);
    expect(wrapper.attributes("data-density")).toBe("bold");
    expect(wrapper.classes()).toContain("hatch");
    expect(wrapper.classes()).not.toContain("hatch-mid");
    expect(wrapper.classes()).not.toContain("hatch-fine");

    await wrapper.setProps({ density: "mid" });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-hatch--mid", "hatch", "hatch-mid"]),
    );
    expect(wrapper.classes()).not.toContain("hatch-fine");

    await wrapper.setProps({ density: "fine" });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-hatch--fine", "hatch", "hatch-fine"]),
    );
    expect(wrapper.classes()).not.toContain("hatch-mid");
  });

  it("调用方不能覆盖装饰语义与密度属性", () => {
    const wrapper = mount(Hatch, {
      attrs: { "aria-hidden": "false", "data-density": "fine" },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-density")).toBe("bold");
  });

  it("空值或非法密度不画斜纹", () => {
    const wrapper = mount(Hatch, { props: { density: "" as HatchDensity } });
    expect(wrapper.attributes("data-density")).toBe("");
    expect(wrapper.classes()).not.toContain("hatch");
    expect(wrapper.classes().some((name) => name.startsWith("ef-hatch--"))).toBe(
      false,
    );

    // 原生属性和 JS 调用可能送进原型键，不能把它们当成密度映射
    const proto = mount(Hatch, {
      props: { density: "toString" as HatchDensity },
    });
    expect(proto.classes()).not.toContain("hatch");
  });

  it("样式契约：不挡操作、不选中、按参考变量取格距、高对比与打印隐藏", () => {
    expect(style).toMatch(/\.ef-hatch\s*\{[^}]*pointer-events:\s*none/);
    expect(style).toMatch(/\.ef-hatch\s*\{[^}]*user-select:\s*none/);
    expect(style).toMatch(
      /--ef-hatch-size:\s*var\(--hatch-size,\s*revert-layer\)/,
    );
    expect(style).toMatch(
      /@media \(forced-colors: active\), print \{[^}]*display:\s*none/,
    );
    // 条纹与修饰变量都放进 :where，使用方普通类才能按加载顺序覆盖
    expect(style).toMatch(
      /:where\(\s*\.ef-hatch--bold,\s*\.ef-hatch--mid,\s*\.ef-hatch--fine\s*\)/,
    );
    expect(style).toMatch(/:where\(\s*\.ef-hatch--mid\s*\)/);
    expect(style).toMatch(/:where\(\s*\.ef-hatch--fine\s*\)/);
  });
});
