/*
 * GhostText 的行为测试：读屏隐藏、三种画法、字号与 display 可换，
 * 以及基础排版让位给使用方 class 的级联契约。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { describe, expect, it } from "vitest";
import GhostText from "./GhostText.vue";
import ghostSource from "./GhostText.vue?raw";
import demoSource from "./GhostText.demo.vue?raw";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查 */
const style = ghostSource.slice(
  ghostSource.indexOf("<style"),
  ghostSource.lastIndexOf("</style>"),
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

describe("GhostText", () => {
  it("对读屏隐藏，不挡点击、不可选中，装饰语义不可被透传覆盖", () => {
    const wrapper = mount(GhostText, {
      slots: { default: "//Archive" },
      attrs: {
        "data-testid": "ghost",
        "aria-hidden": "false",
        "data-variant": "solid",
        style: "font-size: 4rem",
      },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-variant")).toBe("hatch");
    expect(wrapper.text()).toBe("//Archive");
    expect(wrapper.classes()).toContain("ef-ghost-text");
    expect(wrapper.attributes("style")).toContain("font-size: 4rem");
  });

  it("三种画法各用一条修饰类与 data-variant", async () => {
    const wrapper = mount(GhostText, { slots: { default: "01" } });
    expect(wrapper.attributes("data-variant")).toBe("hatch");
    expect(wrapper.classes()).toContain("ef-ghost-text--hatch");

    await wrapper.setProps({ variant: "outline" });
    expect(wrapper.classes()).toContain("ef-ghost-text--outline");
    expect(wrapper.classes()).not.toContain("ef-ghost-text--hatch");

    await wrapper.setProps({ variant: "solid" });
    expect(wrapper.classes()).toContain("ef-ghost-text--solid");
  });

  it("字号与 display 可以用 class 换，画法不受影响", () => {
    const wrapper = mount(GhostText, {
      props: { variant: "outline" },
      attrs: { class: "ghost--small hidden" },
    });
    expect(wrapper.classes()).toContain("ghost--small");
    expect(wrapper.classes()).toContain("hidden");
    expect(wrapper.classes()).toContain("ef-ghost-text--outline");
  });

  it("基础排版是 0 特异性，字号与 display 的 class 覆盖不依赖样式表顺序", () => {
    const base = style.match(/:where\(\.ef-ghost-text\)\s*\{[^}]*\}/)?.[0];
    expect(base).toBeDefined();
    expect(base).toContain("display: block");
    expect(base).toContain("font-size: var(--ef-text-ghost,");
    // 基础规则不能再用 :global 的普通 class 抬到 0,1,0，否则覆盖又变成顺序依赖。
    expect(style).not.toMatch(
      /:global\(\.ef-ghost-text\)\s*\{[^}]*font-size/,
    );

    const { code, errors } = compileStyle({
      source: base!,
      filename: "GhostText.vue",
      id: "data-v-ghost-test",
      scoped: true,
    });
    expect(errors).toEqual([]);

    const selector = code.match(/^([^\n{}]+)\{/m)?.[1]?.trim();
    expect(selector).toMatch(
      /^:where\(\.ef-ghost-text\[data-v-[\w-]+\]\)$/,
    );
    // :where 的参数不参与权重；使用方 class 是 0,1,0，永远高于基础排版。
    expect(specificity(selector!)).toEqual([0, 0, 0]);
    expect(compareSpecificity(specificity(selector!), [0, 1, 0])).toBeLessThan(
      0,
    );
  });

  it("演示用 class 换字号，覆盖路径和使用方一致", () => {
    expect(demoSource).not.toMatch(/style="font-size/);
    expect(demoSource.match(/class="ghost-demo__size"/g)).toHaveLength(3);
    expect(demoSource).toContain(
      ":global(.ghost-demo__size) { font-size: 6rem; }",
    );
  });
});
