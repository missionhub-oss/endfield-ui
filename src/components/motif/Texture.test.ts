/*
 * Texture 的行为测试：装饰语义、三种底纹、class / style 透传，
 * 以及默认定位让位给使用方任意单类的级联契约。
 *
 * vitest 配了 css:false，组件样式不会进 jsdom；定位契约用 ?raw 读 SFC，
 * 再用 compileStyle 还原 scoped 选择器后检查特异性。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { describe, expect, it } from "vitest";
import Texture from "./Texture.vue";
import source from "./Texture.vue?raw";

/* 取出样式块，只做源级契约检查；行为断言仍走 mount。 */
const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

type Specificity = [ids: number, classes: number, types: number];

/* 只覆盖本测试用到的选择器形状：:where() 计 0，其余按 id、class/属性/伪类、类型计数。 */
function specificity(selector: string): Specificity {
  const result: Specificity = [0, 0, 0];
  const counted = selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, " ");

  for (const [token] of counted.matchAll(
    /#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[\w-]+|(?<![\w-])[a-zA-Z][\w-]*/g,
  )) {
    if (!token) continue;
    if (token.startsWith("#")) result[0] += 1;
    else if (
      token.startsWith(".") ||
      token.startsWith("[") ||
      token.startsWith(":")
    ) {
      result[1] += 1;
    } else result[2] += 1;
  }
  return result;
}

/** 字典序比较，a 更大返回正数。 */
function compareSpecificity(a: Specificity, b: Specificity) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

describe("Texture", () => {
  it("是一层对读屏隐藏、不挡点击的装饰", () => {
    const wrapper = mount(Texture);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("ef-texture");
    expect(wrapper.classes()).toContain("ef-texture--dots");
    expect(wrapper.classes()).toContain("dot-grid");
    expect(wrapper.attributes("data-variant")).toBe("dots");
  });

  it("aria-hidden 与 data-variant 不能被透传覆盖", () => {
    const wrapper = mount(Texture, {
      attrs: { id: "texture", "aria-hidden": "false", "data-variant": "grid" },
    });
    expect(wrapper.attributes("id")).toBe("texture");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-variant")).toBe("dots");
  });

  it("三种底纹各用一条修饰类和一个全局工具类", async () => {
    const wrapper = mount(Texture);
    await wrapper.setProps({ variant: "grid" });
    expect(wrapper.classes()).toContain("ef-texture--grid");
    expect(wrapper.classes()).toContain("blueprint-grid");
    expect(wrapper.classes()).not.toContain("ef-texture--dots");
    expect(wrapper.classes()).not.toContain("dot-grid");

    await wrapper.setProps({ variant: "contour" });
    expect(wrapper.classes()).toContain("ef-texture--contour");
    expect(wrapper.classes()).toContain("contour");
  });

  it("class 与 style 原样透传，定位类不会让组件丢掉默认", () => {
    const wrapper = mount(Texture, {
      attrs: { class: "relative h-40", style: "--dot-gap: 24px" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        "ef-texture",
        "ef-texture--dots",
        "dot-grid",
        "relative",
        "h-40",
      ]),
    );
    expect(wrapper.attributes("style")).toContain("--dot-gap: 24px");
    // 默认定位由无条件的基础规则提供，不再按定位类名白名单摘掉。
    expect(source).not.toContain("POSITION_CLASS");
    expect(source).not.toContain("ef-texture--positioned");
  });

  it("默认 position 与 inset 是 0 特异性，任意单类都能覆盖", () => {
    const base = style.match(/:where\(\.ef-texture\)\s*\{[^}]*\}/)?.[0];
    expect(base).toBeDefined();
    expect(base).toContain("position: absolute");
    expect(base).toContain("inset: 0");

    const { code, errors } = compileStyle({
      source: base!,
      filename: "Texture.vue",
      id: "data-v-texture-test",
      scoped: true,
    });
    expect(errors).toEqual([]);

    const selector = code.match(/^([^\n{}]+)\{/m)?.[1]?.trim();
    // scoped 只把 [data-v] 写进 :where 参数，特异性仍是 0。
    expect(selector).toMatch(/^:where\(\.ef-texture\[data-v-[\w-]+\]\)$/);
    expect(specificity(selector!)).toEqual([0, 0, 0]);
    // 使用方单类是 0,1,0，无论样式表顺序都高于默认定位。
    expect(
      compareSpecificity(specificity(selector!), [0, 1, 0]),
    ).toBeLessThan(0);
  });

  it("定位与 inset 只有这一处声明，且没有 !important", () => {
    /* 先去掉注释，避免说明文字里的 position: 被当成声明。 */
    const declarations = style.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(declarations.match(/position\s*:/g)).toHaveLength(1);
    expect(declarations.match(/\binset\s*:/g)).toHaveLength(1);
    expect(declarations).not.toContain("!important");
  });
});
